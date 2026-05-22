package handlers

import (
	"fmt"
	"megaprofile/internal/database"
	"megaprofile/internal/models"
	"regexp"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

type UserHandler struct {
	jwtSecret string
}

type RegisterRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	Username string `json:"username"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type AuthResponse struct {
	Token string       `json:"token"`
	User  *models.User `json:"user"`
}

func NewUserHandler(jwtSecret string) *UserHandler {
	return &UserHandler{
		jwtSecret: jwtSecret,
	}
}

func (h *UserHandler) RegisterRoutes(router fiber.Router) {
	user := router.Group("/user")
	
	// Public routes
	user.Post("/register", h.Register)
	user.Post("/login", h.Login)
	user.Get("/profile/:username", h.GetPublicProfile)
}

func (h *UserHandler) RegisterProtectedRoutes(router fiber.Router) {
	user := router.Group("/user")
	
	// Protected routes (require authentication)
	user.Get("/me", h.GetCurrentUser)
	user.Put("/profile", h.UpdateProfile)
	user.Get("/connections", h.GetConnections)
	user.Delete("/connections/:id", h.DeleteConnection)
}

func (h *UserHandler) Register(c *fiber.Ctx) error {
	var req RegisterRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "Invalid request body"})
	}

	// Validate input
	if err := h.validateRegistration(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": err.Error()})
	}

	// Check if user already exists
	var existingUser models.User
	if err := database.DB.Where("email = ? OR username = ?", req.Email, req.Username).First(&existingUser).Error; err == nil {
		return c.Status(409).JSON(fiber.Map{"error": "User with this email or username already exists"})
	}

	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to hash password"})
	}

	// Create user
	user := models.User{
		Email:        strings.ToLower(req.Email),
		PasswordHash: string(hashedPassword),
		Username:     req.Username,
		DisplayName:  req.Username,
		ProfileSlug:  h.generateProfileSlug(req.Username),
		IsActive:     true,
	}

	if err := database.DB.Create(&user).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to create user"})
	}

	// Generate JWT token
	token, err := h.generateToken(&user)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to generate token"})
	}

	// Create session
	session := models.AuthSession{
		UserID:     user.ID,
		Token:      token,
		ExpiresAt:  time.Now().Add(7 * 24 * time.Hour), // 7 days
		IPAddress:  c.IP(),
		UserAgent:  c.Get("User-Agent"),
		LastUsedAt: time.Now(),
	}
	database.DB.Create(&session)

	// Update last login
	user.LastLoginAt = time.Now()
	database.DB.Save(&user)

	return c.JSON(AuthResponse{
		Token: token,
		User:  &user,
	})
}

func (h *UserHandler) Login(c *fiber.Ctx) error {
	var req LoginRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "Invalid request body"})
	}

	// Find user by email
	var user models.User
	if err := database.DB.Where("email = ?", strings.ToLower(req.Email)).First(&user).Error; err != nil {
		return c.Status(401).JSON(fiber.Map{"error": "Invalid email or password"})
	}

	// Check if account is active
	if !user.IsActive {
		return c.Status(403).JSON(fiber.Map{"error": "Account is disabled"})
	}

	// Verify password
	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		return c.Status(401).JSON(fiber.Map{"error": "Invalid email or password"})
	}

	// Generate JWT token
	token, err := h.generateToken(&user)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to generate token"})
	}

	// Create session
	session := models.AuthSession{
		UserID:     user.ID,
		Token:      token,
		ExpiresAt:  time.Now().Add(7 * 24 * time.Hour),
		IPAddress:  c.IP(),
		UserAgent:  c.Get("User-Agent"),
		LastUsedAt: time.Now(),
	}
	database.DB.Create(&session)

	// Update last login
	user.LastLoginAt = time.Now()
	database.DB.Save(&user)

	return c.JSON(AuthResponse{
		Token: token,
		User:  &user,
	})
}

func (h *UserHandler) GetCurrentUser(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Not authenticated"})
	}

	var user models.User
	if err := database.DB.Preload("Connections").First(&user, userID).Error; err != nil {
		return c.Status(404).JSON(fiber.Map{"error": "User not found"})
	}

	return c.JSON(user)
}

func (h *UserHandler) UpdateProfile(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Not authenticated"})
	}

	var user models.User
	if err := database.DB.First(&user, userID).Error; err != nil {
		return c.Status(404).JSON(fiber.Map{"error": "User not found"})
	}

	var updates struct {
		DisplayName string `json:"display_name"`
		Bio         string `json:"bio"`
		AvatarURL   string `json:"avatar_url"`
	}

	if err := c.BodyParser(&updates); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "Invalid request body"})
	}

	// Update fields
	if updates.DisplayName != "" {
		user.DisplayName = updates.DisplayName
	}
	if updates.Bio != "" {
		user.Bio = updates.Bio
	}
	if updates.AvatarURL != "" {
		user.AvatarURL = updates.AvatarURL
	}

	if err := database.DB.Save(&user).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to update profile"})
	}

	return c.JSON(user)
}

func (h *UserHandler) GetConnections(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Not authenticated"})
	}

	var connections []models.PlatformConnection
	if err := database.DB.Where("user_id = ? AND is_active = ?", userID, true).Find(&connections).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to fetch connections"})
	}

	return c.JSON(connections)
}

func (h *UserHandler) DeleteConnection(c *fiber.Ctx) error {
	userID := c.Locals("user_id")
	if userID == nil {
		return c.Status(401).JSON(fiber.Map{"error": "Not authenticated"})
	}

	connectionID := c.Params("id")
	
	var connection models.PlatformConnection
	if err := database.DB.Where("id = ? AND user_id = ?", connectionID, userID).First(&connection).Error; err != nil {
		return c.Status(404).JSON(fiber.Map{"error": "Connection not found"})
	}

	// Soft delete
	connection.IsActive = false
	if err := database.DB.Save(&connection).Error; err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to delete connection"})
	}

	return c.JSON(fiber.Map{"message": "Connection deleted successfully"})
}

func (h *UserHandler) GetPublicProfile(c *fiber.Ctx) error {
	username := c.Params("username")
	if username == "" {
		return c.Status(400).JSON(fiber.Map{"error": "Username is required"})
	}

	var user models.User
	if err := database.DB.Preload("Connections", "is_active = ?", true).
		Where("username = ?", username).First(&user).Error; err != nil {
		return c.Status(404).JSON(fiber.Map{"error": "User not found"})
	}

	return c.JSON(fiber.Map{
		"id":           user.ID,
		"username":     user.Username,
		"display_name": user.DisplayName,
		"bio":          user.Bio,
		"avatar_url":   user.AvatarURL,
		"connections":  user.Connections,
	})
}

// Helper functions

func (h *UserHandler) validateRegistration(req *RegisterRequest) error {
	// Validate email
	emailRegex := regexp.MustCompile(`^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$`)
	if !emailRegex.MatchString(req.Email) {
		return fmt.Errorf("invalid email format")
	}

	// Validate password
	if len(req.Password) < 8 {
		return fmt.Errorf("password must be at least 8 characters long")
	}

	// Validate username
	usernameRegex := regexp.MustCompile(`^[a-zA-Z0-9_-]{3,20}$`)
	if !usernameRegex.MatchString(req.Username) {
		return fmt.Errorf("username must be 3-20 characters and contain only letters, numbers, underscores, and hyphens")
	}

	return nil
}

func (h *UserHandler) generateProfileSlug(username string) string {
	return strings.ToLower(strings.ReplaceAll(username, " ", "-"))
}

func (h *UserHandler) generateToken(user *models.User) (string, error) {
	claims := jwt.MapClaims{
		"user_id":  user.ID,
		"email":    user.Email,
		"username": user.Username,
		"exp":      time.Now().Add(7 * 24 * time.Hour).Unix(),
		"iat":      time.Now().Unix(),
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(h.jwtSecret))
}
