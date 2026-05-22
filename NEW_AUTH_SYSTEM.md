# New Authentication System - User Credentials + Platform Linking

## Overview

The authentication system has been completely redesigned to support:

1. **Traditional user registration/login** with email and password
2. **Platform linking** - Connect multiple gaming platforms (Steam, Discord, etc.) to a single user account
3. **Unified profile** - Single profile page showing all connected platforms

## Architecture

### Database Schema

#### Users Table
- **Core fields**: email, password_hash, username
- **Profile fields**: display_name, bio, avatar_url, profile_slug
- **Status fields**: email_verified, is_active, last_login_at

#### Platform Connections Table
- Links users to their gaming platforms
- Stores platform-specific data (Steam ID, Discord ID, etc.)
- Caches profile data from each platform
- Supports OAuth tokens for platforms that need them

#### Auth Sessions Table
- Tracks active user sessions
- Stores JWT tokens
- Records IP address and user agent for security

### Authentication Flow

```
1. User Registration/Login
   ↓
2. User creates account with email/password
   ↓
3. JWT token generated and stored
   ↓
4. User redirected to unified profile page
   ↓
5. User can connect platforms (Steam, Discord, etc.)
   ↓
6. Each platform connection:
   - Redirects to platform OAuth
   - Platform authenticates user
   - Callback stores connection in database
   - Profile data synced and cached
```

## API Endpoints

### User Authentication

#### POST /api/user/register
Register a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123",
  "username": "johndoe"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "username": "johndoe",
    "display_name": "johndoe",
    "connections": []
  }
}
```

#### POST /api/user/login
Login with email and password.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { ... }
}
```

#### GET /api/user/me
Get current user profile (requires authentication).

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "id": 1,
  "email": "user@example.com",
  "username": "johndoe",
  "display_name": "John Doe",
  "connections": [
    {
      "id": 1,
      "platform": "steam",
      "platform_user_id": "76561198000000000",
      "platform_username": "JohnSteam",
      "last_sync_at": "2026-05-22T10:00:00Z"
    }
  ]
}
```

### Platform Connections

#### GET /api/platform/steam/connect
Get Steam OAuth URL to connect Steam account (requires authentication).

**Response:**
```json
{
  "auth_url": "https://steamcommunity.com/openid/login?...",
  "message": "Navigate to this URL to connect your Steam account"
}
```

#### POST /api/platform/steam/callback
Complete Steam connection after OAuth callback.

**Request:**
```json
{
  "steamid": "76561198000000000"
}
```

**Response:**
```json
{
  "message": "Steam account connected successfully",
  "connection": { ... },
  "profile": { ... }
}
```

#### GET /api/platform/discord/connect
Get Discord OAuth URL to connect Discord account.

#### POST /api/platform/discord/callback
Complete Discord connection after OAuth callback.

#### GET /api/user/connections
Get all platform connections for current user.

#### DELETE /api/user/connections/:id
Disconnect a platform.

## Frontend Pages

### /auth
**AuthPage** - Registration and login page
- Toggle between login and register modes
- Email/password authentication
- Form validation
- Error handling

### /my-profile
**UnifiedProfilePage** - Main user profile page
- Shows user information
- Lists all connected platforms
- Connect/disconnect platform buttons
- Platform data preview

### /profile/:steamId
**ProfilePage** - Public profile view (unchanged)
- View any Steam profile by ID or vanity URL
- No authentication required

## Usage Guide

### For Users

1. **Create an Account**
   - Go to http://localhost:5173/auth
   - Click "Register"
   - Enter email, username, and password
   - Click "Create Account"

2. **Connect Platforms**
   - After registration, you'll be on your profile page
   - Click "Connect" on Steam or Discord
   - Authorize the platform
   - You'll be redirected back with the connection complete

3. **View Your Profile**
   - Go to /my-profile to see all your connected platforms
   - Disconnect platforms anytime
   - Update profile information

### For Developers

#### Backend Setup

1. **Environment Variables**
   ```env
   # Database
   DATABASE_URL=postgresql://postgres:password@localhost:5432/megaprofile
   
   # JWT Secret (change this!)
   JWT_SECRET=your_random_secret_key_here
   
   # Steam API
   STEAM_API_KEY=your_steam_api_key
   
   # Discord OAuth
   DISCORD_CLIENT_ID=your_discord_client_id
   DISCORD_CLIENT_SECRET=your_discord_client_secret
   
   # Base URL
   BASE_URL=http://localhost:5173
   ```

2. **Build and Run**
   ```bash
   cd backend
   go mod tidy
   go run cmd/api/main.go
   
   # Or with Docker
   docker-compose build api
   docker-compose up -d
   ```

3. **Database Migration**
   - The database schema will auto-migrate on startup
   - Tables created: users, platform_connections, auth_sessions

#### Frontend Setup

1. **Install Dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Run Development Server**
   ```bash
   npm run dev
   ```

3. **Environment Variables**
   ```env
   VITE_API_URL=http://localhost:8080
   ```

## Security Considerations

### Password Security
- Passwords are hashed using bcrypt (cost factor 10)
- Minimum password length: 8 characters
- Never stored in plaintext

### JWT Tokens
- Tokens expire after 7 days
- Signed with HS256 algorithm
- Include user ID, email, and username in claims

### OAuth Tokens
- Platform OAuth tokens stored in database
- Should be encrypted in production
- Refresh tokens stored for re-authentication

### Session Management
- Sessions tracked in database
- IP address and user agent recorded
- Can be revoked by deleting session

## Migration from Old System

### Backward Compatibility

The old authentication endpoints (`/api/auth/steam`, `/api/auth/discord`) still work for backward compatibility, but they create users directly without email/password.

### Recommended Migration Path

1. Keep old endpoints active
2. Add notice to users about new system
3. Encourage users to create accounts
4. Provide migration tool to link old accounts

## Future Enhancements

- [ ] Email verification
- [ ] Password reset functionality
- [ ] Two-factor authentication (2FA)
- [ ] More platforms (Xbox, PlayStation, Epic Games, etc.)
- [ ] Profile customization
- [ ] Privacy settings
- [ ] Public profile URLs
- [ ] Social features (friends, followers)
- [ ] Activity feed
- [ ] Achievements and badges

## Testing

### Test User Registration
```bash
curl -X POST http://localhost:8080/api/user/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123",
    "username": "testuser"
  }'
```

### Test Login
```bash
curl -X POST http://localhost:8080/api/user/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123"
  }'
```

### Test Get Current User
```bash
curl http://localhost:8080/api/user/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Troubleshooting

### "Invalid or expired token"
- Token might be expired (7 days)
- Token might be malformed
- JWT_SECRET might have changed
- Solution: Login again to get new token

### "This Steam account is already connected to another user"
- Platform accounts can only be linked to one user
- Disconnect from other account first
- Or use a different platform account

### "Steam API key not configured"
- STEAM_API_KEY environment variable not set
- Get API key from https://steamcommunity.com/dev/apikey
- Add to .env file and restart backend

## Summary

The new system provides a modern, secure authentication flow that:
- ✅ Supports traditional email/password login
- ✅ Allows linking multiple gaming platforms
- ✅ Provides unified profile view
- ✅ Maintains backward compatibility
- ✅ Follows security best practices
- ✅ Scales to support more platforms

Users now have full control over their gaming identity with a single account that connects all their platforms!
