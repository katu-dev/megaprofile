package main

import (
	"log"
	"megaprofile/internal/brawlstars"
	"megaprofile/internal/chess"
	"megaprofile/internal/cache"
	"megaprofile/internal/database"
	gh "megaprofile/internal/github"
	"megaprofile/internal/handlers"
	"megaprofile/internal/letterboxd"
	"megaprofile/internal/lol"
	"megaprofile/internal/middleware"
	"megaprofile/internal/minecraft"
	"megaprofile/internal/osu"
	"megaprofile/internal/spotify"
	"megaprofile/internal/steam"
	"megaprofile/internal/valorant"
	"os"
	"strings"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
)

func main() {
	// Initialize database
	if err := database.InitDatabase(); err != nil {
		log.Fatal("Failed to initialize database:", err)
	}

	app := fiber.New()

	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins: "*",
		AllowMethods: "GET,POST,PUT,DELETE",
		AllowHeaders: "Origin,Content-Type,Accept,Authorization",
		AllowCredentials: true,
	}))

	// Initialize services
	redisClient := cache.NewRedisClient(os.Getenv("REDIS_URL"))
	
	steamAPIKey := os.Getenv("STEAM_API_KEY")
	if steamAPIKey == "" {
		log.Println("WARNING: STEAM_API_KEY not set. Steam authentication will not work.")
		log.Println("Get your Steam API key from: https://steamcommunity.com/dev/apikey")
	}
	
	steamClient := steam.NewClient(steamAPIKey, redisClient)
	
	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		jwtSecret = "your-secret-key-change-in-production"
		log.Println("WARNING: Using default JWT_SECRET. Set JWT_SECRET environment variable in production.")
	}
	
	bsAPIKey := strings.TrimSpace(os.Getenv("BRAWLSTARS_API_KEY"))
	if bsAPIKey == "" {
		log.Println("WARNING: BRAWLSTARS_API_KEY not set. Brawl Stars integration will not work.")
	}
	bsClient := brawlstars.NewClient(bsAPIKey)

	riotAPIKey := strings.TrimSpace(os.Getenv("RIOT_API_KEY"))
	if riotAPIKey == "" {
		log.Println("WARNING: RIOT_API_KEY not set. Valorant integration will not work.")
	}
	valorantClient := valorant.NewClient(riotAPIKey)
	lolClient := lol.NewClient(riotAPIKey)

	// New integrations
	chessClient := chess.NewClient()
	githubClient := gh.NewClient(strings.TrimSpace(os.Getenv("GITHUB_TOKEN")))

	osuClientID := strings.TrimSpace(os.Getenv("OSU_CLIENT_ID"))
	osuClientSecret := strings.TrimSpace(os.Getenv("OSU_CLIENT_SECRET"))
	if osuClientID == "" {
		log.Println("WARNING: OSU_CLIENT_ID not set. osu! integration will not work.")
	}
	osuClient := osu.NewClient(osuClientID, osuClientSecret)

	spotifyClientID := strings.TrimSpace(os.Getenv("SPOTIFY_CLIENT_ID"))
	spotifyClientSecret := strings.TrimSpace(os.Getenv("SPOTIFY_CLIENT_SECRET"))
	if spotifyClientID == "" {
		log.Println("WARNING: SPOTIFY_CLIENT_ID not set. Spotify integration will not work.")
	}
	spotifyClient := spotify.NewClient(spotifyClientID, spotifyClientSecret)

	minecraftClient := minecraft.NewClient()
	letterboxdClient := letterboxd.NewClient()

	// Initialize handlers
	steamHandler := handlers.NewSteamHandler(steamClient)
	userHandler := handlers.NewUserHandler(jwtSecret)
	platformHandler := handlers.NewPlatformHandler(steamClient, jwtSecret)
	bsHandler := handlers.NewBrawlStarsHandler(bsClient)
	valorantHandler := handlers.NewValorantHandler(valorantClient)
	lolHandler := handlers.NewLoLHandler(lolClient)
	chessHandler := handlers.NewChessHandler(chessClient)
	githubHandler := handlers.NewGitHubHandler(githubClient)
	osuHandler := handlers.NewOsuHandler(osuClient)
	spotifyHandler := handlers.NewSpotifyHandler(spotifyClient)
	minecraftHandler := handlers.NewMinecraftHandler(minecraftClient)
	letterboxdHandler := handlers.NewLetterboxdHandler(letterboxdClient)

	// Register routes
	api := app.Group("/api")
	
	// Public routes (no auth required)
	steamHandler.RegisterRoutes(api)
	userHandler.RegisterRoutes(api) // register, login
	
	// Protected routes (require authentication)
	protected := api.Group("")
	protected.Use(middleware.AuthMiddleware(jwtSecret))
	userHandler.RegisterProtectedRoutes(protected) // me, profile, connections
	platformHandler.RegisterRoutes(protected)
	bsHandler.RegisterRoutes(protected)
	valorantHandler.RegisterRoutes(protected)
	lolHandler.RegisterRoutes(protected)
	chessHandler.RegisterRoutes(protected)
	githubHandler.RegisterRoutes(protected)
	osuHandler.RegisterRoutes(protected)
	spotifyHandler.RegisterRoutes(protected, api)
	minecraftHandler.RegisterRoutes(protected)
	letterboxdHandler.RegisterRoutes(protected)

	// Health check
	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok", "message": "MegaProfile API is running"})
	})

	log.Fatal(app.Listen(":8080"))
}
