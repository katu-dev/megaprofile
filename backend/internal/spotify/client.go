package spotify

import (
	"context"
	"encoding/base64"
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
}

func NewClient(clientID, clientSecret string) *Client {
	return &Client{
		clientID:     strings.TrimSpace(clientID),
		clientSecret: strings.TrimSpace(clientSecret),
		httpClient:   &http.Client{Timeout: 10 * time.Second},
	}
}

func (c *Client) ExchangeCode(ctx context.Context, code, redirectURI string) (*TokenResponse, error) {
	data := url.Values{}
	data.Set("grant_type", "authorization_code")
	data.Set("code", code)
	data.Set("redirect_uri", redirectURI)

	req, err := http.NewRequestWithContext(ctx, "POST", "https://accounts.spotify.com/api/token",
		strings.NewReader(data.Encode()))
	if err != nil {
		return nil, err
	}
	creds := base64.StdEncoding.EncodeToString([]byte(c.clientID + ":" + c.clientSecret))
	req.Header.Set("Authorization", "Basic "+creds)
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		var e map[string]interface{}
		json.NewDecoder(resp.Body).Decode(&e)
		return nil, fmt.Errorf("token exchange failed: %v", e)
	}
	var token TokenResponse
	json.NewDecoder(resp.Body).Decode(&token)
	return &token, nil
}

func (c *Client) RefreshToken(ctx context.Context, refreshToken string) (*TokenResponse, error) {
	data := url.Values{}
	data.Set("grant_type", "refresh_token")
	data.Set("refresh_token", refreshToken)

	req, err := http.NewRequestWithContext(ctx, "POST", "https://accounts.spotify.com/api/token",
		strings.NewReader(data.Encode()))
	if err != nil {
		return nil, err
	}
	creds := base64.StdEncoding.EncodeToString([]byte(c.clientID + ":" + c.clientSecret))
	req.Header.Set("Authorization", "Basic "+creds)
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	var token TokenResponse
	json.NewDecoder(resp.Body).Decode(&token)
	return &token, nil
}

type TokenResponse struct {
	AccessToken  string `json:"access_token"`
	TokenType    string `json:"token_type"`
	Scope        string `json:"scope"`
	ExpiresIn    int    `json:"expires_in"`
	RefreshToken string `json:"refresh_token"`
}

type SpotifyUser struct {
	ID          string `json:"id"`
	DisplayName string `json:"display_name"`
	Email       string `json:"email"`
	Country     string `json:"country"`
	Followers   struct {
		Total int `json:"total"`
	} `json:"followers"`
	Images []struct {
		URL string `json:"url"`
	} `json:"images"`
	Product string `json:"product"` // free / premium
}

type Track struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	Artists []struct {
		Name string `json:"name"`
	} `json:"artists"`
	Album struct {
		Name   string `json:"name"`
		Images []struct {
			URL string `json:"url"`
		} `json:"images"`
	} `json:"album"`
	DurationMs  int    `json:"duration_ms"`
	ExternalURL struct {
		Spotify string `json:"spotify"`
	} `json:"external_urls"`
}

type Artist struct {
	ID         string   `json:"id"`
	Name       string   `json:"name"`
	Genres     []string `json:"genres"`
	Popularity int      `json:"popularity"`
	Followers  struct {
		Total int `json:"total"`
	} `json:"followers"`
	Images []struct {
		URL string `json:"url"`
	} `json:"images"`
	ExternalURL struct {
		Spotify string `json:"spotify"`
	} `json:"external_urls"`
}

type NowPlaying struct {
	IsPlaying bool   `json:"is_playing"`
	Item      *Track `json:"item"`
}

type PlayerProfile struct {
	User         *SpotifyUser `json:"user"`
	TopTracks    []Track      `json:"top_tracks"`
	TopArtists   []Artist     `json:"top_artists"`
	NowPlaying   *NowPlaying  `json:"now_playing,omitempty"`
	RefreshToken string       `json:"refresh_token"`
}

func (c *Client) get(ctx context.Context, accessToken, apiURL string, out interface{}) error {
	req, err := http.NewRequestWithContext(ctx, "GET", apiURL, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+accessToken)
	resp, err := c.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode == 204 {
		return nil // no content
	}
	if resp.StatusCode != 200 {
		return fmt.Errorf("API error %d", resp.StatusCode)
	}
	return json.NewDecoder(resp.Body).Decode(out)
}

func (c *Client) GetPlayer(ctx context.Context, accessToken, refreshToken string) (*PlayerProfile, error) {
	var user SpotifyUser
	if err := c.get(ctx, accessToken, "https://api.spotify.com/v1/me", &user); err != nil {
		return nil, err
	}

	var topTracksResp struct {
		Items []Track `json:"items"`
	}
	c.get(ctx, accessToken, "https://api.spotify.com/v1/me/top/tracks?limit=5&time_range=short_term", &topTracksResp)

	var topArtistsResp struct {
		Items []Artist `json:"items"`
	}
	c.get(ctx, accessToken, "https://api.spotify.com/v1/me/top/artists?limit=5&time_range=short_term", &topArtistsResp)

	var nowPlaying NowPlaying
	c.get(ctx, accessToken, "https://api.spotify.com/v1/me/player/currently-playing", &nowPlaying)

	return &PlayerProfile{
		User:         &user,
		TopTracks:    topTracksResp.Items,
		TopArtists:   topArtistsResp.Items,
		NowPlaying:   &nowPlaying,
		RefreshToken: refreshToken,
	}, nil
}

func (c *Client) GetAuthURL(redirectURI, state string) string {
	params := url.Values{}
	params.Set("client_id", c.clientID)
	params.Set("response_type", "code")
	params.Set("redirect_uri", redirectURI)
	params.Set("state", state)
	params.Set("scope", "user-read-private user-read-email user-top-read user-read-currently-playing")
	return "https://accounts.spotify.com/authorize?" + params.Encode()
}
