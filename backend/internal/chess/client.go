package chess

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

type Client struct {
	httpClient *http.Client
}

func NewClient() *Client {
	return &Client{
		httpClient: &http.Client{Timeout: 10 * time.Second},
	}
}

type Stats struct {
	ChessRapid  *RatingEntry `json:"chess_rapid,omitempty"`
	ChessBlitz  *RatingEntry `json:"chess_blitz,omitempty"`
	ChessBullet *RatingEntry `json:"chess_bullet,omitempty"`
	ChessDaily  *RatingEntry `json:"chess_daily,omitempty"`
	Tactics     *Tactics     `json:"tactics,omitempty"`
	Puzzle      *Puzzle      `json:"puzzle_rush,omitempty"`
}

type RatingEntry struct {
	Last   RatingPoint `json:"last"`
	Best   RatingPoint `json:"best"`
	Record Record      `json:"record"`
}

type RatingPoint struct {
	Rating int   `json:"rating"`
	Date   int64 `json:"date"`
}

type Record struct {
	Win  int `json:"win"`
	Loss int `json:"loss"`
	Draw int `json:"draw"`
}

type Tactics struct {
	Highest RatingPoint `json:"highest"`
	Lowest  RatingPoint `json:"lowest"`
}

type Puzzle struct {
	Best struct {
		Score int `json:"score"`
	} `json:"best"`
}

type Profile struct {
	Username  string `json:"username"`
	Name      string `json:"name"`
	Title     string `json:"title"`
	Avatar    string `json:"avatar"`
	Followers int    `json:"followers"`
	Country   string `json:"country"`
	Location  string `json:"location"`
	Joined    int64  `json:"joined"`
	LastOnline int64 `json:"last_online"`
	Verified  bool   `json:"verified"`
	League    string `json:"league"`
}

type PlayerProfile struct {
	Profile  *Profile `json:"profile"`
	Stats    *Stats   `json:"stats"`
	Username string   `json:"username"`
}

func (c *Client) get(ctx context.Context, url string, out interface{}) error {
	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return err
	}
	req.Header.Set("User-Agent", "MegaProfile/1.0")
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

func (c *Client) GetPlayer(ctx context.Context, username string) (*PlayerProfile, error) {
	var profile Profile
	if err := c.get(ctx, fmt.Sprintf("https://api.chess.com/pub/player/%s", username), &profile); err != nil {
		return nil, err
	}

	var stats Stats
	c.get(ctx, fmt.Sprintf("https://api.chess.com/pub/player/%s/stats", username), &stats)

	return &PlayerProfile{
		Profile:  &profile,
		Stats:    &stats,
		Username: username,
	}, nil
}
