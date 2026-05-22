package handlers

import (
	"encoding/json"
	"megaprofile/internal/database"
	"megaprofile/internal/letterboxd"
	"megaprofile/internal/models"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
)

type LetterboxdHandler struct{ client *letterboxd.Client }

func NewLetterboxdHandler(client *letterboxd.Client) *LetterboxdHandler {
	return &LetterboxdHandler{client: client}
}

func (h *LetterboxdHandler) RegisterRoutes(router fiber.Router) {
	r := router.Group("/letterboxd")
	r.Post("/connect", h.Connect)
	r.Delete("/disconnect", h.Disconnect)
}

func (h *LetterboxdHandler) Connect(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}
	var body struct {
		Username string `json:"username"`
	}
	if err := c.BodyParser(&body); err != nil || strings.TrimSpace(body.Username) == "" {
		return c.Status(400).JSON(fiber.Map{"error": "username is required"})
	}
	player, err := h.client.GetPlayer(c.Context(), strings.TrimSpace(body.Username))
	if err != nil {
		if strings.Contains(err.Error(), "not found") {
			return c.Status(404).JSON(fiber.Map{"error": "Letterboxd user not found"})
		}
		return c.Status(500).JSON(fiber.Map{"error": "Failed to fetch Letterboxd profile: " + err.Error()})
	}

	platformID := strings.ToLower(player.Username)
	platformUsername := player.Username

	var existing models.PlatformConnection
	if err := database.DB.Where("platform = ? AND platform_user_id = ? AND is_active = ?", "letterboxd", platformID, true).
		First(&existing).Error; err == nil {
		if existing.UserID != userID.(uint) {
			return c.Status(409).JSON(fiber.Map{"error": "This Letterboxd account is already connected"})
		}
		profileJSON, _ := json.Marshal(player)
		database.SaveSnapshot(&existing)
		existing.ProfileData = string(profileJSON)
		existing.PlatformUsername = platformUsername
		existing.LastSyncAt = time.Now()
		database.DB.Save(&existing)
		return c.JSON(fiber.Map{"message": "Letterboxd profile updated", "player": player})
	}

	database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "letterboxd").Update("is_active", false)

	profileJSON, _ := json.Marshal(player)
	conn := models.PlatformConnection{
		UserID: userID.(uint), Platform: "letterboxd",
		PlatformUserID: platformID, PlatformUsername: platformUsername,
		ProfileData: string(profileJSON), LastSyncAt: time.Now(), IsActive: true,
	}
	if err := database.DB.Create(&conn).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to save connection"})
	}
	return c.JSON(fiber.Map{"message": "Letterboxd connected", "player": player, "connection": conn})
}

func (h *LetterboxdHandler) Disconnect(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}
	result := database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "letterboxd").Update("is_active", false)
	if result.RowsAffected == 0 {
		return c.Status(404).JSON(fiber.Map{"error": "No Letterboxd connection found"})
	}
	return c.JSON(fiber.Map{"message": "Letterboxd disconnected"})
}
