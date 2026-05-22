package database

import "megaprofile/internal/models"

// SaveSnapshot persists a copy of the connection's current profile_data before it is overwritten.
// Call this immediately before updating an existing PlatformConnection.
func SaveSnapshot(conn *models.PlatformConnection) {
	if conn.ProfileData == "" {
		return
	}
	snap := models.PlatformSnapshot{
		ConnectionID: conn.ID,
		UserID:       conn.UserID,
		Platform:     conn.Platform,
		ProfileData:  conn.ProfileData,
	}
	DB.Create(&snap)
}
