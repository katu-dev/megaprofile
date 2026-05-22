package handlers

import (
	"encoding/json"
	"megaprofile/internal/brawlstars"
	"megaprofile/internal/database"
	"megaprofile/internal/models"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
)

type BrawlStarsHandler struct {
	client *brawlstars.Client
}

func NewBrawlStarsHandler(client *brawlstars.Client) *BrawlStarsHandler {
	return &BrawlStarsHandler{client: client}
}

func (h *BrawlStarsHandler) RegisterRoutes(router fiber.Router) {
	bs := router.Group("/brawlstars")
	bs.Post("/connect", h.Connect)
	bs.Delete("/disconnect", h.Disconnect)
}

// Connect links a Brawl Stars player tag to the authenticated user
func (h *BrawlStarsHandler) Connect(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}

	var body struct {
		Tag string `json:"tag"`
	}
	if err := c.BodyParser(&body); err != nil || body.Tag == "" {
		return c.Status(400).JSON(fiber.Map{"error": "Player tag is required"})
	}

	// Normalize tag
	tag := strings.TrimPrefix(body.Tag, "#")
	tag = strings.ToUpper(tag)

	// Fetch player from API to validate tag
	player, err := h.client.GetPlayer(c.Context(), tag)
	if err != nil {
		if strings.Contains(err.Error(), "player not found") {
			return c.Status(404).JSON(fiber.Map{"error": "Brawl Stars player not found. Check your player tag."})
		}
		return c.Status(500).JSON(fiber.Map{"error": "Failed to fetch Brawl Stars profile: " + err.Error()})
	}

	// Check if already connected to another user
	var existing models.PlatformConnection
	if err := database.DB.Where("platform = ? AND platform_user_id = ? AND is_active = ?", "brawlstars", "#"+tag, true).First(&existing).Error; err == nil {
		if existing.UserID != userID.(uint) {
			return c.Status(409).JSON(fiber.Map{"error": "This Brawl Stars account is already connected to another user"})
		}
		// Update existing
		profileJSON, _ := json.Marshal(player)
		database.SaveSnapshot(&existing)
		existing.ProfileData = string(profileJSON)
		existing.PlatformUsername = player.Name
		existing.LastSyncAt = time.Now()
		database.DB.Save(&existing)
		return c.JSON(fiber.Map{"message": "Brawl Stars profile updated", "player": player})
	}

	// Deactivate any old BS connection for this user
	database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "brawlstars").
		Update("is_active", false)

	// Create new connection
	profileJSON, _ := json.Marshal(player)
	connection := models.PlatformConnection{
		UserID:           userID.(uint),
		Platform:         "brawlstars",
		PlatformUserID:   "#" + tag,
		PlatformUsername: player.Name,
		ProfileData:      string(profileJSON),
		LastSyncAt:       time.Now(),
		IsActive:         true,
	}

	if err := database.DB.Create(&connection).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to save connection"})
	}

	return c.JSON(fiber.Map{
		"message":    "Brawl Stars account connected successfully",
		"player":     player,
		"connection": connection,
	})
}

func (h *BrawlStarsHandler) Disconnect(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}

	result := database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "brawlstars").
		Update("is_active", false)

	if result.RowsAffected == 0 {
		return c.Status(404).JSON(fiber.Map{"error": "No Brawl Stars connection found"})
	}

	return c.JSON(fiber.Map{"message": "Brawl Stars account disconnected"})
}
