package handlers

import (
	"encoding/json"
	"megaprofile/internal/database"
	gh "megaprofile/internal/github"
	"megaprofile/internal/models"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
)

type GitHubHandler struct{ client *gh.Client }

func NewGitHubHandler(client *gh.Client) *GitHubHandler { return &GitHubHandler{client: client} }

func (h *GitHubHandler) RegisterRoutes(router fiber.Router) {
	r := router.Group("/github")
	r.Post("/connect", h.Connect)
	r.Delete("/disconnect", h.Disconnect)
}

func (h *GitHubHandler) Connect(c *fiber.Ctx) error {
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
			return c.Status(404).JSON(fiber.Map{"error": "GitHub user not found"})
		}
		return c.Status(500).JSON(fiber.Map{"error": "Failed to fetch GitHub profile: " + err.Error()})
	}

	platformUsername := player.User.Login

	var existing models.PlatformConnection
	if err := database.DB.Where("platform = ? AND platform_user_id = ? AND is_active = ?", "github", platformUsername, true).
		First(&existing).Error; err == nil {
		if existing.UserID != userID.(uint) {
			return c.Status(409).JSON(fiber.Map{"error": "This GitHub account is already connected"})
		}
		profileJSON, _ := json.Marshal(player)
		database.SaveSnapshot(&existing)
		existing.ProfileData = string(profileJSON)
		existing.LastSyncAt = time.Now()
		database.DB.Save(&existing)
		return c.JSON(fiber.Map{"message": "GitHub profile updated", "player": player})
	}

	database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "github").
		Update("is_active", false)

	profileJSON, _ := json.Marshal(player)
	conn := models.PlatformConnection{
		UserID: userID.(uint), Platform: "github",
		PlatformUserID: platformUsername, PlatformUsername: platformUsername,
		ProfileData: string(profileJSON), LastSyncAt: time.Now(), IsActive: true,
	}
	if err := database.DB.Create(&conn).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to save connection"})
	}
	return c.JSON(fiber.Map{"message": "GitHub connected", "player": player, "connection": conn})
}

func (h *GitHubHandler) Disconnect(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Authentication required"})
	}
	result := database.DB.Model(&models.PlatformConnection{}).
		Where("user_id = ? AND platform = ?", userID.(uint), "github").Update("is_active", false)
	if result.RowsAffected == 0 {
		return c.Status(404).JSON(fiber.Map{"error": "No GitHub connection found"})
	}
	return c.JSON(fiber.Map{"message": "GitHub disconnected"})
}
