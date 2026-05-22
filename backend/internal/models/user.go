package models

import (
	"time"
	"gorm.io/gorm"
)

// User represents the main user account with email/password authentication
type User struct {
	ID        uint           `json:"id" gorm:"primaryKey"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `json:"-" gorm:"index"`
	
	// Core Authentication
	Email        string `json:"email" gorm:"uniqueIndex;not null"`
	PasswordHash string `json:"-" gorm:"not null"` // bcrypt hash
	Username     string `json:"username" gorm:"uniqueIndex;not null"`
	
	// Profile Information
	DisplayName  string `json:"display_name"`
	Bio          string `json:"bio" gorm:"type:text"`
	AvatarURL    string `json:"avatar_url"`
	ProfileSlug  string `json:"profile_slug" gorm:"uniqueIndex"` // e.g., /u/johndoe
	
	// Account Status
	EmailVerified bool      `json:"email_verified" gorm:"default:false"`
	IsActive      bool      `json:"is_active" gorm:"default:true"`
	LastLoginAt   time.Time `json:"last_login_at"`
	
	// Relationships
	Connections []PlatformConnection `json:"connections" gorm:"foreignKey:UserID"`
	Sessions    []AuthSession        `json:"-" gorm:"foreignKey:UserID"`
}

// PlatformConnection represents a linked platform account (Steam, Discord, etc.)
type PlatformConnection struct {
	ID        uint           `json:"id" gorm:"primaryKey"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `json:"-" gorm:"index"`
	
	UserID   uint   `json:"user_id" gorm:"index;not null"`
	Platform string `json:"platform" gorm:"not null"` // "steam", "discord", "xbox", "psn", etc.
	
	// Platform-specific identifiers
	PlatformUserID string `json:"platform_user_id" gorm:"index"`
	PlatformUsername string `json:"platform_username"`
	PlatformEmail    string `json:"platform_email"`
	
	// OAuth tokens (encrypted in production)
	AccessToken  string    `json:"-" gorm:"type:text"`
	RefreshToken string    `json:"-" gorm:"type:text"`
	TokenExpiry  time.Time `json:"-"`
	
	// Profile data cache (JSON)
	ProfileData string    `json:"profile_data" gorm:"type:jsonb"` // Stores platform-specific data
	LastSyncAt  time.Time `json:"last_sync_at"`
	
	// Connection status
	IsActive bool `json:"is_active" gorm:"default:true"`
	
	// Relationships
	User User `json:"-" gorm:"foreignKey:UserID"`
}

// PlatformSnapshot stores a historical copy of profile_data each time it is refreshed.
// This enables time-series analytics and graphs in the future.
type PlatformSnapshot struct {
	ID           uint      `json:"id" gorm:"primaryKey"`
	CreatedAt    time.Time `json:"created_at" gorm:"index"`
	ConnectionID uint      `json:"connection_id" gorm:"index;not null"`
	UserID       uint      `json:"user_id" gorm:"index;not null"`
	Platform     string    `json:"platform" gorm:"not null;index"`
	ProfileData  string    `json:"profile_data" gorm:"type:jsonb"`
}

// AuthSession represents an active user session
type AuthSession struct {
	ID        uint      `json:"id" gorm:"primaryKey;autoIncrement"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	
	UserID    uint      `json:"user_id" gorm:"index;not null"`
	Token     string    `json:"-" gorm:"uniqueIndex;not null"` // JWT token
	ExpiresAt time.Time `json:"expires_at"`
	
	// Session metadata
	IPAddress string `json:"ip_address"`
	UserAgent string `json:"user_agent"`
	LastUsedAt time.Time `json:"last_used_at"`
	
	// Relationships
	User User `json:"-" gorm:"foreignKey:UserID"`
}

// MergedProfile represents the combined data from both platforms
type MergedProfile struct {
	User        User                 `json:"user"`
	SteamData   *SteamProfileData    `json:"steam_data,omitempty"`
	DiscordData *DiscordProfileData  `json:"discord_data,omitempty"`
	
	// Computed metrics
	TotalPlaytime     float64 `json:"total_playtime"`
	TotalConnections  int     `json:"total_connections"`
	LastActivity      time.Time `json:"last_activity"`
	ProfileCompletion float64 `json:"profile_completion"` // percentage
}

type SteamProfileData struct {
	Summary        interface{} `json:"summary"`
	Games          interface{} `json:"games"`
	Badges         interface{} `json:"badges"`
	Friends        interface{} `json:"friends"`
	PlaytimeHours  float64     `json:"playtime_hours"`
	GameCount      int         `json:"game_count"`
	LastSync       time.Time   `json:"last_sync"`
}

type DiscordProfileData struct {
	User      interface{} `json:"user"`
	Guilds    interface{} `json:"guilds"`
	Activities interface{} `json:"activities"`
	LastSync  time.Time   `json:"last_sync"`
}
