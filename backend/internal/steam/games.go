package steam

import (
	"context"
	"encoding/json"
	"fmt"
	"sort"
	"time"
)

type OwnedGame struct {
	AppID                    int    `json:"appid"`
	Name                     string `json:"name,omitempty"`
	PlaytimeForever          int    `json:"playtime_forever"`
	PlaytimeWindows          int    `json:"playtime_windows_forever"`
	PlaytimeMac              int    `json:"playtime_mac_forever"`
	PlaytimeLinux            int    `json:"playtime_linux_forever"`
	RTimeLastPlayed          int    `json:"rtime_last_played"`
	PlaytimeDisconnected     int    `json:"playtime_disconnected"`
}

type OwnedGamesResponse struct {
	Response struct {
		GameCount int         `json:"game_count"`
		Games     []OwnedGame `json:"games"`
	} `json:"response"`
}

type RecentlyPlayedGame struct {
	AppID            int    `json:"appid"`
	Name             string `json:"name"`
	Playtime2Weeks   int    `json:"playtime_2weeks"`
	PlaytimeForever  int    `json:"playtime_forever"`
	ImgIconURL       string `json:"img_icon_url"`
	ImgLogoURL       string `json:"img_logo_url"`
	PlaytimeWindows  int    `json:"playtime_windows_forever"`
	PlaytimeMac      int    `json:"playtime_mac_forever"`
	PlaytimeLinux    int    `json:"playtime_linux_forever"`
}

type RecentlyPlayedResponse struct {
	Response struct {
		TotalCount int                  `json:"total_count"`
		Games      []RecentlyPlayedGame `json:"games"`
	} `json:"response"`
}

type GamesInfo struct {
	OwnedGames         []OwnedGame          `json:"owned_games"`
	TotalPlaytimeHours float64              `json:"total_playtime_hours"`
	RecentlyPlayed     []RecentlyPlayedGame `json:"recently_played"`
}

func (c *Client) GetGames(ctx context.Context, steamID string) (*GamesInfo, error) {
	cacheKey := fmt.Sprintf("%sgames:%s", cachePrefix, steamID)
	
	data, err := c.getCachedOrFetch(ctx, cacheKey, 1*time.Hour, func() (interface{}, error) {
		return c.fetchGamesInfo(steamID)
	})
	if err != nil {
		return nil, err
	}

	var games GamesInfo
	if err := json.Unmarshal(data, &games); err != nil {
		return nil, err
	}

	return &games, nil
}

func (c *Client) GetRecentlyPlayed(ctx context.Context, steamID string) (*RecentlyPlayedResponse, error) {
	cacheKey := fmt.Sprintf("%srecent:%s", cachePrefix, steamID)
	
	data, err := c.getCachedOrFetch(ctx, cacheKey, 5*time.Minute, func() (interface{}, error) {
		return c.fetchRecentlyPlayed(steamID)
	})
	if err != nil {
		return nil, err
	}

	var recent RecentlyPlayedResponse
	if err := json.Unmarshal(data, &recent); err != nil {
		return nil, err
	}

	return &recent, nil
}

func (c *Client) fetchGamesInfo(steamID string) (*GamesInfo, error) {
	endpoint := "/IPlayerService/GetOwnedGames/v1/"
	params := map[string]string{
		"steamid":             steamID,
		"include_appinfo":     "true",
		"include_played_free_games": "true",
	}

	body, err := c.fetchSteamAPI(endpoint, params)
	if err != nil {
		return nil, err
	}

	var resp OwnedGamesResponse
	if err := json.Unmarshal(body, &resp); err != nil {
		return nil, err
	}

	games := resp.Response.Games
	
	sort.Slice(games, func(i, j int) bool {
		return games[i].PlaytimeForever > games[j].PlaytimeForever
	})

	totalMinutes := 0
	for _, game := range games {
		totalMinutes += game.PlaytimeForever
	}

	recent, _ := c.fetchRecentlyPlayed(steamID)

	return &GamesInfo{
		OwnedGames:         games,
		TotalPlaytimeHours: float64(totalMinutes) / 60.0,
		RecentlyPlayed:     recent.Response.Games,
	}, nil
}

func (c *Client) fetchRecentlyPlayed(steamID string) (*RecentlyPlayedResponse, error) {
	endpoint := "/IPlayerService/GetRecentlyPlayedGames/v1/"
	params := map[string]string{"steamid": steamID}

	body, err := c.fetchSteamAPI(endpoint, params)
	if err != nil {
		return nil, err
	}

	var resp RecentlyPlayedResponse
	if err := json.Unmarshal(body, &resp); err != nil {
		return nil, err
	}

	return &resp, nil
}
