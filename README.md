# MegaProfile - Unified Gaming Profile Platform

A modern web application that allows users to create a unified gaming profile by connecting multiple gaming platforms (Steam, Discord, etc.) to a single account.

## 🚀 Features

- **User Authentication** - Email/password registration and login
- **Platform Linking** - Connect Steam, Discord, and other gaming platforms
- **Unified Profile** - Single profile page showing all connected platforms
- **Steam Integration** - View Steam profiles, games, achievements, and stats
- **Discord Integration** - Connect Discord accounts and view profile data
- **Public Profiles** - View any Steam profile by ID or vanity URL
- **Secure** - Bcrypt password hashing, JWT authentication, OAuth 2.0

## 🏗️ Architecture

### Tech Stack

**Frontend:**
- React 18 + TypeScript
- Vite (build tool)
- React Router (routing)
- TailwindCSS (styling)
- Axios (API calls)

**Backend:**
- Go 1.21
- Fiber (web framework)
- GORM (ORM)
- PostgreSQL (database)
- Redis (caching)
- JWT authentication

**Infrastructure:**
- Docker & Docker Compose
- Multi-container setup
- Hot reload for development

## 📦 Quick Start with Docker

### Prerequisites

- Docker Desktop installed
- Steam API key (get from https://steamcommunity.com/dev/apikey)
- Discord OAuth credentials (optional, get from https://discord.com/developers/applications)

### 1. Clone and Configure

```bash
# Clone the repository
git clone <your-repo-url>
cd megaprofile

# Copy environment file
cp .env.example .env

# Edit .env with your credentials
# Required: STEAM_API_KEY
# Optional: DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET
```

### 2. Start Everything

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f
```

### 3. Access the Application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8080
- **Health Check**: http://localhost:8080/health

### 4. Create Your Account

1. Go to http://localhost:5173/auth
2. Register with email, username, and password
3. Login and connect your gaming platforms!

## 🛠️ Development

### Running Services

```bash
# Start all services
docker-compose up -d

# Start specific service
docker-compose up -d frontend
docker-compose up -d api

# View logs
docker-compose logs -f frontend
docker-compose logs -f api

# Stop all services
docker-compose down
```

### Making Changes

**Frontend (Hot Reload Enabled):**
```bash
# Edit files in frontend/src/
# Changes are automatically reflected
# No rebuild needed
```

**Backend:**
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
```

## 📚 Documentation

- **[QUICK_START.md](QUICK_START.md)** - Quick start guide for the new auth system
- **[NEW_AUTH_SYSTEM.md](NEW_AUTH_SYSTEM.md)** - Complete authentication system documentation
- **[DOCKER_SETUP.md](DOCKER_SETUP.md)** - Detailed Docker setup and troubleshooting
- **[STEAM_LOGIN_FLOW.md](STEAM_LOGIN_FLOW.md)** - Steam authentication flow (legacy)
- **[SETUP_STEAM_AUTH.md](SETUP_STEAM_AUTH.md)** - Steam API key setup guide

## 🔑 API Endpoints

### User Authentication

- `POST /api/user/register` - Register new user
- `POST /api/user/login` - Login
- `GET /api/user/me` - Get current user (requires auth)
- `PUT /api/user/profile` - Update profile (requires auth)

### Platform Connections

- `GET /api/platform/steam/connect` - Get Steam OAuth URL (requires auth)
- `POST /api/platform/steam/callback` - Complete Steam connection (requires auth)
- `GET /api/platform/discord/connect` - Get Discord OAuth URL (requires auth)
- `POST /api/platform/discord/callback` - Complete Discord connection (requires auth)
- `GET /api/user/connections` - List all connections (requires auth)
- `DELETE /api/user/connections/:id` - Disconnect platform (requires auth)

### Public Endpoints

- `GET /api/steam/profile/:steamId` - View any Steam profile
- `GET /api/steam/games/:steamId` - Get games for any Steam ID
- `GET /api/steam/full/:steamId` - Get full profile data

## 🔐 Environment Variables

Create a `.env` file in the root directory:

```env
# Steam API Key (Required)
STEAM_API_KEY=your_steam_api_key_here

# Discord OAuth (Optional)
DISCORD_CLIENT_ID=your_discord_client_id
DISCORD_CLIENT_SECRET=your_discord_client_secret

# JWT Secret (Required - use a random string)
JWT_SECRET=your_random_secret_key_change_this

# Application URLs
BASE_URL=http://localhost:5173

# Database (automatically configured in Docker)
DATABASE_URL=postgresql://postgres:password@localhost:5432/megaprofile
```

## 🗄️ Database Schema

### Users Table
- Core authentication (email, password_hash, username)
- Profile information (display_name, bio, avatar_url)
- Account status (email_verified, is_active, last_login_at)

### Platform Connections Table
- Links users to gaming platforms
- Stores platform-specific data (Steam ID, Discord ID, etc.)
- Caches profile data from each platform
- OAuth tokens for re-authentication

### Auth Sessions Table
- Tracks active user sessions
- JWT tokens with expiry
- IP address and user agent for security

## 🎮 Usage Flow

1. **Register** - Create account with email/password
2. **Login** - Access your profile
3. **Connect Platforms** - Link Steam, Discord, etc.
4. **View Profile** - See all your gaming data in one place
5. **Manage Connections** - Add or remove platforms anytime

## 🔧 Troubleshooting

### Frontend Not Loading
```bash
docker-compose logs frontend
docker-compose restart frontend
```

### Backend Errors
```bash
docker-compose logs api
# Check .env file for missing variables
```

### Database Issues
```bash
docker-compose restart postgres
# Or reset database (WARNING: deletes data)
docker-compose down -v
docker-compose up -d
```

### Clean Restart
```bash
docker-compose down -v
docker-compose build --no-cache
docker-compose up -d
```

## 🚀 Production Deployment

See [DOCKER_SETUP.md](DOCKER_SETUP.md) for production deployment guidelines including:
- Production Dockerfile configurations
- Security best practices
- HTTPS setup
- Environment variable management
- Database backups

## 📝 License

[Your License Here]

## 🤝 Contributing

[Your Contributing Guidelines Here]

## 📧 Contact

[Your Contact Information Here]

---

**Built with ❤️ for gamers who want a unified gaming identity across all platforms!** 🎮
