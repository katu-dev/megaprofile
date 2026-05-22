package handlers

import (
	"encoding/json"
	"megaprofile/internal/database"
	"megaprofile/internal/lol"
	"megaprofile/internal/models"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
)

type LoLHandler struct {
	client *lol.Client
}

func NewLoLHandler(client *lol.Client) *LoLHandler {
	return &LoLHandler{client: client}
}

func (h *LoLHandler) RegisterRoutes(router fiber.Router) {
	r := router.Group("/lol")
	r.Post("/connect", h.Connect)
	r.Delete("/disconnect", h.Disconnect)
}

func (h *LoLHandler) Connect(c *fiber.Ctx) error {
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
		body.Region = "euw"
	}

	player, err := h.client.GetPlayer(c.Context(), body.GameName, body.TagLine, body.Region)
	if err != nil {
		if strings.Contains(err.Error(), "account not found") {
			return c.Status(404).JSON(fiber.Map{"error": "LoL account not found. Check your Riot ID (e.g. Faker#KR1)"})
		}
		if strings.Contains(err.Error(), "invalid API key") {
			return c.Status(500).JSON(fiber.Map{"error": "Riot API not configured on the server."})
		}
		return c.Status(500).JSON(fiber.Map{"error": "Failed to fetch LoL profile: " + err.Error()})
	}

	platformID := player.Account.PUUID
	platformUsername := player.Account.GameName + "#" + player.Account.TagLine

	// Check if already connected to another user
	var existing models.PlatformConnection
	if err := database.DB.Where("platform = ? AND platform_user_id = ? AND is_active = ?", "lol", platformID, true).
		First(&existing).Error; err == nil {
		if existing.UserID != userID.(uint) {
			return c.Status(409).JSON(fiber.Map{"error": "This LoL account is already connected to another user"})
		}
		profileJSON, _ := json.Marshal(player)
		database.SaveSnapshot(&existing)
		existing.ProfileData = string(profileJSON)
		existing.PlatformUsername = platformUsername
		existing.LastSyncAt = time.Now()
		database.DB.Save(&existing)
		return c.JSON(fiber.Map{"message": "LoL profile updated", "player": player})
	}

	database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "lol").
		Update("is_active", false)

	profileJSON, _ := json.Marshal(player)
	connection := models.PlatformConnection{
		UserID:           userID.(uint),
		Platform:         "lol",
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
		"message":    "League of Legends account connected successfully",
		"player":     player,
		"connection": connection,
	})
}

func (h *LoLHandler) Disconnect(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}
	result := database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "lol").
		Update("is_active", false)
	if result.RowsAffected == 0 {
		return c.Status(404).JSON(fiber.Map{"error": "No LoL connection found"})
	}
	return c.JSON(fiber.Map{"message": "League of Legends account disconnected"})
}
