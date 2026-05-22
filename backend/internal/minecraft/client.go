package minecraft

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

type Profile struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

type PlayerProfile struct {
	Profile  *Profile `json:"profile"`
	SkinURL  string   `json:"skin_url"`
	UUID     string   `json:"uuid"`
	Username string   `json:"username"`
}

func (c *Client) get(ctx context.Context, url string, out interface{}) error {
	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return err
	}
	resp, err := c.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode == 404 || resp.StatusCode == 204 {
		return fmt.Errorf("player not found")
	}
	if resp.StatusCode != 200 {
		return fmt.Errorf("API error %d", resp.StatusCode)
	}
	return json.NewDecoder(resp.Body).Decode(out)
}

func (c *Client) GetPlayer(ctx context.Context, username string) (*PlayerProfile, error) {
	var profile Profile
	if err := c.get(ctx, fmt.Sprintf("https://api.mojang.com/users/profiles/minecraft/%s", username), &profile); err != nil {
		return nil, err
	}

	// Format UUID with dashes: 8-4-4-4-12
	raw := profile.ID
	var uuid string
	if len(raw) == 32 {
		uuid = raw[0:8] + "-" + raw[8:12] + "-" + raw[12:16] + "-" + raw[16:20] + "-" + raw[20:32]
	} else {
		uuid = raw
	}

	skinURL := fmt.Sprintf("https://mc-heads.net/body/%s", profile.ID)

	return &PlayerProfile{
		Profile:  &profile,
		SkinURL:  skinURL,
		UUID:     uuid,
		Username: profile.Name,
	}, nil
}
