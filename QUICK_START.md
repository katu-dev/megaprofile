# Quick Start Guide - New Authentication System

## What Changed?

Your app now supports **user accounts with email/password** and **platform linking** instead of direct OAuth login.

## New User Flow

1. **Register** at `/auth` with email, username, and password
2. **Login** to access your profile
3. **Connect platforms** (Steam, Discord) from your profile page
4. **View unified profile** showing all connected platforms

## Try It Now

### 1. Start the Backend (Already Running!)
```bash
# Backend is running on http://localhost:8080
docker-compose ps
```

### 2. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Create Your Account
1. Go to http://localhost:5173/auth
2. Click "Register"
3. Fill in:
   - **Email**: your@email.com
   - **Username**: yourname (3-20 characters)
   - **Password**: min 8 characters
4. Click "Create Account"

### 4. Connect Your Platforms
1. After registration, you'll be on your profile page
2. Click "Connect" next to Steam or Discord
3. Authorize on the platform
4. You'll be redirected back with the connection complete!

## API Endpoints

### User Auth
- `POST /api/user/register` - Create account
- `POST /api/user/login` - Login
- `GET /api/user/me` - Get current user (requires auth token)

### Platform Connections
- `GET /api/platform/steam/connect` - Get Steam OAuth URL
- `POST /api/platform/steam/callback` - Complete Steam connection
- `GET /api/platform/discord/connect` - Get Discord OAuth URL
- `POST /api/platform/discord/callback` - Complete Discord connection
- `GET /api/user/connections` - List all connections
- `DELETE /api/user/connections/:id` - Disconnect platform

### Public Routes (No Auth Required)
- `GET /api/steam/profile/:steamId` - View any Steam profile
- `GET /api/steam/games/:steamId` - Get games for any Steam ID

## Test with cURL

### Register
```bash
curl -X POST http://localhost:8080/api/user/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123",
    "username": "testuser"
  }'
```

### Login
```bash
curl -X POST http://localhost:8080/api/user/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123"
  }'
```

### Get Current User (use token from login)
```bash
curl http://localhost:8080/api/user/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Key Features

✅ **Email/Password Authentication** - Traditional user accounts  
✅ **Platform Linking** - Connect Steam, Discord, and more  
✅ **Unified Profile** - Single page showing all platforms  
✅ **Secure** - Bcrypt password hashing, JWT tokens  
✅ **Backward Compatible** - Old profile viewing still works  

## File Structure

### Backend
- `internal/handlers/user.go` - User registration/login
- `internal/handlers/platform.go` - Platform connection handlers
- `internal/middleware/auth.go` - JWT authentication middleware
- `internal/models/user.go` - Updated database models

### Frontend
- `pages/AuthPage.tsx` - Registration/login page
- `pages/UnifiedProfilePage.tsx` - User profile with platform connections
- `App.tsx` - Updated routes

## Environment Variables

Make sure your `.env` has:
```env
# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/megaprofile

# JWT Secret (CHANGE THIS!)
JWT_SECRET=your_random_secret_key_here

# Steam API
STEAM_API_KEY=your_steam_api_key

# Discord OAuth
DISCORD_CLIENT_ID=your_discord_client_id
DISCORD_CLIENT_SECRET=your_discord_client_secret

# Base URL
BASE_URL=http://localhost:5173
```

## Troubleshooting

### "Invalid or expired token"
- Login again to get a new token
- Tokens expire after 7 days

### "This Steam account is already connected to another user"
- Each platform account can only be linked to one user
- Disconnect from the other account first

### Frontend won't start
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Backend won't start
```bash
docker-compose down
docker-compose up -d
docker-compose logs api
```

## What's Next?

Check out `NEW_AUTH_SYSTEM.md` for detailed documentation on:
- Architecture and database schema
- Security considerations
- API reference
- Migration guide
- Future enhancements

Happy gaming! 🎮
