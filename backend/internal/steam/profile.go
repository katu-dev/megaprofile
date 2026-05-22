package steam

import (
	"context"
	"encoding/json"
	"fmt"
	"time"
)

type PlayerSummary struct {
	SteamID                  string `json:"steamid"`
	PersonaName              string `json:"personaname"`
	ProfileURL               string `json:"profileurl"`
	Avatar                   string `json:"avatar"`
	AvatarMedium             string `json:"avatarmedium"`
	AvatarFull               string `json:"avatarfull"`
	PersonaState             int    `json:"personastate"`
	CommunityVisibilityState int    `json:"communityvisibilitystate"`
	ProfileState             int    `json:"profilestate"`
	RealName                 string `json:"realname,omitempty"`
	PrimaryClanID            string `json:"primaryclanid,omitempty"`
	TimeCreated              int64  `json:"timecreated,omitempty"`
	GameID                   string `json:"gameid,omitempty"`
	GameName                 string `json:"gameextrainfo,omitempty"`
	LocCountryCode           string `json:"loccountrycode,omitempty"`
}

type PlayerLevel struct {
	PlayerLevel int `json:"player_level"`
}

type ProfileResponse struct {
	Response struct {
		Players []PlayerSummary `json:"players"`
	} `json:"response"`
}

type LevelResponse struct {
	Response PlayerLevel `json:"response"`
}

type PlayerBans struct {
	SteamID          string `json:"SteamId"`
	CommunityBanned  bool   `json:"CommunityBanned"`
	VACBanned        bool   `json:"VACBanned"`
	NumberOfVACBans  int    `json:"NumberOfVACBans"`
	DaysSinceLastBan int    `json:"DaysSinceLastBan"`
	NumberOfGameBans int    `json:"NumberOfGameBans"`
	EconomyBan       string `json:"EconomyBan"`
}

type BansResponse struct {
	Players []PlayerBans `json:"players"`
}

type PlayerStats struct {
	SteamID     string `json:"steamID"`
	GameName    string `json:"gameName"`
	Achievements []struct {
		Apiname           string `json:"apiname"`
		Achieved          int    `json:"achieved"`
		Unlocktime        int    `json:"unlocktime"`
		Name              string `json:"name"`
		Description       string `json:"description"`
	} `json:"achievements"`
}

type PlayerBadges struct {
	SteamID               string `json:"steamid"`
	Badges                []struct {
		Badgeid              int    `json:"badgeid"`
		Level                int    `json:"level"`
		Scarcity             int    `json:"scarcity"`
		Completion_time      int    `json:"completion_time"`
		Xp                   int    `json:"xp"`
		Communityitemid      string `json:"communityitemid"`
		Border_color         int    `json:"border_color"`
	} `json:"badges"`
	Player_xp             int    `json:"player_xp"`
	Player_level          int    `json:"player_level"`
	Player_next_level_xp  int    `json:"player_next_level_xp"`
	Player_current_level_xp int `json:"player_current_level_xp"`
}

type PlayerFriends struct {
	Steamid      string `json:"steamid"`
	Relationship string `json:"relationship"`
	Friend_since int    `json:"friend_since"`
}

type FriendsResponse struct {
	Friendslist struct {
		Friends []PlayerFriends `json:"friends"`
	} `json:"friendslist"`
}

type Profile struct {
	Summary        PlayerSummary   `json:"summary"`
	Level          int             `json:"level"`
	Bans           PlayerBans      `json:"bans"`
	Badges         PlayerBadges    `json:"badges"`
	Friends        []PlayerFriends `json:"friends"`
	TotalGames     int             `json:"total_games"`
	TotalPlaytime  float64         `json:"total_playtime_hours"`
	RecentGames    []RecentlyPlayedGame `json:"recent_games"`
}

func (c *Client) GetProfile(ctx context.Context, steamID string) (*Profile, error) {
	cacheKey := fmt.Sprintf("%sprofile:%s", cachePrefix, steamID)
	
	data, err := c.getCachedOrFetch(ctx, cacheKey, 5*time.Minute, func() (interface{}, error) {
		return c.fetchProfile(steamID)
	})
	if err != nil {
		return nil, err
	}

	var profile Profile
	if err := json.Unmarshal(data, &profile); err != nil {
		return nil, err
	}

	return &profile, nil
}

func (c *Client) fetchProfile(steamID string) (*Profile, error) {
	summary, err := c.fetchPlayerSummaries(steamID)
	if err != nil {
		return nil, err
	}

	level, err := c.fetchPlayerLevel(steamID)
	if err != nil {
		level = 0
	}

	bans, err := c.fetchPlayerBans(steamID)
	if err != nil {
		bans = PlayerBans{SteamID: steamID}
	}

	badges, err := c.fetchPlayerBadges(steamID)
	if err != nil {
		badges = PlayerBadges{SteamID: steamID}
	}

	friends, err := c.fetchPlayerFriends(steamID)
	if err != nil {
		friends = []PlayerFriends{}
	}

	// Get games info for total counts and recent games
	gamesInfo, err := c.fetchGamesInfo(steamID)
	if err != nil {
		gamesInfo = &GamesInfo{OwnedGames: []OwnedGame{}, TotalPlaytimeHours: 0, RecentlyPlayed: []RecentlyPlayedGame{}}
	}

	return &Profile{
		Summary:       summary,
		Level:         level,
		Bans:          bans,
		Badges:        badges,
		Friends:       friends,
		TotalGames:    len(gamesInfo.OwnedGames),
		TotalPlaytime: gamesInfo.TotalPlaytimeHours,
		RecentGames:   gamesInfo.RecentlyPlayed,
	}, nil
}

func (c *Client) fetchPlayerSummaries(steamID string) (PlayerSummary, error) {
	endpoint := "/ISteamUser/GetPlayerSummaries/v2/"
	params := map[string]string{"steamids": steamID}

	body, err := c.fetchSteamAPI(endpoint, params)
	if err != nil {
		return PlayerSummary{}, err
	}

	var resp ProfileResponse
	if err := json.Unmarshal(body, &resp); err != nil {
		return PlayerSummary{}, err
	}

	if len(resp.Response.Players) == 0 {
		return PlayerSummary{}, fmt.Errorf("player not found")
	}

	return resp.Response.Players[0], nil
}

func (c *Client) fetchPlayerLevel(steamID string) (int, error) {
	endpoint := "/IPlayerService/GetSteamLevel/v1/"
	params := map[string]string{"steamid": steamID}

	body, err := c.fetchSteamAPI(endpoint, params)
	if err != nil {
		return 0, err
	}

	var resp LevelResponse
	if err := json.Unmarshal(body, &resp); err != nil {
		return 0, err
	}

	return resp.Response.PlayerLevel, nil
}

func (c *Client) fetchPlayerBans(steamID string) (PlayerBans, error) {
	endpoint := "/ISteamUser/GetPlayerBans/v1/"
	params := map[string]string{"steamids": steamID}

	body, err := c.fetchSteamAPI(endpoint, params)
	if err != nil {
		return PlayerBans{}, err
	}

	var resp BansResponse
	if err := json.Unmarshal(body, &resp); err != nil {
		return PlayerBans{}, err
	}

	if len(resp.Players) == 0 {
		return PlayerBans{}, fmt.Errorf("player bans not found")
	}

	return resp.Players[0], nil
}

func (c *Client) fetchPlayerBadges(steamID string) (PlayerBadges, error) {
	endpoint := "/IPlayerService/GetBadges/v1/"
	params := map[string]string{"steamid": steamID}

	body, err := c.fetchSteamAPI(endpoint, params)
	if err != nil {
		return PlayerBadges{}, err
	}

	var resp struct {
		Response PlayerBadges `json:"response"`
	}
	if err := json.Unmarshal(body, &resp); err != nil {
		return PlayerBadges{}, err
	}

	return resp.Response, nil
}

func (c *Client) fetchPlayerFriends(steamID string) ([]PlayerFriends, error) {
	endpoint := "/ISteamUser/GetFriendList/v1/"
	params := map[string]string{"steamid": steamID, "relationship": "friend"}

	body, err := c.fetchSteamAPI(endpoint, params)
	if err != nil {
		return nil, err
	}

	var resp FriendsResponse
	if err := json.Unmarshal(body, &resp); err != nil {
		return nil, err
	}

	return resp.Friendslist.Friends, nil
}
