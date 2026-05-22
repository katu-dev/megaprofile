package letterboxd

import (
	"context"
	"encoding/xml"
	"fmt"
	"net/http"
	"regexp"
	"strconv"
	"strings"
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

// Item with explicit namespace paths for letterboxd: elements
type Item struct {
	Title       string `xml:"title"`
	Link        string `xml:"link"`
	PubDate     string `xml:"pubDate"`
	Description string `xml:"description"`
	FilmTitle   string `xml:"https://letterboxd.com filmTitle"`
	FilmYear    int    `xml:"https://letterboxd.com filmYear"`
	MemberRating string `xml:"https://letterboxd.com memberRating"`
	MemberLike  string `xml:"https://letterboxd.com memberLike"`
	Rewatch     string `xml:"https://letterboxd.com rewatch"`
	WatchedDate string `xml:"https://letterboxd.com watchedDate"`
}

type RSS struct {
	Channel struct {
		Title string `xml:"title"`
		Items []Item `xml:"item"`
	} `xml:"channel"`
}

type RecentFilm struct {
	Title       string  `json:"title"`
	Year        int     `json:"year"`
	Rating      float32 `json:"rating"`
	Liked       bool    `json:"liked"`
	Rewatch     bool    `json:"rewatch"`
	WatchedDate string  `json:"watched_date"`
	PosterURL   string  `json:"poster_url,omitempty"`
	Link        string  `json:"link"`
}

type PlayerProfile struct {
	Username    string       `json:"username"`
	RecentFilms []RecentFilm `json:"recent_films"`
	ProfileURL  string       `json:"profile_url"`
}

var posterRe = regexp.MustCompile(`<img src="([^"]+)"`)

func extractPoster(description string) string {
	m := posterRe.FindStringSubmatch(description)
	if len(m) >= 2 {
		return m[1]
	}
	return ""
}

func (c *Client) GetPlayer(ctx context.Context, username string) (*PlayerProfile, error) {
	rssURL := fmt.Sprintf("https://letterboxd.com/%s/rss/", strings.ToLower(username))

	req, err := http.NewRequestWithContext(ctx, "GET", rssURL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "MegaProfile/1.0")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode == 404 {
		return nil, fmt.Errorf("user not found")
	}
	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("API error %d", resp.StatusCode)
	}

	var rss RSS
	if err := xml.NewDecoder(resp.Body).Decode(&rss); err != nil {
		return nil, fmt.Errorf("failed to parse RSS: %w", err)
	}

	var films []RecentFilm
	for _, item := range rss.Channel.Items {
		title := item.FilmTitle
		if title == "" {
			// Fallback: strip " - ★★★" suffix from RSS title
			title = item.Title
			if idx := strings.LastIndex(title, " - "); idx != -1 {
				title = title[:idx]
			}
		}

		var rating float32
		if item.MemberRating != "" {
			if v, err := strconv.ParseFloat(item.MemberRating, 32); err == nil {
				rating = float32(v)
			}
		}

		films = append(films, RecentFilm{
			Title:       title,
			Year:        item.FilmYear,
			Rating:      rating,
			Liked:       strings.EqualFold(item.MemberLike, "yes"),
			Rewatch:     strings.EqualFold(item.Rewatch, "yes"),
			WatchedDate: item.WatchedDate,
			PosterURL:   extractPoster(item.Description),
			Link:        item.Link,
		})
		if len(films) >= 12 {
			break
		}
	}

	return &PlayerProfile{
		Username:    username,
		RecentFilms: films,
		ProfileURL:  fmt.Sprintf("https://letterboxd.com/%s/", username),
	}, nil
}
