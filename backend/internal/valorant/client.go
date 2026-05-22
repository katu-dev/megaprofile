package valorant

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

// Account holds Riot account info from the Account API
type Account struct {
	PUUID    string `json:"puuid"`
	GameName string `json:"gameName"`
	TagLine  string `json:"tagLine"`
}

// RankedInfo holds the ranked stats for a player
type RankedInfo struct {
	PUUID           string `json:"puuid"`
	GameName        string `json:"gameName"`
	TagLine         string `json:"tagLine"`
	Tier            string `json:"tier"`
	Rank            string `json:"rank"`
	RankedRating    int    `json:"rankedRating"`
	NumberOfWins    int    `json:"numberOfWins"`
	LeaderboardRank int    `json:"leaderboardRank"`
}

// AgentStat tracks pick count per agent from recent matches
type AgentStat struct {
	AgentID   string `json:"agentId"`
	AgentName string `json:"agentName"`
	Picks     int    `json:"picks"`
	Wins      int    `json:"wins"`
	Kills     int    `json:"kills"`
	Deaths    int    `json:"deaths"`
	Assists   int    `json:"assists"`
}

// PlayerProfile combines account + ranked data
type PlayerProfile struct {
	Account   *Account     `json:"account"`
	Ranked    *RankedInfo  `json:"ranked,omitempty"`
	TopAgents []AgentStat  `json:"top_agents,omitempty"`
	Region    string       `json:"region"`
}

var regionRoutes = map[string]string{
	"eu":   "europe",
	"na":   "americas",
	"ap":   "asia",
	"kr":   "asia",
	"br":   "americas",
	"latam": "americas",
}

// GetAccount fetches Riot account by gameName + tagLine
func (c *Client) GetAccount(ctx context.Context, gameName, tagLine string) (*Account, error) {
	encodedName := url.PathEscape(gameName)
	encodedTag := url.PathEscape(tagLine)

	// Account API is on the global routing value
	apiURL := fmt.Sprintf(
		"https://europe.api.riotgames.com/riot/account/v1/accounts/by-riot-id/%s/%s",
		encodedName, encodedTag,
	)

	req, err := http.NewRequestWithContext(ctx, "GET", apiURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}
	req.Header.Set("X-Riot-Token", c.apiKey)
	req.Header.Set("Accept", "application/json")

	resp, err := c.httpClient.Do(req)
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
		var errBody map[string]interface{}
		json.NewDecoder(resp.Body).Decode(&errBody)
		return nil, fmt.Errorf("API error %d: %v", resp.StatusCode, errBody)
	}

	var account Account
	if err := json.NewDecoder(resp.Body).Decode(&account); err != nil {
		return nil, fmt.Errorf("failed to decode response: %w", err)
	}
	return &account, nil
}

// GetRanked fetches Valorant ranked info by PUUID and region
func (c *Client) GetRanked(ctx context.Context, puuid, region string) (*RankedInfo, error) {
	routing, ok := regionRoutes[strings.ToLower(region)]
	if !ok {
		routing = "europe"
	}

	apiURL := fmt.Sprintf(
		"https://%s.api.riotgames.com/val/ranked/v1/by-puuid/%s",
		routing, puuid,
	)

	req, err := http.NewRequestWithContext(ctx, "GET", apiURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}
	req.Header.Set("X-Riot-Token", c.apiKey)
	req.Header.Set("Accept", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		return nil, nil // Ranked info is optional, don't fail
	}

	var ranked RankedInfo
	if err := json.NewDecoder(resp.Body).Decode(&ranked); err != nil {
		return nil, nil
	}
	return &ranked, nil
}

// GetMatchIDs fetches recent match IDs for a PUUID (requires production key but fails gracefully)
func (c *Client) GetMatchIDs(ctx context.Context, puuid, region string, count int) ([]string, error) {
	routing, ok := regionRoutes[strings.ToLower(region)]
	if !ok {
		routing = "europe"
	}
	apiURL := fmt.Sprintf("https://%s.api.riotgames.com/val/match/v1/matchlists/by-puuid/%s", routing, puuid)

	req, err := http.NewRequestWithContext(ctx, "GET", apiURL, nil)
	if err != nil {
		return nil, nil
	}
	req.Header.Set("X-Riot-Token", c.apiKey)
	req.Header.Set("Accept", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil || resp.StatusCode != 200 {
		return nil, nil
	}
	defer resp.Body.Close()

	var result struct {
		PUUID   string `json:"puuid"`
		History []struct {
			MatchID string `json:"matchId"`
		} `json:"history"`
	}
	json.NewDecoder(resp.Body).Decode(&result)

	ids := make([]string, 0, count)
	for i, h := range result.History {
		if i >= count {
			break
		}
		ids = append(ids, h.MatchID)
	}
	return ids, nil
}

// GetMatch fetches a single match and extracts player stats
func (c *Client) GetMatch(ctx context.Context, matchID, region string) (map[string]interface{}, error) {
	routing, ok := regionRoutes[strings.ToLower(region)]
	if !ok {
		routing = "europe"
	}
	apiURL := fmt.Sprintf("https://%s.api.riotgames.com/val/match/v1/matches/%s", routing, matchID)

	req, err := http.NewRequestWithContext(ctx, "GET", apiURL, nil)
	if err != nil {
		return nil, nil
	}
	req.Header.Set("X-Riot-Token", c.apiKey)
	req.Header.Set("Accept", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil || resp.StatusCode != 200 {
		return nil, nil
	}
	defer resp.Body.Close()

	var result map[string]interface{}
	json.NewDecoder(resp.Body).Decode(&result)
	return result, nil
}

// GetTopAgents computes top agents from recent matches
func (c *Client) GetTopAgents(ctx context.Context, puuid, region string) []AgentStat {
	matchIDs, _ := c.GetMatchIDs(ctx, puuid, region, 20)
	if len(matchIDs) == 0 {
		return nil
	}

	agentMap := map[string]*AgentStat{}

	for _, id := range matchIDs {
		match, _ := c.GetMatch(ctx, id, region)
		if match == nil {
			continue
		}
		players, _ := match["players"].([]interface{})
		teams, _ := match["teams"].([]interface{})

		// Build winning team map
		winningTeams := map[string]bool{}
		for _, t := range teams {
			tm, _ := t.(map[string]interface{})
			teamID, _ := tm["teamId"].(string)
			won, _ := tm["won"].(bool)
			if won {
				winningTeams[teamID] = true
			}
		}

		for _, p := range players {
			pm, _ := p.(map[string]interface{})
			if pm["puuid"] != puuid {
				continue
			}
			characterID, _ := pm["characterId"].(string)
			teamID, _ := pm["teamId"].(string)

			stats, _ := pm["stats"].(map[string]interface{})
			kills := int(toFloat(stats["kills"]))
			deaths := int(toFloat(stats["deaths"]))
			assists := int(toFloat(stats["assists"]))

			// Try to get agent name from assets
			agentName := characterID
			if assets, ok := pm["assets"].(map[string]interface{}); ok {
				if aName, ok := assets["agent"].(map[string]interface{}); ok {
					if name, ok := aName["name"].(string); ok && name != "" {
						agentName = name
					}
				}
			}

			if _, ok := agentMap[characterID]; !ok {
				agentMap[characterID] = &AgentStat{AgentID: characterID, AgentName: agentName}
			}
			agentMap[characterID].Picks++
			agentMap[characterID].Kills += kills
			agentMap[characterID].Deaths += deaths
			agentMap[characterID].Assists += assists
			if winningTeams[teamID] {
				agentMap[characterID].Wins++
			}
		}
	}

	// Sort by picks
	stats := make([]AgentStat, 0, len(agentMap))
	for _, s := range agentMap {
		stats = append(stats, *s)
	}
	for i := 0; i < len(stats)-1; i++ {
		for j := i + 1; j < len(stats); j++ {
			if stats[j].Picks > stats[i].Picks {
				stats[i], stats[j] = stats[j], stats[i]
			}
		}
	}
	if len(stats) > 3 {
		stats = stats[:3]
	}
	return stats
}

func toFloat(v interface{}) float64 {
	if v == nil {
		return 0
	}
	f, _ := v.(float64)
	return f
}

// GetPlayer fetches full player profile
func (c *Client) GetPlayer(ctx context.Context, gameName, tagLine, region string) (*PlayerProfile, error) {
	account, err := c.GetAccount(ctx, gameName, tagLine)
	if err != nil {
		return nil, err
	}

	ranked, _ := c.GetRanked(ctx, account.PUUID, region)
	topAgents := c.GetTopAgents(ctx, account.PUUID, region)

	return &PlayerProfile{
		Account:   account,
		Ranked:    ranked,
		TopAgents: topAgents,
		Region:    region,
	}, nil
}
