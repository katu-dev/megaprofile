package brawlstars

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"
)


type Client struct {
	apiKey     string
	httpClient *http.Client
	baseURL    string
}

func NewClient(apiKey string) *Client {
	return &Client{
		apiKey:  strings.TrimSpace(apiKey),
		baseURL: "https://api.brawlstars.com/v1",
		httpClient: &http.Client{
			Timeout: 10 * time.Second,
		},
	}
}

type Player struct {
	Tag          string `json:"tag"`
	Name         string `json:"name"`
	NameColor    string `json:"nameColor"`
	Icon         struct {
		ID int `json:"id"`
	} `json:"icon"`
	Trophies          int `json:"trophies"`
	HighestTrophies   int `json:"highestTrophies"`
	ExpLevel          int `json:"expLevel"`
	ExpPoints         int `json:"expPoints"`
	IsQualifiedFromChampionship bool `json:"isQualifiedFromChampionshipChallenge"`
	ThreeVsThreeVictories int `json:"3vs3Victories"`
	SoloVictories         int `json:"soloVictories"`
	DuoVictories          int `json:"duoVictories"`
	BestRoboRumbleTime    int `json:"bestRoboRumbleTime"`
	BestTimeAsBigBrawler  int `json:"bestTimeAsBigBrawler"`
	Club struct {
		Tag  string `json:"tag"`
		Name string `json:"name"`
	} `json:"club"`
	Brawlers []Brawler `json:"brawlers"`
}

type Brawler struct {
	ID       int    `json:"id"`
	Name     string `json:"name"`
	Power    int    `json:"power"`
	Rank     int    `json:"rank"`
	Trophies int    `json:"trophies"`
	HighestTrophies int `json:"highestTrophies"`
	Gears    []struct {
		ID    int    `json:"id"`
		Name  string `json:"name"`
		Level int    `json:"level"`
	} `json:"gears"`
	StarPowers []struct {
		ID   int    `json:"id"`
		Name string `json:"name"`
	} `json:"starPowers"`
	Gadgets []struct {
		ID   int    `json:"id"`
		Name string `json:"name"`
	} `json:"gadgets"`
}

func (c *Client) GetPlayer(ctx context.Context, tag string) (*Player, error) {
	// Normalize tag: ensure it starts with # and encode it
	tag = strings.TrimPrefix(tag, "#")
	encoded := "%23" + tag

	url := fmt.Sprintf("%s/players/%s", c.baseURL, encoded)

	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}
	authHeader := "Bearer " + c.apiKey
	fmt.Printf("DEBUG BS: key_len=%d last_byte=%x url=%s\n", len(c.apiKey), c.apiKey[len(c.apiKey)-1], url)
	req.Header.Set("Authorization", authHeader)
	req.Header.Set("Accept", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode == 404 {
		return nil, fmt.Errorf("player not found")
	}
	if resp.StatusCode != 200 {
		var errBody map[string]interface{}
		json.NewDecoder(resp.Body).Decode(&errBody)
		return nil, fmt.Errorf("API error %d: %v", resp.StatusCode, errBody)
	}

	var player Player
	if err := json.NewDecoder(resp.Body).Decode(&player); err != nil {
		return nil, fmt.Errorf("failed to decode response: %w", err)
	}

	return &player, nil
}
