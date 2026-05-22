package handlers

import (
	"encoding/json"
	"fmt"
	"megaprofile/internal/database"
	"megaprofile/internal/models"
	"megaprofile/internal/steam"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
)

type PlatformHandler struct {
	steamClient *steam.Client
	jwtSecret   string
}

func NewPlatformHandler(steamClient *steam.Client, jwtSecret string) *PlatformHandler {
	return &PlatformHandler{
		steamClient: steamClient,
		jwtSecret:   jwtSecret,
	}
}

func (h *PlatformHandler) RegisterRoutes(router fiber.Router) {
	platform := router.Group("/platform")
	
	// Steam connection
	platform.Get("/steam/connect", h.SteamConnect)
	platform.Post("/steam/callback", h.SteamCallback)
	
	// Discord connection
	platform.Get("/discord/connect", h.DiscordConnect)
	platform.Post("/discord/callback", h.DiscordCallback)
}

// Steam handlers

func (h *PlatformHandler) SteamConnect(c *fiber.Ctx) error {
	// User must be authenticated
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required to connect platforms"})
	}

	baseURL := os.Getenv("BASE_URL")
	if baseURL == "" {
		baseURL = "http://localhost:5173"
	}
	
	returnURL := fmt.Sprintf("%s/connect/steam/callback", baseURL)

	steamOpenID := "https://steamcommunity.com/openid/login"
	
	params := url.Values{}
	params.Add("openid.claimed_id", "http://specs.openid.net/auth/2.0/identifier_select")
	params.Add("openid.identity", "http://specs.openid.net/auth/2.0/identifier_select")
	params.Add("openid.mode", "checkid_setup")
	params.Add("openid.ns", "http://specs.openid.net/auth/2.0")
	params.Add("openid.realm", baseURL)
	params.Add("openid.return_to", returnURL)

	authURL := fmt.Sprintf("%s?%s", steamOpenID, params.Encode())

	return c.JSON(fiber.Map{
		"auth_url": authURL,
		"message":  "Navigate to this URL to connect your Steam account",
	})
}

func (h *PlatformHandler) SteamCallback(c *fiber.Ctx) error {
	// User must be authenticated
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}

	// Extract Steam ID
	var bodyParams struct {
		SteamID string `json:"steamid"`
	}
	
	steamID := ""
	
	if err := c.BodyParser(&bodyParams); err == nil && bodyParams.SteamID != "" {
		steamID = bodyParams.SteamID
	}
	
	if steamID == "" {
		steamID = c.Query("steamid")
	}
	
	if steamID == "" {
		openidIdentity := c.Query("openid.identity")
		if openidIdentity != "" && len(openidIdentity) > 44 {
			steamID = openidIdentity[44:]
		}
	}

	if steamID == "" {
		return c.Status(400).JSON(fiber.Map{"error": "Failed to extract Steam ID"})
	}

	// Check if Steam account is already connected to another user
	var existingConnection models.PlatformConnection
	if err := database.DB.Where("platform = ? AND platform_user_id = ? AND is_active = ?", "steam", steamID, true).First(&existingConnection).Error; err == nil {
		if existingConnection.UserID != userID.(uint) {
			return c.Status(409).JSON(fiber.Map{"error": "This Steam account is already connected to another user"})
		}
		// Already connected to this user
		return c.JSON(fiber.Map{"message": "Steam account already connected", "connection": existingConnection})
	}

	// Fetch Steam profile
	profile, err := h.steamClient.GetProfile(c.Context(), steamID)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to fetch Steam profile", "details": err.Error()})
	}

	// Store profile data as JSON
	profileJSON, _ := json.Marshal(profile)

	// Create platform connection
	connection := models.PlatformConnection{
		UserID:           userID.(uint),
		Platform:         "steam",
		PlatformUserID:   steamID,
		PlatformUsername: profile.Summary.PersonaName,
		ProfileData:      string(profileJSON),
		LastSyncAt:       time.Now(),
		IsActive:         true,
	}

	if err := database.DB.Create(&connection).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to save Steam connection"})
	}

	return c.JSON(fiber.Map{
		"message":    "Steam account connected successfully",
		"connection": connection,
		"profile":    profile,
	})
}

// Discord handlers

func (h *PlatformHandler) DiscordConnect(c *fiber.Ctx) error {
	// User must be authenticated
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required to connect platforms"})
	}

	clientID := os.Getenv("DISCORD_CLIENT_ID")
	if clientID == "" {
		return c.Status(400).JSON(fiber.Map{
			"error":   "Discord OAuth not configured",
			"message": "Discord connection requires DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET environment variables",
		})
	}

	baseURL := os.Getenv("BASE_URL")
	if baseURL == "" {
		baseURL = "http://localhost:5173"
	}
	
	redirectURI := fmt.Sprintf("%s/auth/discord/callback", baseURL)

	authURL := fmt.Sprintf(
		"https://discord.com/api/oauth2/authorize?client_id=%s&redirect_uri=%s&response_type=code&scope=%s",
		clientID,
		url.QueryEscape(redirectURI),
		url.QueryEscape("identify email connections guilds"),
	)

	return c.JSON(fiber.Map{
		"auth_url": authURL,
		"message":  "Navigate to this URL to connect your Discord account",
	})
}

func (h *PlatformHandler) DiscordCallback(c *fiber.Ctx) error {
	// User must be authenticated
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}

	var params struct {
		Code  string `json:"code"`
		State string `json:"state"`
	}
	if err := c.BodyParser(&params); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "Invalid request body"})
	}

	if params.Code == "" {
		return c.Status(400).JSON(fiber.Map{"error": "Authorization code is required"})
	}

	// Exchange code for access token
	clientID := os.Getenv("DISCORD_CLIENT_ID")
	clientSecret := os.Getenv("DISCORD_CLIENT_SECRET")
	baseURL := os.Getenv("BASE_URL")
	if baseURL == "" {
		baseURL = "http://localhost:5173"
	}
	redirectURI := fmt.Sprintf("%s/auth/discord/callback", baseURL)

	tokenData := url.Values{}
	tokenData.Set("grant_type", "authorization_code")
	tokenData.Set("code", params.Code)
	tokenData.Set("redirect_uri", redirectURI)

	req, _ := http.NewRequest("POST", "https://discord.com/api/v10/oauth2/token", strings.NewReader(tokenData.Encode()))
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.SetBasicAuth(clientID, clientSecret)

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to exchange code for token"})
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		var errorResp map[string]interface{}
		json.NewDecoder(resp.Body).Decode(&errorResp)
		fmt.Printf("Discord token exchange failed: status=%d redirect_uri=%s details=%v\n", resp.StatusCode, redirectURI, errorResp)
		return c.Status(400).JSON(fiber.Map{"error": "Discord token exchange failed", "details": errorResp, "redirect_uri_used": redirectURI})
	}

	var tokenResp struct {
		AccessToken  string `json:"access_token"`
		RefreshToken string `json:"refresh_token"`
		ExpiresIn    int    `json:"expires_in"`
		TokenType    string `json:"token_type"`
		Scope        string `json:"scope"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&tokenResp); err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to parse token response"})
	}

	// Get Discord user data
	userReq, _ := http.NewRequest("GET", "https://discord.com/api/users/@me", nil)
	userReq.Header.Set("Authorization", "Bearer "+tokenResp.AccessToken)
	
	userResp, err := client.Do(userReq)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to fetch Discord user data"})
	}
	defer userResp.Body.Close()

	var discordUser struct {
		ID            string `json:"id"`
		Username      string `json:"username"`
		Discriminator string `json:"discriminator"`
		GlobalName    string `json:"global_name"`
		Avatar        string `json:"avatar"`
		Banner        string `json:"banner"`
		AccentColor   int    `json:"accent_color"`
		Email         string `json:"email"`
		Verified      bool   `json:"verified"`
		Locale        string `json:"locale"`
		PremiumType   int    `json:"premium_type"`
		PublicFlags   int    `json:"public_flags"`
	}

	if err := json.NewDecoder(userResp.Body).Decode(&discordUser); err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to parse Discord user data"})
	}

	// Fetch linked connections (Twitch, Steam, GitHub, etc.)
	type DiscordConnection struct {
		ID         string `json:"id"`
		Name       string `json:"name"`
		Type       string `json:"type"`
		Verified   bool   `json:"verified"`
		Visibility int    `json:"visibility"`
	}
	var discordConnections []DiscordConnection
	connReq, _ := http.NewRequest("GET", "https://discord.com/api/users/@me/connections", nil)
	connReq.Header.Set("Authorization", "Bearer "+tokenResp.AccessToken)
	if connResp, err := client.Do(connReq); err == nil {
		defer connResp.Body.Close()
		json.NewDecoder(connResp.Body).Decode(&discordConnections)
	}

	// Fetch guilds
	type DiscordGuild struct {
		ID   string `json:"id"`
		Name string `json:"name"`
		Icon string `json:"icon"`
		Owner bool  `json:"owner"`
	}
	var discordGuilds []DiscordGuild
	guildReq, _ := http.NewRequest("GET", "https://discord.com/api/users/@me/guilds?with_counts=false", nil)
	guildReq.Header.Set("Authorization", "Bearer "+tokenResp.AccessToken)
	if guildResp, err := client.Do(guildReq); err == nil {
		defer guildResp.Body.Close()
		json.NewDecoder(guildResp.Body).Decode(&discordGuilds)
	}

	// Check if Discord account is already connected
	var existingConnection models.PlatformConnection
	if err := database.DB.Where("platform = ? AND platform_user_id = ? AND is_active = ?", "discord", discordUser.ID, true).First(&existingConnection).Error; err == nil {
		if existingConnection.UserID != userID.(uint) {
			return c.Status(409).JSON(fiber.Map{"error": "This Discord account is already connected to another user"})
		}
		return c.JSON(fiber.Map{"message": "Discord account already connected", "connection": existingConnection})
	}

	// Store all Discord data as JSON
	fullDiscordData := map[string]interface{}{
		"id":            discordUser.ID,
		"username":      discordUser.Username,
		"discriminator": discordUser.Discriminator,
		"global_name":   discordUser.GlobalName,
		"avatar":        discordUser.Avatar,
		"banner":        discordUser.Banner,
		"accent_color":  discordUser.AccentColor,
		"email":         discordUser.Email,
		"verified":      discordUser.Verified,
		"locale":        discordUser.Locale,
		"premium_type":  discordUser.PremiumType,
		"public_flags":  discordUser.PublicFlags,
		"connections":   discordConnections,
		"guilds":        discordGuilds,
		"guild_count":   len(discordGuilds),
	}
	discordDataJSON, _ := json.Marshal(fullDiscordData)

	// Create platform connection
	connection := models.PlatformConnection{
		UserID:           userID.(uint),
		Platform:         "discord",
		PlatformUserID:   discordUser.ID,
		PlatformUsername: discordUser.Username,
		PlatformEmail:    discordUser.Email,
		AccessToken:      tokenResp.AccessToken,
		RefreshToken:     tokenResp.RefreshToken,
		TokenExpiry:      time.Now().Add(time.Duration(tokenResp.ExpiresIn) * time.Second),
		ProfileData:      string(discordDataJSON),
		LastSyncAt:       time.Now(),
		IsActive:         true,
	}

	if err := database.DB.Create(&connection).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to save Discord connection"})
	}

	return c.JSON(fiber.Map{
		"message":    "Discord account connected successfully",
		"connection": connection,
		"profile":    discordUser,
	})
}
