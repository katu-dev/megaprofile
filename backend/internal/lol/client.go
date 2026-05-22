package lol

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
	apiKey     string
	httpClient *http.Client
}

func NewClient(apiKey string) *Client {
	return &Client{
		apiKey: strings.TrimSpace(apiKey),
		httpClient: &http.Client{
			Timeout: 10 * time.Second,
		},
	}
}

// Platform routes for LoL (regional clusters)
var platformRoutes = map[string]string{
	"euw":  "euw1",
	"eune": "eun1",
	"na":   "na1",
	"kr":   "kr",
	"br":   "br1",
	"lan":  "la1",
	"las":  "la2",
	"oce":  "oc1",
	"tr":   "tr1",
	"ru":   "ru",
	"jp":   "jp1",
	"sg":   "sg2",
	"ph":   "ph2",
	"tw":   "tw2",
	"vn":   "vn2",
	"th":   "th2",
}

// Regional routing for account API
var regionalRoutes = map[string]string{
	"euw": "europe", "eune": "europe", "tr": "europe", "ru": "europe",
	"na": "americas", "br": "americas", "lan": "americas", "las": "americas",
	"kr": "asia", "jp": "asia",
	"oce": "sea", "sg": "sea", "ph": "sea", "tw": "sea", "vn": "sea", "th": "sea",
}

type Account struct {
	PUUID    string `json:"puuid"`
	GameName string `json:"gameName"`
	TagLine  string `json:"tagLine"`
}

type Summoner struct {
	ID            string `json:"id"`
	AccountID     string `json:"accountId"`
	PUUID         string `json:"puuid"`
	Name          string `json:"name"`
	ProfileIconID int    `json:"profileIconId"`
	SummonerLevel int    `json:"summonerLevel"`
}

type RankedEntry struct {
	LeagueID     string `json:"leagueId"`
	QueueType    string `json:"queueType"`
	Tier         string `json:"tier"`
	Rank         string `json:"rank"`
	LeaguePoints int    `json:"leaguePoints"`
	Wins         int    `json:"wins"`
	Losses       int    `json:"losses"`
	Veteran      bool   `json:"veteran"`
	Inactive     bool   `json:"inactive"`
	FreshBlood   bool   `json:"freshBlood"`
	HotStreak    bool   `json:"hotStreak"`
}

type ChampionMastery struct {
	ChampionID                int    `json:"championId"`
	ChampionLevel             int    `json:"championLevel"`
	ChampionPoints            int    `json:"championPoints"`
	LastPlayTime              int64  `json:"lastPlayTime"`
	ChampionPointsSinceLastLevel int `json:"championPointsSinceLastLevel"`
	ChampionPointsUntilNextLevel int `json:"championPointsUntilNextLevel"`
	ChestGranted              bool   `json:"chestGranted"`
	TokensEarned              int    `json:"tokensEarned"`
	SummonerID                string `json:"summonerId"`
	// Enriched after fetching
	ChampionName string `json:"championName,omitempty"`
	ChampionKey  string `json:"championKey,omitempty"` // Data Dragon image filename (e.g. "Zed", "AurelionSol")
}

type PlayerProfile struct {
	Account       *Account          `json:"account"`
	Summoner      *Summoner         `json:"summoner"`
	RankedSolo    *RankedEntry      `json:"ranked_solo,omitempty"`
	RankedFlex    *RankedEntry      `json:"ranked_flex,omitempty"`
	TopMasteries  []ChampionMastery `json:"top_masteries"`
	Region        string            `json:"region"`
}

func (c *Client) get(ctx context.Context, url string) (*http.Response, error) {
	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("X-Riot-Token", c.apiKey)
	req.Header.Set("Accept", "application/json")
	return c.httpClient.Do(req)
}

func (c *Client) GetAccount(ctx context.Context, gameName, tagLine, region string) (*Account, error) {
	routing := regionalRoutes[strings.ToLower(region)]
	if routing == "" {
		routing = "europe"
	}
	apiURL := fmt.Sprintf(
		"https://%s.api.riotgames.com/riot/account/v1/accounts/by-riot-id/%s/%s",
		routing, url.PathEscape(gameName), url.PathEscape(tagLine),
	)
	resp, err := c.get(ctx, apiURL)
	if err != nil {
		return nil, fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode == 404 {
		return nil, fmt.Errorf("account not found")
	}
	if resp.StatusCode == 403 || resp.StatusCode == 401 {
		return nil, fmt.Errorf("invalid API key")
	}
	if resp.StatusCode != 200 {
		var e map[string]interface{}
		json.NewDecoder(resp.Body).Decode(&e)
		return nil, fmt.Errorf("API error %d: %v", resp.StatusCode, e)
	}
	var account Account
	json.NewDecoder(resp.Body).Decode(&account)
	return &account, nil
}

func (c *Client) GetSummonerByPUUID(ctx context.Context, puuid, region string) (*Summoner, error) {
	platform := platformRoutes[strings.ToLower(region)]
	if platform == "" {
		platform = "euw1"
	}
	apiURL := fmt.Sprintf("https://%s.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/%s", platform, puuid)
	resp, err := c.get(ctx, apiURL)
	if err != nil || resp.StatusCode != 200 {
		return nil, nil
	}
	defer resp.Body.Close()
	var s Summoner
	json.NewDecoder(resp.Body).Decode(&s)
	return &s, nil
}

func (c *Client) GetRanked(ctx context.Context, summonerID, region string) ([]RankedEntry, error) {
	platform := platformRoutes[strings.ToLower(region)]
	if platform == "" {
		platform = "euw1"
	}
	apiURL := fmt.Sprintf("https://%s.api.riotgames.com/lol/league/v4/entries/by-summoner/%s", platform, summonerID)
	resp, err := c.get(ctx, apiURL)
	if err != nil || resp.StatusCode != 200 {
		return nil, nil
	}
	defer resp.Body.Close()
	var entries []RankedEntry
	json.NewDecoder(resp.Body).Decode(&entries)
	return entries, nil
}

func (c *Client) GetTopMasteries(ctx context.Context, puuid, region string, count int) ([]ChampionMastery, error) {
	platform := platformRoutes[strings.ToLower(region)]
	if platform == "" {
		platform = "euw1"
	}
	apiURL := fmt.Sprintf("https://%s.api.riotgames.com/lol/champion-mastery/v4/champion-masteries/by-puuid/%s/top?count=%d", platform, puuid, count)
	resp, err := c.get(ctx, apiURL)
	if err != nil || resp.StatusCode != 200 {
		return nil, nil
	}
	defer resp.Body.Close()
	var masteries []ChampionMastery
	json.NewDecoder(resp.Body).Decode(&masteries)
	return masteries, nil
}

// GetChampionMap fetches champion ID→name mapping from Data Dragon
func (c *Client) GetChampionMap(ctx context.Context) (map[int]string, error) {
	// Get latest version first
	versionResp, err := c.httpClient.Get("https://ddragon.leagueoflegends.com/api/versions.json")
	if err != nil {
		return nil, err
	}
	defer versionResp.Body.Close()
	var versions []string
	if err := json.NewDecoder(versionResp.Body).Decode(&versions); err != nil || len(versions) == 0 {
		return nil, fmt.Errorf("failed to get versions")
	}
	latestVersion := versions[0]

	champURL := fmt.Sprintf("https://ddragon.leagueoflegends.com/cdn/%s/data/en_US/champion.json", latestVersion)
	champResp, err := c.httpClient.Get(champURL)
	if err != nil {
		return nil, err
	}
	defer champResp.Body.Close()

	var result struct {
		Data map[string]struct {
			Key  string `json:"key"`
			Name string `json:"name"`
			ID   string `json:"id"`
		} `json:"data"`
	}
	if err := json.NewDecoder(champResp.Body).Decode(&result); err != nil {
		return nil, err
	}

	// map[numericID] -> {Name, ID(key for image)}
	// We return name only; add a second map for the image key
	champMap := make(map[int]string, len(result.Data))
	for _, champ := range result.Data {
		var id int
		fmt.Sscanf(champ.Key, "%d", &id)
		champMap[id] = champ.Name + "|" + champ.ID // "Zed|Zed" or "Aurelion Sol|AurelionSol"
	}
	return champMap, nil
}

func (c *Client) GetPlayer(ctx context.Context, gameName, tagLine, region string) (*PlayerProfile, error) {
	account, err := c.GetAccount(ctx, gameName, tagLine, region)
	if err != nil {
		return nil, err
	}

	summoner, _ := c.GetSummonerByPUUID(ctx, account.PUUID, region)

	var rankedSolo, rankedFlex *RankedEntry
	if summoner != nil {
		entries, _ := c.GetRanked(ctx, summoner.ID, region)
		for i := range entries {
			e := &entries[i]
			if e.QueueType == "RANKED_SOLO_5x5" {
				rankedSolo = e
			} else if e.QueueType == "RANKED_FLEX_SR" {
				rankedFlex = e
			}
		}
	}

	masteries, _ := c.GetTopMasteries(ctx, account.PUUID, region, 5)

	// Enrich masteries with champion names from Data Dragon
	if len(masteries) > 0 {
		champMap, err := c.GetChampionMap(ctx)
		if err == nil {
			for i := range masteries {
				if val, ok := champMap[masteries[i].ChampionID]; ok {
					parts := strings.SplitN(val, "|", 2)
					masteries[i].ChampionName = parts[0]
					if len(parts) == 2 {
						masteries[i].ChampionKey = parts[1]
					}
				}
			}
		}
	}

	return &PlayerProfile{
		Account:      account,
		Summoner:     summoner,
		RankedSolo:   rankedSolo,
		RankedFlex:   rankedFlex,
		TopMasteries: masteries,
		Region:       region,
	}, nil
}
