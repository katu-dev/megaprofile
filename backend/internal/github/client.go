package github

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"
)

type Client struct {
	token      string
	httpClient *http.Client
}

func NewClient(token string) *Client {
	return &Client{
		token:      strings.TrimSpace(token),
		httpClient: &http.Client{Timeout: 10 * time.Second},
	}
}

type User struct {
	Login             string `json:"login"`
	Name              string `json:"name"`
	AvatarURL         string `json:"avatar_url"`
	Bio               string `json:"bio"`
	Company           string `json:"company"`
	Location          string `json:"location"`
	Blog              string `json:"blog"`
	PublicRepos       int    `json:"public_repos"`
	PublicGists       int    `json:"public_gists"`
	Followers         int    `json:"followers"`
	Following         int    `json:"following"`
	CreatedAt         string `json:"created_at"`
	Hireable          bool   `json:"hireable"`
}

type Repo struct {
	Name            string `json:"name"`
	FullName        string `json:"full_name"`
	Description     string `json:"description"`
	Language        string `json:"language"`
	StargazersCount int    `json:"stargazers_count"`
	ForksCount      int    `json:"forks_count"`
	HTMLURL         string `json:"html_url"`
	Fork            bool   `json:"fork"`
	UpdatedAt       string `json:"updated_at"`
}

type LanguageStat struct {
	Language string `json:"language"`
	Bytes    int    `json:"bytes"`
}

type PlayerProfile struct {
	User      *User          `json:"user"`
	TopRepos  []Repo         `json:"top_repos"`
	Languages []LanguageStat `json:"languages"`
	TotalStars int           `json:"total_stars"`
}

func (c *Client) get(ctx context.Context, url string, out interface{}) error {
	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Accept", "application/vnd.github+json")
	req.Header.Set("X-GitHub-Api-Version", "2022-11-28")
	if c.token != "" {
		req.Header.Set("Authorization", "Bearer "+c.token)
	}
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
	var user User
	if err := c.get(ctx, fmt.Sprintf("https://api.github.com/users/%s", username), &user); err != nil {
		return nil, err
	}

	var repos []Repo
	c.get(ctx, fmt.Sprintf("https://api.github.com/users/%s/repos?sort=stars&per_page=100", username), &repos)

	// Filter out forks, collect top 6 by stars
	var ownRepos []Repo
	totalStars := 0
	for _, r := range repos {
		totalStars += r.StargazersCount
		if !r.Fork {
			ownRepos = append(ownRepos, r)
		}
	}
	if len(ownRepos) > 6 {
		ownRepos = ownRepos[:6]
	}

	// Aggregate languages across all repos
	langBytes := map[string]int{}
	for _, r := range repos {
		if r.Language != "" {
			langBytes[r.Language] += 1
		}
	}
	var languages []LanguageStat
	for lang, bytes := range langBytes {
		languages = append(languages, LanguageStat{Language: lang, Bytes: bytes})
	}
	// Sort by bytes descending
	for i := 0; i < len(languages)-1; i++ {
		for j := i + 1; j < len(languages); j++ {
			if languages[j].Bytes > languages[i].Bytes {
				languages[i], languages[j] = languages[j], languages[i]
			}
		}
	}
	if len(languages) > 6 {
		languages = languages[:6]
	}

	return &PlayerProfile{
		User:       &user,
		TopRepos:   ownRepos,
		Languages:  languages,
		TotalStars: totalStars,
	}, nil
}
