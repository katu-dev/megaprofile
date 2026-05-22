# Steam Login Flow - How It Works

## The Problem You're Seeing

You're getting a **400 Bad Request** error because the callback page is being accessed **without going through Steam's authentication first**.

## How Steam OpenID Authentication Works

### The Complete Flow:

```
1. User clicks "Login with Steam" button
   ↓
2. Frontend calls backend /api/auth/steam
   ↓
3. Backend returns Steam OpenID URL
   ↓
4. Frontend redirects to Steam's login page
   (e.g., https://steamcommunity.com/openid/login?...)
   ↓
5. User logs in on Steam's website
   ↓
6. Steam redirects back to: http://localhost:5173/auth/steam/callback
   WITH OpenID parameters in the URL:
   - openid.identity=https://steamcommunity.com/openid/id/76561198XXXXXXXXX
   - openid.mode=id_res
   - openid.sig=...
   - etc.
   ↓
7. Frontend extracts Steam ID from openid.identity parameter
   ↓
8. Frontend POSTs Steam ID to backend /api/auth/steam/callback
   ↓
9. Backend fetches Steam profile using Steam API
   ↓
10. Backend creates user and returns JWT token
   ↓
11. Frontend stores token and redirects to profile page
```

## Why You're Getting the Error

If you:
- Navigate directly to `/auth/steam/callback`
- Or the Steam login fails/is cancelled
- Or there are no URL parameters

Then:
- `extractedSteamId` will be empty/null
- Frontend will now show an error instead of POSTing empty data
- You'll see: "No Steam authentication data found"

## How to Test Properly

### Step 1: Make Sure Steam API Key is Set

Check your `.env` file has:
```env
STEAM_API_KEY=your_actual_api_key_here
```

If not, get one from: https://steamcommunity.com/dev/apikey

### Step 2: Restart Backend

```bash
docker-compose restart api
```

### Step 3: Test the Full Flow

1. Go to http://localhost:5173
2. Click the **"Login with Steam"** button
3. You'll be redirected to Steam's login page
4. Log in with your Steam account
5. Steam will redirect you back to the callback page **with parameters**
6. The callback page will extract your Steam ID and complete authentication

### Step 4: Check for Errors

**If you see "Steam API key not configured":**
- Your .env file doesn't have STEAM_API_KEY set
- Or the backend didn't load the .env file
- Check backend logs: `docker-compose logs api`

**If you see "Failed to fetch Steam profile":**
- Your Steam API key might be invalid
- Or Steam's API is down
- Or there's a network issue

**If you see "No Steam authentication data found":**
- You accessed the callback page directly (don't do this)
- Or Steam authentication was cancelled
- Use the "Login with Steam" button instead

## Testing Without Going Through Steam

If you want to test the backend directly (for development), you can:

1. **Use curl to POST a Steam ID directly:**
   ```bash
   curl -X POST http://localhost:8080/api/auth/steam/callback \
     -H "Content-Type: application/json" \
     -d '{"steamid":"76561198000000000"}'
   ```

2. **Or use the browser console on the callback page:**
   ```javascript
   // Manually trigger with a test Steam ID
   fetch('http://localhost:8080/api/auth/steam/callback', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ steamid: '76561198000000000' })
   }).then(r => r.json()).then(console.log)
   ```

Replace `76561198000000000` with a real Steam ID (17 digits).

## Common Issues

### Issue: "Invalid Steam ID"
- The Steam ID must be exactly 17 digits
- Format: 76561198XXXXXXXXX
- You can find your Steam ID at: https://steamid.io/

### Issue: "Steam API returned status 403"
- Your Steam API key is invalid or revoked
- Generate a new one at: https://steamcommunity.com/dev/apikey

### Issue: "Steam API returned status 401"
- Your Steam API key is missing
- Check the .env file

### Issue: Redirect loop
- Make sure BASE_URL in .env matches your frontend URL
- Should be: `BASE_URL=http://localhost:5173`

## Next Steps

1. ✅ Make sure Steam API key is configured
2. ✅ Restart backend
3. ✅ Use the "Login with Steam" button (don't navigate to callback directly)
4. ✅ Check browser console for debug logs
5. ✅ Check backend logs if errors occur

The authentication should work once you go through the proper Steam login flow!
