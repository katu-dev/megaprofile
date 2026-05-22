package handlers

import (
	"encoding/json"
	"megaprofile/internal/database"
	"megaprofile/internal/models"
	"megaprofile/internal/osu"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
)

type OsuHandler struct{ client *osu.Client }

func NewOsuHandler(client *osu.Client) *OsuHandler { return &OsuHandler{client: client} }

func (h *OsuHandler) RegisterRoutes(router fiber.Router) {
	r := router.Group("/osu")
	r.Post("/connect", h.Connect)
	r.Delete("/disconnect", h.Disconnect)
}

func (h *OsuHandler) Connect(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}
	var body struct {
		Username string `json:"username"`
		Mode     string `json:"mode"`
	}
	if err := c.BodyParser(&body); err != nil || strings.TrimSpace(body.Username) == "" {
		return c.Status(400).JSON(fiber.Map{"error": "username is required"})
	}
	if body.Mode == "" {
		body.Mode = "osu"
	}

	player, err := h.client.GetPlayer(c.Context(), strings.TrimSpace(body.Username), body.Mode)
	if err != nil {
		if strings.Contains(err.Error(), "not found") {
			return c.Status(404).JSON(fiber.Map{"error": "osu! user not found"})
		}
		if strings.Contains(err.Error(), "auth failed") {
			return c.Status(500).JSON(fiber.Map{"error": "osu! API not configured on the server"})
		}
		return c.Status(500).JSON(fiber.Map{"error": "Failed to fetch osu! profile: " + err.Error()})
	}

	platformID := strings.ToLower(player.User.Username)
	platformUsername := player.User.Username

	var existing models.PlatformConnection
	if err := database.DB.Where("platform = ? AND platform_user_id = ? AND is_active = ?", "osu", platformID, true).
		First(&existing).Error; err == nil {
		if existing.UserID != userID.(uint) {
			return c.Status(409).JSON(fiber.Map{"error": "This osu! account is already connected"})
		}
		profileJSON, _ := json.Marshal(player)
		database.SaveSnapshot(&existing)
		existing.ProfileData = string(profileJSON)
		existing.PlatformUsername = platformUsername
		existing.LastSyncAt = time.Now()
		database.DB.Save(&existing)
		return c.JSON(fiber.Map{"message": "osu! profile updated", "player": player})
	}

	database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "osu").Update("is_active", false)

	profileJSON, _ := json.Marshal(player)
	conn := models.PlatformConnection{
		UserID: userID.(uint), Platform: "osu",
		PlatformUserID: platformID, PlatformUsername: platformUsername,
		ProfileData: string(profileJSON), LastSyncAt: time.Now(), IsActive: true,
	}
	if err := database.DB.Create(&conn).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to save connection"})
	}
	return c.JSON(fiber.Map{"message": "osu! connected", "player": player, "connection": conn})
}

func (h *OsuHandler) Disconnect(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}
	result := database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "osu").Update("is_active", false)
	if result.RowsAffected == 0 {
		return c.Status(404).JSON(fiber.Map{"error": "No osu! connection found"})
	}
	return c.JSON(fiber.Map{"message": "osu! disconnected"})
}
