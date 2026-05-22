import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
})

export interface PlayerSummary {
  steamid: string
  personaname: string
  profileurl: string
  avatar: string
  avatarmedium: string
  avatarfull: string
  personastate: number
  communityvisibilitystate: number
  realname?: string
  gameextrainfo?: string
  loccountrycode?: string
}

export interface PlayerBans {
  SteamId: string
  CommunityBanned: boolean
  VACBanned: boolean
  NumberOfVACBans: number
  NumberOfGameBans: number
  DaysSinceLastBan: number
  EconomyBan: string
}

export interface PlayerBadges {
  steamid: string
  badges: Array<{
    badgeid: number
    level: number
    scarcity: number
    completion_time: number
    xp: number
    communityitemid: string
    border_color: number
  }>
  player_xp: number
  player_level: number
  player_next_level_xp: number
  player_current_level_xp: number
}

export interface PlayerFriends {
  steamid: string
  relationship: string
  friend_since: number
}

export interface Profile {
  summary: PlayerSummary
  level: number
  bans: PlayerBans
  badges: PlayerBadges
  friends: PlayerFriends[]
  total_games: number
  total_playtime_hours: number
  recent_games: RecentlyPlayedGame[]
}

export interface FullProfileData {
  profile: Profile
  games: GamesInfo
}

export interface OwnedGame {
  appid: number
  name?: string
  playtime_forever: number
  playtime_windows_forever: number
  playtime_mac_forever: number
  playtime_linux_forever: number
  rtime_last_played: number
}

export interface RecentlyPlayedGame {
  appid: number
  name: string
  playtime_2weeks: number
  playtime_forever: number
  img_icon_url: string
  img_logo_url: string
}

export interface GamesInfo {
  owned_games: OwnedGame[]
  total_playtime_hours: number
  recently_played: RecentlyPlayedGame[]
}

export interface AuthResponse {
  token: string
  user: any
  profile?: any
}

export interface AuthUrls {
  steam: string
  discord: string
}

export const steamApi = {
  getProfile: (steamId: string) =>
    api.get<Profile>(`/api/steam/profile/${steamId}`).then((r) => r.data),

  getGames: (steamId: string) =>
    api.get<GamesInfo>(`/api/steam/games/${steamId}`).then((r) => r.data),

  getRecentlyPlayed: (steamId: string) =>
    api.get<{ response: { games: RecentlyPlayedGame[] } }>(`/api/steam/recent/${steamId}`).then((r) => r.data),

  getFullProfile: (steamId: string) =>
    api.get<FullProfileData>(`/api/steam/full/${steamId}`).then((r) => r.data),

  // Authentication endpoints
  getSteamAuthUrl: () =>
    api.get<{ auth_url: string; message: string }>('/api/auth/steam').then((r) => r.data),

  steamCallback: (steamId: string) =>
    api.post<AuthResponse>('/api/auth/steam/callback', { steamid: steamId }).then((r) => r.data),

  getDiscordAuthUrl: () =>
    api.get<{ auth_url?: string; message: string; error?: string; instructions?: any }>('/api/auth/discord').then((r) => r.data),

  discordCallback: (code: string, state: string) =>
    api.post<AuthResponse>('/api/auth/discord/callback', { code, state }).then((r) => r.data),

  getCurrentUser: () =>
    api.get('/api/user/me').then((r) => r.data),

  logout: () =>
    api.post('/api/auth/logout').then((r) => r.data),
}

// Set auth token for API requests
export const setAuthToken = (token: string) => {
  api.defaults.headers.common['Authorization'] = `Bearer ${token}`
}

export const removeAuthToken = () => {
  delete api.defaults.headers.common['Authorization']
}
