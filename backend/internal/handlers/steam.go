package handlers

import (
	"megaprofile/internal/steam"
	"sync"

	"github.com/gofiber/fiber/v2"
)

type SteamHandler struct {
	client *steam.Client
}

func NewSteamHandler(client *steam.Client) *SteamHandler {
	return &SteamHandler{client: client}
}

func (h *SteamHandler) RegisterRoutes(router fiber.Router) {
	steam := router.Group("/steam")
	steam.Get("/profile/:steamId", h.GetProfile)
	steam.Get("/games/:steamId", h.GetGames)
	steam.Get("/recent/:steamId", h.GetRecentlyPlayed)
	steam.Get("/full/:steamId", h.GetFullProfile)
}

func (h *SteamHandler) GetProfile(c *fiber.Ctx) error {
	input := c.Params("steamId")
	if input == "" {
		return c.Status(400).JSON(fiber.Map{"error": "steamId is required"})
	}

	steamID, err := h.client.ResolveSteamID(c.Context(), input)
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"error": err.Error()})
	}

	profile, err := h.client.GetProfile(c.Context(), steamID)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}

	return c.JSON(profile)
}

func (h *SteamHandler) GetGames(c *fiber.Ctx) error {
	input := c.Params("steamId")
	if input == "" {
		return c.Status(400).JSON(fiber.Map{"error": "steamId is required"})
	}

	steamID, err := h.client.ResolveSteamID(c.Context(), input)
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"error": err.Error()})
	}

	games, err := h.client.GetGames(c.Context(), steamID)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}

	return c.JSON(games)
}

func (h *SteamHandler) GetRecentlyPlayed(c *fiber.Ctx) error {
	input := c.Params("steamId")
	if input == "" {
		return c.Status(400).JSON(fiber.Map{"error": "steamId is required"})
	}

	steamID, err := h.client.ResolveSteamID(c.Context(), input)
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"error": err.Error()})
	}

	recent, err := h.client.GetRecentlyPlayed(c.Context(), steamID)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}

	return c.JSON(recent)
}

func (h *SteamHandler) GetFullProfile(c *fiber.Ctx) error {
	input := c.Params("steamId")
	if input == "" {
		return c.Status(400).JSON(fiber.Map{"error": "steamId is required"})
	}

	steamID, err := h.client.ResolveSteamID(c.Context(), input)
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"error": err.Error()})
	}

	// Get all data in parallel for maximum efficiency
	type FullProfileData struct {
		Profile *steam.Profile        `json:"profile"`
		Games   *steam.GamesInfo      `json:"games"`
	}

	var profileData FullProfileData
	var wg sync.WaitGroup
	var mu sync.Mutex
	var profileErr, gamesErr error

	wg.Add(2)

	// Get enhanced profile
	go func() {
		defer wg.Done()
		profile, err := h.client.GetProfile(c.Context(), steamID)
		if err != nil {
			profileErr = err
			return
		}
		mu.Lock()
		profileData.Profile = profile
		mu.Unlock()
	}()

	// Get games
	go func() {
		defer wg.Done()
		games, err := h.client.GetGames(c.Context(), steamID)
		if err != nil {
			gamesErr = err
			return
		}
		mu.Lock()
		profileData.Games = games
		mu.Unlock()
	}()

	wg.Wait()

	if profileErr != nil {
		return c.Status(500).JSON(fiber.Map{"error": profileErr.Error()})
	}
	if gamesErr != nil {
		return c.Status(500).JSON(fiber.Map{"error": gamesErr.Error()})
	}

	return c.JSON(profileData)
}
