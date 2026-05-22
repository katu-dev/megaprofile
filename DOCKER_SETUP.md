# Docker Setup Guide

## Overview

The entire MegaProfile application now runs in Docker with 4 services:
- **Frontend** (React + Vite) - Port 5173
- **Backend** (Go + Fiber) - Port 8080
- **PostgreSQL** - Port 5432
- **Redis** - Port 6379

## Quick Start

### 1. Configure Environment Variables

Create a `.env` file in the root directory:

```bash
# Copy the example
cp .env.example .env

# Edit with your values
nano .env
```

Required variables:
```env
# Steam API Key (get from https://steamcommunity.com/dev/apikey)
STEAM_API_KEY=your_steam_api_key_here

# Discord OAuth (get from https://discord.com/developers/applications)
DISCORD_CLIENT_ID=your_discord_client_id
DISCORD_CLIENT_SECRET=your_discord_client_secret

# JWT Secret (generate a random string)
JWT_SECRET=your_random_secret_key_change_this

# Base URL
BASE_URL=http://localhost:5173
```

### 2. Build and Start All Services

```bash
# Build all services
docker-compose build

# Start everything
docker-compose up -d

# View logs
docker-compose logs -f
```

### 3. Access the Application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8080
- **API Health Check**: http://localhost:8080/health

## Docker Commands

### Start Services
```bash
# Start all services
docker-compose up -d

# Start specific service
docker-compose up -d frontend
docker-compose up -d api

# Start with logs
docker-compose up
```

### Stop Services
```bash
# Stop all services
docker-compose down

# Stop and remove volumes (WARNING: deletes database data)
docker-compose down -v
```

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f frontend
docker-compose logs -f api
docker-compose logs -f postgres
```

### Rebuild Services
```bash
# Rebuild all
docker-compose build

# Rebuild specific service
docker-compose build frontend
docker-compose build api

# Rebuild and restart
docker-compose up -d --build
```

### Check Status
```bash
# List running containers
docker-compose ps

# View resource usage
docker stats
```

## Development Workflow

### Hot Reload

Both frontend and backend support hot reload:

**Frontend:**
- Source files are mounted as volumes
- Changes to `src/` files trigger automatic reload
- No rebuild needed for code changes

**Backend:**
- Currently requires rebuild for changes
- To enable hot reload, consider using Air (Go live reload)

### Making Changes

**Frontend Changes:**
```bash
# Edit files in frontend/src/
# Changes are automatically reflected
# No need to rebuild or restart
```

**Backend Changes:**
```bash
# Edit files in backend/
# Rebuild and restart
docker-compose build api
docker-compose up -d api
```

### Database Access

```bash
# Connect to PostgreSQL
docker-compose exec postgres psql -U postgres -d megaprofile

# View tables
\dt

# Query users
SELECT * FROM users;

# Exit
\q
```

### Redis Access

```bash
# Connect to Redis CLI
docker-compose exec redis redis-cli

# View all keys
KEYS *

# Get a value
GET key_name

# Exit
exit
```

## Troubleshooting

### Frontend Not Loading

```bash
# Check if frontend is running
docker-compose ps frontend

# View frontend logs
docker-compose logs frontend

# Rebuild frontend
docker-compose build frontend
docker-compose up -d frontend
```

### Backend Errors

```bash
# Check backend logs
docker-compose logs api

# Common issues:
# - Database not ready: Wait a few seconds and restart
# - Missing env vars: Check .env file
# - Port conflict: Stop other services on port 8080
```

### Database Connection Issues

```bash
# Check if postgres is running
docker-compose ps postgres

# Restart postgres
docker-compose restart postgres

# Reset database (WARNING: deletes all data)
docker-compose down -v
docker-compose up -d postgres
docker-compose up -d api
```

### Port Already in Use

```bash
# Find what's using the port
# Windows:
netstat -ano | findstr :5173
netstat -ano | findstr :8080

# Kill the process or change ports in docker-compose.yml
```

### Clean Start

```bash
# Stop everything
docker-compose down

# Remove all containers and volumes
docker-compose down -v

# Remove images
docker rmi megaprofile-frontend megaprofile-api

# Rebuild from scratch
docker-compose build --no-cache
docker-compose up -d
```

## Production Deployment

### Build for Production

Create a production Dockerfile for frontend:

```dockerfile
# frontend/Dockerfile.prod
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Production docker-compose.yml

```yaml
services:
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.prod
    ports:
      - "80:80"
    environment:
      - VITE_API_URL=https://api.yourdomain.com

  api:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "8080:8080"
    env_file:
      - .env.production
    restart: always
```

### Security Considerations

- ✅ Use strong JWT_SECRET
- ✅ Use HTTPS in production
- ✅ Don't expose database ports publicly
- ✅ Use Docker secrets for sensitive data
- ✅ Enable firewall rules
- ✅ Regular security updates

## Network Architecture

```
┌─────────────────────────────────────────┐
│         megaprofile-network             │
│                                         │
│  ┌──────────┐      ┌──────────┐       │
│  │ Frontend │◄────►│   API    │       │
│  │  :5173   │      │  :8080   │       │
│  └──────────┘      └────┬─────┘       │
│                          │              │
│                    ┌─────┴─────┐       │
│                    │           │       │
│              ┌─────▼────┐ ┌───▼────┐  │
│              │ Postgres │ │ Redis  │  │
│              │  :5432   │ │ :6379  │  │
│              └──────────┘ └────────┘  │
└─────────────────────────────────────────┘
         │                    │
    localhost:5173      localhost:8080
```

## Volume Management

### Persistent Data

Data is stored in Docker volumes:
- `postgres_data` - Database data
- `redis_data` - Cache data

### Backup Database

```bash
# Backup
docker-compose exec postgres pg_dump -U postgres megaprofile > backup.sql

# Restore
cat backup.sql | docker-compose exec -T postgres psql -U postgres megaprofile
```

### View Volume Info

```bash
# List volumes
docker volume ls

# Inspect volume
docker volume inspect megaprofile_postgres_data

# Remove unused volumes
docker volume prune
```

## Environment Variables Reference

### Frontend (VITE_*)
- `VITE_API_URL` - Backend API URL (default: http://localhost:8080)

### Backend
- `STEAM_API_KEY` - Steam Web API key (required)
- `DISCORD_CLIENT_ID` - Discord OAuth client ID
- `DISCORD_CLIENT_SECRET` - Discord OAuth client secret
- `BASE_URL` - Frontend URL for OAuth callbacks
- `JWT_SECRET` - Secret key for JWT tokens
- `REDIS_URL` - Redis connection string
- `DATABASE_URL` - PostgreSQL connection string

## Tips & Best Practices

### Development
- Use `docker-compose logs -f` to monitor all services
- Keep `.env` file secure and never commit it
- Use volume mounts for hot reload during development
- Check health endpoints regularly

### Performance
- Use `docker-compose up -d` to run in background
- Monitor resource usage with `docker stats`
- Clean up unused images/volumes regularly
- Use multi-stage builds for smaller images

### Debugging
- Use `docker-compose exec <service> sh` to access container shell
- Check logs first when troubleshooting
- Verify environment variables are loaded correctly
- Test services individually before running together

## Summary

✅ **All services in Docker** - Frontend, Backend, Database, Cache  
✅ **Hot reload enabled** - Frontend changes reflect immediately  
✅ **Persistent data** - Database and cache data preserved  
✅ **Easy management** - Single command to start/stop everything  
✅ **Network isolation** - Services communicate on private network  
✅ **Production ready** - Can be deployed with minimal changes  

Run `docker-compose up -d` and you're ready to go! 🚀
