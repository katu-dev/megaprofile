package osu

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type Client struct {
	clientID     string
	clientSecret string
	httpClient   *http.Client
	accessToken  string
	tokenExpiry  time.Time
}

func NewClient(clientID, clientSecret string) *Client {
	return &Client{
		clientID:     strings.TrimSpace(clientID),
		clientSecret: strings.TrimSpace(clientSecret),
		httpClient:   &http.Client{Timeout: 10 * time.Second},
	}
}

func (c *Client) getToken(ctx context.Context) error {
	if c.accessToken != "" && time.Now().Before(c.tokenExpiry) {
		return nil
	}
	data := url.Values{}
	data.Set("client_id", c.clientID)
	data.Set("client_secret", c.clientSecret)
	data.Set("grant_type", "client_credentials")
	data.Set("scope", "public")

	req, err := http.NewRequestWithContext(ctx, "POST", "https://osu.ppy.sh/oauth/token",
		strings.NewReader(data.Encode()))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("Accept", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return fmt.Errorf("token request failed: %d", resp.StatusCode)
	}
	var result struct {
		AccessToken string `json:"access_token"`
		ExpiresIn   int    `json:"expires_in"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return err
	}
	c.accessToken = result.AccessToken
	c.tokenExpiry = time.Now().Add(time.Duration(result.ExpiresIn-60) * time.Second)
	return nil
}

func (c *Client) get(ctx context.Context, apiURL string, out interface{}) error {
	if err := c.getToken(ctx); err != nil {
		return fmt.Errorf("auth failed: %w", err)
	}
	req, err := http.NewRequestWithContext(ctx, "GET", apiURL, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+c.accessToken)
	req.Header.Set("Accept", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode == 404 {
		return fmt.Errorf("user not found")
	}
	if resp.StatusCode != 200 {
		return fmt.Errorf("API error %d", resp.StatusCode)
	}
	return json.NewDecoder(resp.Body).Decode(out)
}

type Statistics struct {
	Level struct {
		Current  int `json:"current"`
		Progress int `json:"progress"`
	} `json:"level"`
	GlobalRank       int     `json:"global_rank"`
	CountryRank      int     `json:"country_rank"`
	PP               float64 `json:"pp"`
	HitAccuracy      float64 `json:"hit_accuracy"`
	PlayCount        int     `json:"play_count"`
	PlayTime         int     `json:"play_time"`
	TotalScore       int64   `json:"total_score"`
	TotalHits        int64   `json:"total_hits"`
	MaximumCombo     int     `json:"maximum_combo"`
	ReplaysWatchedByOthers int `json:"replays_watched_by_others"`
	GradeCounts struct {
		SS  int `json:"ss"`
		SSH int `json:"ssh"`
		S   int `json:"s"`
		SH  int `json:"sh"`
		A   int `json:"a"`
	} `json:"grade_counts"`
}

type User struct {
	ID            int        `json:"id"`
	Username      string     `json:"username"`
	AvatarURL     string     `json:"avatar_url"`
	CoverURL      string     `json:"cover_url"`
	Country       struct {
		Code string `json:"code"`
		Name string `json:"name"`
	} `json:"country"`
	Title         string     `json:"title"`
	Playmode      string     `json:"playmode"`
	JoinDate      string     `json:"join_date"`
	Statistics    Statistics `json:"statistics"`
	SupportLevel  int        `json:"support_level"`
	IsOnline      bool       `json:"is_online"`
}

type Score struct {
	BeatmapID int     `json:"beatmap_id"`
	Score     int64   `json:"score"`
	MaxCombo  int     `json:"max_combo"`
	PP        float64 `json:"pp"`
	Rank      string  `json:"rank"`
	Beatmap   *struct {
		DifficultyRating float64 `json:"difficulty_rating"`
		Version          string  `json:"version"`
		BeatmapSet       *struct {
			Title  string `json:"title"`
			Artist string `json:"artist"`
		} `json:"beatmapset"`
	} `json:"beatmap"`
}

type PlayerProfile struct {
	User      *User   `json:"user"`
	TopScores []Score `json:"top_scores"`
	Mode      string  `json:"mode"`
}

func (c *Client) GetPlayer(ctx context.Context, username, mode string) (*PlayerProfile, error) {
	if mode == "" {
		mode = "osu"
	}
	var user User
	if err := c.get(ctx, fmt.Sprintf("https://osu.ppy.sh/api/v2/users/%s/%s", url.PathEscape(username), mode), &user); err != nil {
		return nil, err
	}

	var scores []Score
	c.get(ctx, fmt.Sprintf("https://osu.ppy.sh/api/v2/users/%d/scores/best?mode=%s&limit=5", user.ID, mode), &scores)

	return &PlayerProfile{
		User:      &user,
		TopScores: scores,
		Mode:      mode,
	}, nil
}
