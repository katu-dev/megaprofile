package auth

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"megaprofile/internal/database"
	"megaprofile/internal/models"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

type AuthService struct {
	db          *gorm.DB
	jwtSecret   string
	steamAPIKey string
}

type Claims struct {
	UserID   uint   `json:"user_id"`
	Email    string `json:"email"`
	SteamID  string `json:"steam_id,omitempty"`
	DiscordID string `json:"discord_id,omitempty"`
	jwt.RegisteredClaims
}

type SteamAuthResponse struct {
	SteamID string `json:"steamid"`
	Success int    `json:"success"`
	Message string `json:"errormsg"`
}

type DiscordAuthResponse struct {
	ID            string `json:"id"`
	Username      string `json:"username"`
	Avatar        string `json:"avatar"`
	Email         string `json:"email"`
	Discriminator string `json:"discriminator"`
}

func NewAuthService(jwtSecret, steamAPIKey string) *AuthService {
	return &AuthService{
		db:          database.GetDB(),
		jwtSecret:   jwtSecret,
		steamAPIKey: steamAPIKey,
	}
}

func (a *AuthService) GenerateJWT(user *models.User) (string, error) {
	claims := &Claims{
		UserID:   user.ID,
		Email:    user.Email,
		SteamID:  user.SteamID,
		DiscordID: user.DiscordID,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(a.jwtSecret))
}

func (a *AuthService) ValidateJWT(tokenString string) (*Claims, error) {
	token, err := jwt.ParseWithClaims(tokenString, &Claims{}, func(token *jwt.Token) (interface{}, error) {
		return []byte(a.jwtSecret), nil
	})

	if err != nil {
		return nil, err
	}

	if claims, ok := token.Claims.(*Claims); ok && token.Valid {
		return claims, nil
	}

	return nil, fmt.Errorf("invalid token")
}

func (a *AuthService) GetOrCreateUserFromSteam(steamID string, steamData map[string]interface{}) (*models.User, error) {
	var user models.User
	
	// First try to find existing user by Steam ID
	err := a.db.Where("steam_id = ?", steamID).First(&user).Error
	if err == nil {
		// User exists, update Steam data
		user.SteamID = steamID
		if name, ok := steamData["personaname"].(string); ok {
			user.SteamName = name
			user.DisplayName = name
		}
		if avatar, ok := steamData["avatarfull"].(string); ok {
			user.SteamAvatar = avatar
		}
		if level, ok := steamData["level"].(float64); ok {
			user.SteamLevel = int(level)
		}
		if country, ok := steamData["loccountrycode"].(string); ok {
			user.SteamCountry = country
		}
		a.db.Save(&user)
		return &user, nil
	}

	if err != gorm.ErrRecordNotFound {
		return nil, err
	}

	// Create new user
	user = models.User{
		SteamID: steamID,
	}
	
	if name, ok := steamData["personaname"].(string); ok {
		user.SteamName = name
		user.DisplayName = name
		user.Email = fmt.Sprintf("%s@steam.local", name) // Placeholder email
	}
	if avatar, ok := steamData["avatarfull"].(string); ok {
		user.SteamAvatar = avatar
	}
	if level, ok := steamData["level"].(float64); ok {
		user.SteamLevel = int(level)
	}
	if country, ok := steamData["loccountrycode"].(string); ok {
		user.SteamCountry = country
	}

	err = a.db.Create(&user).Error
	if err != nil {
		return nil, err
	}

	return &user, nil
}

func (a *AuthService) GetOrCreateUserFromDiscord(discordID string, discordData map[string]interface{}) (*models.User, error) {
	var user models.User
	
	// First try to find existing user by Discord ID
	err := a.db.Where("discord_id = ?", discordID).First(&user).Error
	if err == nil {
		// User exists, update Discord data
		user.DiscordID = discordID
		if username, ok := discordData["username"].(string); ok {
			user.DiscordUsername = username
			if user.DisplayName == "" {
				user.DisplayName = username
			}
		}
		if avatar, ok := discordData["avatar"].(string); ok {
			user.DiscordAvatar = avatar
		}
		if email, ok := discordData["email"].(string); ok {
			user.DiscordEmail = email
			user.Email = email
		}
		a.db.Save(&user)
		return &user, nil
	}

	if err != gorm.ErrRecordNotFound {
		return nil, err
	}

	// Create new user
	user = models.User{
		DiscordID: discordID,
	}
	
	if username, ok := discordData["username"].(string); ok {
		user.DiscordUsername = username
		user.DisplayName = username
	}
	if avatar, ok := discordData["avatar"].(string); ok {
		user.DiscordAvatar = avatar
	}
	if email, ok := discordData["email"].(string); ok {
		user.DiscordEmail = email
		user.Email = email
	} else if discordUsername, ok := discordData["username"].(string); ok {
		user.Email = fmt.Sprintf("%s@discord.local", discordUsername) // Placeholder email
	}

	err = a.db.Create(&user).Error
	if err != nil {
		return nil, err
	}

	return &user, nil
}

func (a *AuthService) MergeAccounts(user *models.User, platform string, platformData map[string]interface{}) error {
	// Update user data based on platform
	if platform == "steam" {
		if steamID, ok := platformData["steamid"].(string); ok {
			user.SteamID = steamID
		}
		if name, ok := platformData["personaname"].(string); ok {
			user.SteamName = name
			if user.DisplayName == "" {
				user.DisplayName = name
			}
		}
		if avatar, ok := platformData["avatarfull"].(string); ok {
			user.SteamAvatar = avatar
		}
		if level, ok := platformData["level"].(float64); ok {
			user.SteamLevel = int(level)
		}
	} else if platform == "discord" {
		if discordID, ok := platformData["id"].(string); ok {
			user.DiscordID = discordID
		}
		if username, ok := platformData["username"].(string); ok {
			user.DiscordUsername = username
			if user.DisplayName == "" {
				user.DisplayName = username
			}
		}
		if avatar, ok := platformData["avatar"].(string); ok {
			user.DiscordAvatar = avatar
		}
		if email, ok := platformData["email"].(string); ok {
			user.DiscordEmail = email
			user.Email = email
		}
	}

	return a.db.Save(user).Error
}

func (a *AuthService) GenerateSessionToken() string {
	bytes := make([]byte, 32)
	rand.Read(bytes)
	return hex.EncodeToString(bytes)
}

func (a *AuthService) CreateAuthSession(userID uint, platform, token string) error {
	session := &models.AuthSession{
		ID:        a.GenerateSessionToken(),
		UserID:    userID,
		Platform:  platform,
		Token:     token,
		ExpiresAt: time.Now().Add(24 * time.Hour),
	}

	return a.db.Create(session).Error
}

func (a *AuthService) Middleware() fiber.Handler {
	return func(c *fiber.Ctx) error {
		token := c.Cookies("auth_token")
		if token == "" {
			token = c.Get("Authorization")
			if len(token) > 7 && token[:7] == "Bearer " {
				token = token[7:]
			}
		}

		if token == "" {
			return c.Status(401).JSON(fiber.Map{"error": "No authentication token provided"})
		}

		claims, err := a.ValidateJWT(token)
		if err != nil {
			return c.Status(401).JSON(fiber.Map{"error": "Invalid token"})
		}

		// Add user info to context
		c.Locals("user_id", claims.UserID)
		c.Locals("email", claims.Email)
		c.Locals("steam_id", claims.SteamID)
		c.Locals("discord_id", claims.DiscordID)

		return c.Next()
	}
}
