package handlers

import (
	"encoding/json"
	"megaprofile/internal/database"
	"megaprofile/internal/models"
	"megaprofile/internal/valorant"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
)

type ValorantHandler struct {
	client *valorant.Client
}

func NewValorantHandler(client *valorant.Client) *ValorantHandler {
	return &ValorantHandler{client: client}
}

func (h *ValorantHandler) RegisterRoutes(router fiber.Router) {
	v := router.Group("/valorant")
	v.Post("/connect", h.Connect)
	v.Delete("/disconnect", h.Disconnect)
}

// Connect links a Valorant account to the authenticated user
// Body: { "game_name": "katuyo", "tag_line": "EUW", "region": "eu" }
func (h *ValorantHandler) Connect(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}

	var body struct {
		GameName string `json:"game_name"`
		TagLine  string `json:"tag_line"`
		Region   string `json:"region"`
	}
	if err := c.BodyParser(&body); err != nil || body.GameName == "" || body.TagLine == "" {
		return c.Status(400).JSON(fiber.Map{"error": "game_name and tag_line are required"})
	}

	if body.Region == "" {
		body.Region = "eu"
	}

	// Fetch from Riot API to validate
	player, err := h.client.GetPlayer(c.Context(), body.GameName, body.TagLine, body.Region)
	if err != nil {
		if strings.Contains(err.Error(), "account not found") {
			return c.Status(404).JSON(fiber.Map{"error": "Valorant account not found. Check your Riot ID (e.g. katuyo#EUW)"})
		}
		if strings.Contains(err.Error(), "invalid API key") {
			return c.Status(500).JSON(fiber.Map{"error": "Riot API not configured on the server."})
		}
		return c.Status(500).JSON(fiber.Map{"error": "Failed to fetch Valorant profile: " + err.Error()})
	}

	platformID := player.Account.PUUID
	platformUsername := player.Account.GameName + "#" + player.Account.TagLine

	// Check if already connected to another user
	var existing models.PlatformConnection
	if err := database.DB.Where("platform = ? AND platform_user_id = ? AND is_active = ?", "valorant", platformID, true).
		First(&existing).Error; err == nil {
		if existing.UserID != userID.(uint) {
			return c.Status(409).JSON(fiber.Map{"error": "This Valorant account is already connected to another user"})
		}
		// Update existing
		profileJSON, _ := json.Marshal(player)
		database.SaveSnapshot(&existing)
		existing.ProfileData = string(profileJSON)
		existing.PlatformUsername = platformUsername
		existing.LastSyncAt = time.Now()
		database.DB.Save(&existing)
		return c.JSON(fiber.Map{"message": "Valorant profile updated", "player": player})
	}

	// Deactivate any old Valorant connection for this user
	database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "valorant").
		Update("is_active", false)

	// Create new connection
	profileJSON, _ := json.Marshal(player)
	connection := models.PlatformConnection{
		UserID:           userID.(uint),
		Platform:         "valorant",
		PlatformUserID:   platformID,
		PlatformUsername: platformUsername,
		ProfileData:      string(profileJSON),
		LastSyncAt:       time.Now(),
		IsActive:         true,
	}

	if err := database.DB.Create(&connection).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to save connection"})
	}

	return c.JSON(fiber.Map{
		"message":    "Valorant account connected successfully",
		"player":     player,
		"connection": connection,
	})
}

func (h *ValorantHandler) Disconnect(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}

	result := database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "valorant").
		Update("is_active", false)

	if result.RowsAffected == 0 {
		return c.Status(404).JSON(fiber.Map{"error": "No Valorant connection found"})
	}

	return c.JSON(fiber.Map{"message": "Valorant account disconnected"})
}
