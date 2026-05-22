package handlers

import (
	"encoding/json"
	"fmt"
	"megaprofile/internal/database"
	"megaprofile/internal/models"
	"megaprofile/internal/spotify"
	"os"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/gofiber/fiber/v2"
)

type SpotifyHandler struct{ client *spotify.Client }

func NewSpotifyHandler(client *spotify.Client) *SpotifyHandler {
	return &SpotifyHandler{client: client}
}

func (h *SpotifyHandler) RegisterRoutes(router fiber.Router, publicRouter fiber.Router) {
	router.Get("/spotify/auth", h.AuthURL)
	router.Delete("/spotify/disconnect", h.Disconnect)
	publicRouter.Get("/spotify/callback", h.Callback)
}

func (h *SpotifyHandler) AuthURL(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}
	baseURL := os.Getenv("BASE_URL")
	if baseURL == "" {
		baseURL = "http://localhost:5173"
	}
	redirectURI := baseURL + "/auth/spotify/callback"
	state := c.Query("state", "")
	authURL := h.client.GetAuthURL(redirectURI, state)
	return c.JSON(fiber.Map{"url": authURL})
}

func (h *SpotifyHandler) Callback(c *fiber.Ctx) error {
	code := c.Query("code")
	state := c.Query("state") // state = JWT token
	if code == "" {
		return c.Status(400).JSON(fiber.Map{"error": "No code provided"})
	}

	baseURL := os.Getenv("BASE_URL")
	if baseURL == "" {
		baseURL = "http://localhost:5173"
	}
	redirectURI := baseURL + "/auth/spotify/callback"

	token, err := h.client.ExchangeCode(c.Context(), code, redirectURI)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to exchange code: " + err.Error()})
	}

	player, err := h.client.GetPlayer(c.Context(), token.AccessToken, token.RefreshToken)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to fetch Spotify profile: " + err.Error()})
	}

	// state = JWT auth token passed from the frontend
	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		jwtSecret = "your-secret-key-change-in-production"
	}
	parsedToken, parseErr := jwt.Parse(state, func(t *jwt.Token) (interface{}, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method")
		}
		return []byte(jwtSecret), nil
	})
	if parseErr != nil || !parsedToken.Valid {
		return c.Redirect(baseURL + "/my-profile?error=spotify_auth_failed")
	}
	claims, ok := parsedToken.Claims.(jwt.MapClaims)
	if !ok {
		return c.Redirect(baseURL + "/my-profile?error=spotify_auth_failed")
	}
	rawUID, ok := claims["user_id"].(float64)
	if !ok {
		return c.Redirect(baseURL + "/my-profile?error=spotify_auth_failed")
	}
	userID := uint(rawUID)

	platformID := player.User.ID
	platformUsername := player.User.DisplayName
	if platformUsername == "" {
		platformUsername = player.User.ID
	}

	// Don't store refresh token in the JSON visible to public
	playerForStorage := *player
	profileJSON, _ := json.Marshal(playerForStorage)

	var existing models.PlatformConnection
	if database.DB.Where("platform = ? AND platform_user_id = ? AND is_active = ?", "spotify", platformID, true).
		First(&existing).Error == nil {
		database.SaveSnapshot(&existing)
		existing.ProfileData = string(profileJSON)
		existing.PlatformUsername = platformUsername
		existing.LastSyncAt = time.Now()
		database.DB.Save(&existing)
	} else {
		database.DB.Model(&models.PlatformConnection{}).
			Where("user_id = ? AND platform = ?", userID, "spotify").Update("is_active", false)

		conn := models.PlatformConnection{
			UserID: userID, Platform: "spotify",
			PlatformUserID: platformID, PlatformUsername: platformUsername,
			ProfileData: string(profileJSON), LastSyncAt: time.Now(), IsActive: true,
		}
		database.DB.Create(&conn)
	}

	return c.Redirect(baseURL + "/my-profile?connected=spotify")
}

func (h *SpotifyHandler) Disconnect(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}
	result := database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "spotify").Update("is_active", false)
	if result.RowsAffected == 0 {
		return c.Status(404).JSON(fiber.Map{"error": "No Spotify connection found"})
	}
	return c.JSON(fiber.Map{"message": "Spotify disconnected"})
}
