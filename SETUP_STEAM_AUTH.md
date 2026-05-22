# Steam Authentication Setup Guide

## Problem
You're seeing the error: **"Failed to extract Steam ID"** or **"Steam API key not configured"**

This happens because the Steam Web API requires an API key to fetch user profile data.

## Solution: Get a Steam Web API Key

### Step 1: Get Your Steam API Key

1. **Go to the Steam Web API Key page:**
   - Visit: https://steamcommunity.com/dev/apikey

2. **Log in with your Steam account**
   - You need a Steam account to generate an API key

3. **Register for a Web API Key:**
   - **Domain Name:** Enter `localhost` (or your actual domain if deploying)
   - **Agree to the terms** and click "Register"

4. **Copy your API Key**
   - You'll see a long hexadecimal string - this is your API key
   - Example: `1234567890ABCDEF1234567890ABCDEF`

### Step 2: Add API Key to Your Environment

1. **Open your `.env` file** in the root directory:
   ```
   c:\Users\Eloi\Documents\megaprofile\.env
   ```

2. **Add or update the `STEAM_API_KEY` line:**
   ```env
   STEAM_API_KEY=YOUR_ACTUAL_API_KEY_HERE
   ```

3. **Make sure you also have these set:**
   ```env
   # Steam API Configuration
   STEAM_API_KEY=YOUR_ACTUAL_API_KEY_HERE

   # Discord OAuth Configuration (optional)
   DISCORD_CLIENT_ID=your_discord_client_id_here
   DISCORD_CLIENT_SECRET=your_discord_client_secret_here

   # Application Configuration
   BASE_URL=http://localhost:5173
   JWT_SECRET=some_random_secret_string_change_this
   DATABASE_URL=postgresql://postgres:password@localhost:5432/megaprofile
   ```

### Step 3: Restart Your Backend

After adding the API key, restart your backend server:

```bash
# Stop and restart the API container
docker-compose restart api

# Or rebuild and restart everything
docker-compose down
docker-compose up -d
```

### Step 4: Test Steam Login

1. Go to http://localhost:5173
2. Click "Login with Steam"
3. You should be redirected to Steam's login page
4. After logging in, you'll be redirected back with your profile loaded

## Troubleshooting

### Still getting errors?

1. **Check the backend logs:**
   ```bash
   docker-compose logs api
   ```
   
   Look for:
   - `WARNING: STEAM_API_KEY not set` - means the env var isn't loaded
   - `Failed to fetch Steam profile` - means the API key might be invalid

2. **Verify your .env file:**
   - Make sure there are no spaces around the `=` sign
   - Make sure the API key is correct (no extra quotes or spaces)
   - Example: `STEAM_API_KEY=ABC123` ✅
   - Wrong: `STEAM_API_KEY = "ABC123"` ❌

3. **Check if the container is using the .env file:**
   ```bash
   docker-compose exec api printenv | grep STEAM_API_KEY
   ```
   
   If this shows nothing, your .env file isn't being loaded.

4. **Make sure docker-compose.yml is configured correctly:**
   The `docker-compose.yml` should have:
   ```yaml
   services:
     api:
       env_file:
         - .env
   ```

### Invalid API Key Error

If you get "Invalid API Key" or 403 errors:
- Your API key might be wrong
- Go back to https://steamcommunity.com/dev/apikey and verify your key
- You might need to regenerate it

### Rate Limiting

Steam API has rate limits:
- 100,000 calls per day per API key
- If you hit this, you'll get 429 errors
- Wait 24 hours or use a different API key

## Security Notes

⚠️ **Important:**
- Never commit your `.env` file to git (it's in `.gitignore`)
- Never share your Steam API key publicly
- Use different API keys for development and production
- Rotate your API keys periodically

## Need More Help?

- Steam Web API Documentation: https://steamcommunity.com/dev
- Steam API Terms of Use: https://steamcommunity.com/dev/apiterms
