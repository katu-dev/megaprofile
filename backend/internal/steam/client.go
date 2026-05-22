package steam

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"megaprofile/internal/cache"
	"net/http"
	"time"
)

const (
	steamAPIBase = "https://api.steampowered.com"
	cachePrefix  = "steam:"
)

type Client struct {
	apiKey      string
	httpClient  *http.Client
	cache       *cache.RedisClient
}

func NewClient(apiKey string, cacheClient *cache.RedisClient) *Client {
	return &Client{
		apiKey: apiKey,
		httpClient: &http.Client{
			Timeout: 10 * time.Second,
		},
		cache: cacheClient,
	}
}

func (c *Client) getCachedOrFetch(ctx context.Context, cacheKey string, ttl time.Duration, fetchFn func() (interface{}, error)) ([]byte, error) {
	cached, err := c.cache.Get(ctx, cacheKey)
	if err == nil && cached != "" {
		return []byte(cached), nil
	}

	data, err := fetchFn()
	if err != nil {
		return nil, err
	}

	jsonData, err := json.Marshal(data)
	if err != nil {
		return nil, err
	}

	c.cache.Set(ctx, cacheKey, string(jsonData), ttl)
	return jsonData, nil
}

func (c *Client) fetchSteamAPI(endpoint string, params map[string]string) ([]byte, error) {
	url := fmt.Sprintf("%s%s", steamAPIBase, endpoint)
	
	req, err := http.NewRequest("GET", url, nil)
	if err != nil {
		return nil, err
	}

	q := req.URL.Query()
	q.Add("key", c.apiKey)
	for k, v := range params {
		q.Add(k, v)
	}
	req.URL.RawQuery = q.Encode()

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("steam API returned status %d", resp.StatusCode)
	}

	return io.ReadAll(resp.Body)
}

type VanityResponse struct {
	Response struct {
		SteamID string `json:"steamid"`
		Success int    `json:"success"`
		Message string `json:"errormsg"`
	} `json:"response"`
}

func (c *Client) ResolveVanityURL(ctx context.Context, vanityURL string) (string, error) {
	cacheKey := fmt.Sprintf("%svanity:%s", cachePrefix, vanityURL)

	cached, err := c.cache.Get(ctx, cacheKey)
	if err == nil && cached != "" {
		return cached, nil
	}

	endpoint := "/ISteamUser/ResolveVanityURL/v1/"
	params := map[string]string{"vanityurl": vanityURL}

	body, err := c.fetchSteamAPI(endpoint, params)
	if err != nil {
		return "", err
	}

	var resp VanityResponse
	if err := json.Unmarshal(body, &resp); err != nil {
		return "", err
	}

	if resp.Response.Success != 1 {
		return "", fmt.Errorf("failed to resolve vanity URL: %s", resp.Response.Message)
	}

	c.cache.Set(ctx, cacheKey, resp.Response.SteamID, 24*time.Hour)
	return resp.Response.SteamID, nil
}

func (c *Client) ResolveSteamID(ctx context.Context, input string) (string, error) {
	if isNumeric(input) && len(input) == 17 {
		return input, nil
	}
	return c.ResolveVanityURL(ctx, input)
}

func isNumeric(s string) bool {
	for _, r := range s {
		if r < '0' || r > '9' {
			return false
		}
	}
	return len(s) > 0
}
