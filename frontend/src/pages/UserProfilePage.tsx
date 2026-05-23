import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { steamApi } from '../api/steam'
import axios from 'axios'
import { FaSteam, FaDiscord } from 'react-icons/fa'
import {
  ArrowLeft, Globe, Users, Trophy,
  Monitor, Star, Gamepad2, Clock, Shield, Zap, Award, Hash
} from 'lucide-react'
import type React from 'react'
import ActivityHeatmap from '../components/ActivityHeatmap'
import MinecraftModule from '../components/modules/MinecraftModule'
import ChessModule from '../components/modules/ChessModule'
import OsuModule from '../components/modules/OsuModule'
import DiscordModule from '../components/modules/DiscordModule'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
})

interface PlatformConnection {
  id: number
  platform: string
  platform_user_id: string
  platform_username: string
  profile_data: string
  last_sync_at: string
}

interface PublicProfile {
  id: number
  username: string
  display_name: string
  bio: string
  avatar_url: string
  connections: PlatformConnection[]
}

function parseProfileData(raw: string): any {
  try { return typeof raw === 'string' ? JSON.parse(raw) : raw } catch { return null }
}

function formatHours(minutes: number): string {
  if (!minutes) return '0 hrs'
  const h = Math.floor(minutes / 60)
  return h >= 1000 ? `${(h / 1000).toFixed(1)}k hrs` : `${h} hrs`
}

function StatRow({ icon, label, value, valueClass = 'text-text-primary' }: {
  icon: React.ReactNode; label: string; value: React.ReactNode; valueClass?: string
}) {
  return (
    <div className="flex items-center gap-3 py-1.5 group">
      <span className="text-text-disabled flex-shrink-0 group-hover:text-text-muted transition-colors">{icon}</span>
      <span className="text-text-muted text-xs flex-shrink-0 uppercase tracking-wide">{label}</span>
      <span className={`text-sm font-semibold ml-auto tabular-nums ${valueClass}`}>{value}</span>
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-3 mt-5 first:mt-0">
      <span className="text-text-disabled text-xs uppercase tracking-widest font-bold">{children}</span>
      <div className="flex-1 h-px bg-border-subtle/30" />
    </div>
  )
}


const personaStates: Record<number, { name: string; color: string; dot: string }> = {
  0: { name: 'Offline',  color: 'text-gray-400',   dot: 'bg-gray-500' },
  1: { name: 'Online',   color: 'text-green-400',  dot: 'bg-green-400' },
  2: { name: 'Busy',     color: 'text-red-400',    dot: 'bg-red-400' },
  3: { name: 'Away',     color: 'text-yellow-400', dot: 'bg-yellow-400' },
  4: { name: 'Snooze',   color: 'text-yellow-400', dot: 'bg-yellow-600' },
  5: { name: 'Looking',  color: 'text-blue-400',   dot: 'bg-blue-400' },
  6: { name: 'Playing',  color: 'text-green-400',  dot: 'bg-green-500' },
}

const rankColors: Record<string, string> = {
  IRON: 'text-gray-400', BRONZE: 'text-orange-700', SILVER: 'text-gray-300',
  GOLD: 'text-yellow-400', PLATINUM: 'text-cyan-400', DIAMOND: 'text-blue-400',
  ASCENDANT: 'text-emerald-400', IMMORTAL: 'text-red-400', RADIANT: 'text-yellow-300',
}

export default function UserProfilePage() {
  const { username } = useParams<{ username: string }>()
  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [showAllBrawlers, setShowAllBrawlers] = useState(false)
  const [showAllGames, setShowAllGames] = useState(false)

  useEffect(() => {
    if (!username) return
    api.get(`/api/user/profile/${username}`)
      .then(r => setProfile(r.data))
      .catch(() => setNotFound(true))
  }, [username])

  const steamConn  = profile?.connections?.find(c => c.platform === 'steam')
  const discordConn = profile?.connections?.find(c => c.platform === 'discord')
  const bsConn     = profile?.connections?.find(c => c.platform === 'brawlstars')
  const valConn    = profile?.connections?.find(c => c.platform === 'valorant')
  const lolConn    = profile?.connections?.find(c => c.platform === 'lol')

  const bsData      = bsConn ? parseProfileData(bsConn.profile_data) : null
  const valData     = valConn ? parseProfileData(valConn.profile_data) : null
  const lolData     = lolConn ? parseProfileData(lolConn.profile_data) : null
  const discordData = discordConn ? parseProfileData(discordConn.profile_data) : null
  const steamId     = steamConn?.platform_user_id

  const { data: steamFull, isLoading: steamLoading } = useQuery({
    queryKey: ['steam-full-profile', steamId],
    queryFn: () => steamApi.getFullProfile(steamId!),
    enabled: !!steamId,
  })

  const { data: ddVersion } = useQuery({
    queryKey: ['ddragon-version'],
    queryFn: () => fetch('https://ddragon.leagueoflegends.com/api/versions.json')
      .then(r => r.json()).then((v: string[]) => v[0]),
    staleTime: 1000 * 60 * 60, // 1 hour
  })

  const { data: steamGames } = useQuery({
    queryKey: ['steam-games', steamId],
    queryFn: () => steamApi.getGames(steamId!),
    enabled: !!steamId,
  })

  if (notFound) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <div className="text-6xl font-black text-text-disabled select-none">404</div>
        <h2 className="text-xl font-semibold text-text-primary">Profile not found</h2>
        <p className="text-text-muted text-sm">No one goes by <span className="text-text-secondary font-mono">@{username}</span></p>
        <Link to="/" className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bg-elevated border border-border-subtle/30 text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-all text-sm">
          <ArrowLeft className="w-4 h-4" /> Go home
        </Link>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-steam-blue/20 border-t-steam-blue animate-spin" />
          <p className="text-text-muted text-sm">Loading profile…</p>
        </div>
      </div>
    )
  }

  const steam      = steamFull?.profile?.summary
  const steamLevel = steamFull?.profile?.level
  const avatarSrc  = steam?.avatarfull || profile.avatar_url

  const sortedGames   = [...(steamGames?.owned_games ?? [])].sort((a: any, b: any) => (b.playtime_forever || 0) - (a.playtime_forever || 0))
  const sortedBrawlers = [...(bsData?.brawlers ?? [])].sort((a: any, b: any) => b.trophies - a.trophies)
  const totalBrawlerTrophies = sortedBrawlers.reduce((s: number, b: any) => s + b.trophies, 0)
  const maxPowerBrawlers = sortedBrawlers.filter((b: any) => b.power >= 10).length

  // ── Activity aggregation ──────────────────────────────────────────
  const activityMap = new Map<string, { count: number; sources: { platform: string; detail: string }[] }>()

  function addActivity(dateStr: string | undefined | null, platform: string, detail: string) {
    if (!dateStr) return
    // Accept unix timestamps (number or numeric string)
    let iso: string
    const ts = Number(dateStr)
    if (!isNaN(ts) && ts > 1e8) {
      iso = new Date(ts * 1000).toISOString().slice(0, 10)
    } else if (typeof dateStr === 'string' && dateStr.length >= 10) {
      iso = dateStr.slice(0, 10)
    } else return
    const existing = activityMap.get(iso) ?? { count: 0, sources: [] }
    existing.count += 1
    existing.sources.push({ platform, detail })
    activityMap.set(iso, existing)
  }

  // Steam: owned games with rtime_last_played (unix seconds)
  for (const g of steamGames?.owned_games ?? []) {
    if (g.rtime_last_played) addActivity(String(g.rtime_last_played), 'steam', g.name ?? `App ${g.appid}`)
  }
  // Steam: recent games from full profile (no timestamp, skip)
  for (const g of steamFull?.games?.recently_played ?? []) {
    addActivity(null, 'steam', g.name) // RecentlyPlayedGame has no date; skipped
  }

  // GitHub: commits per day from contribution data
  const ghConn = profile.connections?.find(c => c.platform === 'github')
  const ghData = ghConn ? parseProfileData(ghConn.profile_data) : null
  for (const day of ghData?.contributions?.days ?? []) {
    if (day.count > 0) {
      for (let i = 0; i < Math.min(day.count, 10); i++)
        addActivity(day.date, 'github', `${day.count} contribution${day.count > 1 ? 's' : ''}`)
    }
  }
  // GitHub fallback: recent commits from events
  for (const ev of ghData?.events ?? []) {
    addActivity(ev.created_at, 'github', ev.type ?? 'event')
  }

  // osu!: top scores and recent plays
  const osuConn = profile.connections?.find(c => c.platform === 'osu')
  const osuData = osuConn ? parseProfileData(osuConn.profile_data) : null
  for (const sc of osuData?.top_scores ?? []) {
    addActivity(sc.created_at, 'osu', sc.beatmap?.beatmapset?.title ?? 'play')
  }
  for (const sc of osuData?.recent_scores ?? []) {
    addActivity(sc.created_at, 'osu', sc.beatmap?.beatmapset?.title ?? 'play')
  }

  // Spotify: recently played tracks
  const spConn = profile.connections?.find(c => c.platform === 'spotify')
  const spData = spConn ? parseProfileData(spConn.profile_data) : null
  for (const t of spData?.recently_played ?? []) {
    addActivity(t.played_at ?? t.track?.played_at, 'spotify', t.track?.name ?? 'track')
  }
  // Spotify top tracks fallback
  for (const t of spData?.top_tracks ?? []) {
    if (t.added_at) addActivity(t.added_at, 'spotify', t.name ?? 'track')
  }

  // Letterboxd: recently watched films
  const lbConn = profile.connections?.find(c => c.platform === 'letterboxd')
  const lbData = lbConn ? parseProfileData(lbConn.profile_data) : null
  for (const f of lbData?.recent_films ?? []) {
    addActivity(f.watched_date, 'letterboxd', f.title ?? 'film')
  }

  // Chess.com: recent games
  const chessConn = profile.connections?.find(c => c.platform === 'chess')
  const chessData = chessConn ? parseProfileData(chessConn.profile_data) : null
  for (const g of chessData?.recent_games ?? []) {
    addActivity(g.end_time ? String(g.end_time) : g.date, 'chess', g.time_class ?? 'game')
  }

  // Valorant: match history
  for (const m of valData?.match_history ?? []) {
    addActivity(m.game_start ? String(m.game_start) : m.date, 'valorant', `${m.map ?? ''} match`)
  }

  // LoL: match history
  for (const m of lolData?.match_history ?? []) {
    addActivity(m.game_creation ? String(Math.floor(m.game_creation / 1000)) : m.date, 'lol', m.champion ?? 'match')
  }

  // Brawl Stars: battle log
  for (const b of bsData?.battleLog ?? bsData?.battle_log ?? []) {
    addActivity(b.battleTime ?? b.date, 'brawlstars', b.battle?.mode ?? 'battle')
  }

  const heatmapActivities = Array.from(activityMap.entries()).map(([date, v]) => ({
    date,
    count: v.count,
    sources: v.sources,
  }))

  return (
    <div className="min-h-screen max-w-7xl mx-auto">

      {/* ── Back ── */}
      <Link to="/" className="inline-flex items-center gap-1.5 text-text-muted hover:text-text-primary mb-8 transition-colors text-xs font-medium tracking-wide uppercase">
        <ArrowLeft className="w-3.5 h-3.5" />
        Back
      </Link>

      {/* ── Hero ── */}
      <div className="relative rounded-3xl overflow-hidden mb-8 profile-hero">
        {/* Subtle noise texture overlay */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'200\' height=\'200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'1\'/%3E%3C/svg%3E")' }} />

        <div className="relative p-8 sm:p-10">
          <div className="flex flex-col sm:flex-row items-start gap-7">

            {/* Avatar */}
            <div className="relative flex-shrink-0">
              {avatarSrc ? (
                <img src={avatarSrc} alt={profile.username}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover shadow-2xl"
                  style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}
                />
              ) : (
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-br from-steam-blue to-purple-600 flex items-center justify-center text-white text-4xl font-bold">
                  {profile.username[0].toUpperCase()}
                </div>
              )}
              {steam && (
                <div className="absolute -bottom-2 -right-2 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold profile-badge">
                  <span className={`w-1.5 h-1.5 rounded-full ${personaStates[steam.personastate ?? 0]?.dot ?? 'bg-gray-500'} animate-pulse`} />
                  <span className={personaStates[steam.personastate ?? 0]?.color ?? 'text-gray-400'}>
                    {personaStates[steam.personastate ?? 0]?.name ?? 'Offline'}
                  </span>
                </div>
              )}
            </div>

            {/* Name / bio / badges */}
            <div className="flex-1 min-w-0 pt-1">
              <div className="flex flex-wrap items-baseline gap-3 mb-1">
                <h1 className="text-2xl sm:text-3xl font-bold text-text-primary tracking-tight leading-none">
                  {profile.display_name || profile.username}
                </h1>
                <span className="text-text-muted text-base font-mono">@{profile.username}</span>
              </div>

              {profile.bio && (
                <p className="text-text-secondary text-sm mt-2 max-w-xl leading-relaxed">{profile.bio}</p>
              )}

              {/* Quick stat pills */}
              <div className="flex flex-wrap gap-2 mt-4">
                {steam?.loccountrycode && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-text-muted stat-pill">
                    <Globe className="w-3 h-3" />{steam.loccountrycode}
                  </span>
                )}
                {steamFull?.games?.owned_games && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-text-muted stat-pill">
                    <Gamepad2 className="w-3 h-3" />{steamFull.games.owned_games.length} games
                  </span>
                )}
                {bsData?.trophies > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-yellow-500 stat-pill">
                    <Trophy className="w-3 h-3" />{bsData.trophies?.toLocaleString()} trophies
                  </span>
                )}
              </div>

              {/* Platform connection badges */}
              <div className="flex flex-wrap items-center gap-2 mt-4">
                {steamConn && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-steam-blue/10 border border-steam-blue/20">
                    <FaSteam className="text-steam-blue w-3.5 h-3.5" />
                    <span className="text-text-primary">{steam?.personaname || steamConn.platform_username}</span>
                    {steamLevel !== undefined && (
                      <span className="text-steam-blue font-bold ml-0.5">Lv{steamLevel}</span>
                    )}
                  </div>
                )}
                {discordConn && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-accent/10 border border-accent/20">
                    <FaDiscord style={{ color: '#5865F2' }} className="w-3.5 h-3.5" />
                    <span className="text-text-primary">{discordData?.global_name || discordData?.username || discordConn.platform_username}</span>
                  </div>
                )}
                {bsConn && bsData && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-yellow-500/10 border border-yellow-500/20">
                    <span className="text-yellow-400 font-black">BS</span>
                    <span className="text-text-primary">{bsData.name}</span>
                    <span className="text-yellow-400 font-bold">🏆{bsData.trophies?.toLocaleString()}</span>
                  </div>
                )}
                {valConn && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-red-500/10 border border-red-500/20">
                    <span className="text-red-400 font-black">VAL</span>
                    <span className="text-text-primary">{valConn.platform_username}</span>
                    {valData?.ranked?.tier && (
                      <span className={`font-bold capitalize ${rankColors[valData.ranked.tier] || 'text-text-primary'}`}>
                        {valData.ranked.tier}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Activity Heatmap ── */}
      <div className="mb-8">
        <ActivityHeatmap activities={heatmapActivities} weeks={26} />
      </div>

      {/* ── Main grid ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* ── LEFT COLUMN: platform cards ── */}
        <div className="space-y-6">

          {/* Steam Card */}
          {steamConn && (
            <div className="rounded-2xl p-5 profile-card">
              <h2 className="text-xs font-bold uppercase tracking-widest text-steam-blue/80 mb-4 flex items-center gap-2">
                <FaSteam className="w-3.5 h-3.5" /> Steam
              </h2>
              {steamLoading ? (
                <div className="animate-pulse space-y-2">{Array.from({length:4}).map((_,i) => <div key={i} className="h-4 bg-steam-gray rounded" />)}</div>
              ) : steam ? (
                <>
                  <SectionLabel>Profile</SectionLabel>
                  <StatRow icon={<Monitor className="w-4 h-4"/>} label="Status"
                    value={personaStates[steam.personastate ?? 0]?.name ?? 'Offline'}
                    valueClass={personaStates[steam.personastate ?? 0]?.color ?? 'text-gray-400'} />
                  {steamLevel !== undefined && (
                    <StatRow icon={<Star className="w-4 h-4"/>} label="Level" value={steamLevel} valueClass="text-yellow-400 font-bold" />
                  )}
                  {steam.loccountrycode && (
                    <StatRow icon={<Globe className="w-4 h-4"/>} label="Country" value={steam.loccountrycode} />
                  )}
                  {steamFull?.profile?.friends !== undefined && (
                    <StatRow icon={<Users className="w-4 h-4"/>} label="Friends" value={steamFull.profile.friends?.length ?? 0} />
                  )}

                  {steamFull?.games?.owned_games && (
                    <>
                      <SectionLabel>Library</SectionLabel>
                      <StatRow icon={<Gamepad2 className="w-4 h-4"/>} label="Games owned" value={steamFull.games.owned_games.length} />
                      <StatRow icon={<Clock className="w-4 h-4"/>} label="Total playtime"
                        value={formatHours(sortedGames.reduce((s: number, g: any) => s + (g.playtime_forever || 0), 0))}
                      />
                      {sortedGames[0] && (
                        <StatRow icon={<Trophy className="w-4 h-4"/>} label="Most played"
                          value={`${sortedGames[0].name} (${formatHours(sortedGames[0].playtime_forever || 0)})`}
                          valueClass="text-steam-blue text-xs"
                        />
                      )}
                    </>
                  )}

                  {steam.gameextrainfo && (
                    <>
                      <SectionLabel>Now Playing</SectionLabel>
                      <div className="flex items-center gap-2 py-1.5 text-sm">
                        <Zap className="w-4 h-4 text-green-400 flex-shrink-0" />
                        <span className="text-green-400 font-medium">{steam.gameextrainfo}</span>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <p className="text-text-muted text-sm">Steam data unavailable</p>
              )}
            </div>
          )}

          {/* Brawl Stars Card */}
          {bsConn && bsData && (
            <div className="rounded-2xl p-5 profile-card">
              <h2 className="text-xs font-bold uppercase tracking-widest text-yellow-400/80 mb-4 flex items-center gap-2">
                <span className="w-4 h-4 bg-yellow-500/20 rounded text-yellow-400 text-xs font-black flex items-center justify-center">B</span>
                Brawl Stars
              </h2>

              <SectionLabel>Player</SectionLabel>
              <StatRow icon={<Hash className="w-4 h-4"/>} label="Tag" value={bsConn.platform_user_id} valueClass="text-yellow-400 font-mono text-xs" />
              <StatRow icon={<Trophy className="w-4 h-4"/>} label="Trophies" value={bsData.trophies?.toLocaleString()} valueClass="text-yellow-400 font-bold" />
              <StatRow icon={<Star className="w-4 h-4"/>} label="Best ever" value={bsData.highestTrophies?.toLocaleString()} valueClass="text-orange-400" />
              <StatRow icon={<Award className="w-4 h-4"/>} label="Exp Level" value={bsData.expLevel} />
              {bsData.club?.name && (
                <StatRow icon={<Users className="w-4 h-4"/>} label="Club" value={bsData.club.name} valueClass="text-yellow-300" />
              )}

              <SectionLabel>Victories</SectionLabel>
              <StatRow icon={<Shield className="w-4 h-4"/>} label="3v3 Wins" value={(bsData['3vs3Victories'] || 0).toLocaleString()} />
              {bsData.soloVictories > 0 && <StatRow icon={<Shield className="w-4 h-4"/>} label="Solo Wins" value={bsData.soloVictories.toLocaleString()} />}
              {bsData.duoVictories > 0 && <StatRow icon={<Shield className="w-4 h-4"/>} label="Duo Wins" value={bsData.duoVictories.toLocaleString()} />}

              <SectionLabel>Brawlers — {sortedBrawlers.length} unlocked · {maxPowerBrawlers} maxed · {totalBrawlerTrophies.toLocaleString()} total trophies</SectionLabel>
              <div className="grid grid-cols-2 gap-1.5">
                {(showAllBrawlers ? sortedBrawlers : sortedBrawlers.slice(0, 10)).map((b: any) => (
                  <div key={b.id} className="flex items-center justify-between px-2 py-1.5 rounded-xl card-item">
                    <div className="min-w-0">
                      <p className="text-text-primary text-xs font-medium truncate">{b.name}</p>
                      <p className="text-text-muted text-xs">Pw {b.power} · Rk {b.rank}</p>
                    </div>
                    <span className="text-yellow-400 text-xs font-bold ml-2 flex-shrink-0">🏆{b.trophies}</span>
                  </div>
                ))}
              </div>
              {sortedBrawlers.length > 10 && (
                <button onClick={() => setShowAllBrawlers(v => !v)} className="mt-2 text-xs text-yellow-500 hover:text-yellow-300 transition-colors w-full text-center">
                  {showAllBrawlers ? 'Show less' : `Show all ${sortedBrawlers.length} brawlers`}
                </button>
              )}
            </div>
          )}

          {/* Valorant Card */}
          {valConn && valData && (
            <div className="rounded-2xl p-5 profile-card">
              <h2 className="text-xs font-bold uppercase tracking-widest text-red-400/80 mb-4 flex items-center gap-2">
                <span className="w-4 h-4 bg-red-500/20 rounded text-red-400 text-xs font-black flex items-center justify-center">V</span>
                Valorant
              </h2>

              <SectionLabel>Account</SectionLabel>
              <StatRow icon={<Hash className="w-4 h-4"/>} label="Riot ID" value={valConn.platform_username} valueClass="text-red-300 font-mono text-xs" />
              <StatRow icon={<Globe className="w-4 h-4"/>} label="Region" value={(valData.region || '—').toUpperCase()} />

              {valData.ranked ? (
                <>
                  <SectionLabel>Rank</SectionLabel>
                  <div className="flex items-center gap-3 py-2">
                    <div className={`text-2xl font-black capitalize ${rankColors[valData.ranked.tier] || 'text-text-primary'}`}>
                      {valData.ranked.tier}
                    </div>
                    <div>
                      <p className={`font-bold capitalize ${rankColors[valData.ranked.tier] || 'text-text-primary'}`}>{valData.ranked.rank}</p>
                      {valData.ranked.rankedRating > 0 && <p className="text-text-muted text-xs">{valData.ranked.rankedRating} RR</p>}
                    </div>
                  </div>
                  {valData.ranked.numberOfWins > 0 && <StatRow icon={<Trophy className="w-4 h-4"/>} label="Season wins" value={valData.ranked.numberOfWins} />}
                  {valData.ranked.leaderboardRank > 0 && <StatRow icon={<Award className="w-4 h-4"/>} label="Leaderboard" value={`#${valData.ranked.leaderboardRank}`} valueClass="text-yellow-400 font-bold" />}
                </>
              ) : (
                <p className="text-text-disabled text-xs mt-2 italic">Ranked requires production API key</p>
              )}

              <SectionLabel>Top Agents (last 20 matches)</SectionLabel>
              {valData.top_agents?.length > 0 ? (
                <div className="space-y-2">
                  {valData.top_agents.map((a: any, i: number) => {
                    const wr = a.picks > 0 ? Math.round((a.wins / a.picks) * 100) : 0
                    const kda = a.deaths > 0 ? ((a.kills + a.assists) / a.deaths).toFixed(1) : '—'
                    return (
                      <div key={a.agentId || i} className="flex items-center gap-3 p-2 rounded-xl card-item">
                        <span className="text-lg font-black text-red-400 w-5 text-center">{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-text-primary font-medium text-sm truncate">{a.agentName}</p>
                          <p className="text-text-muted text-xs">{a.picks} games · {wr}% WR · {kda} KDA</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-text-disabled text-xs italic">This player has not played recently</p>
              )}
            </div>
          )}

          {/* League of Legends Card */}
          {lolConn && lolData && (
            <div className="rounded-2xl p-5 profile-card">
              <h2 className="text-xs font-bold uppercase tracking-widest text-blue-400/80 mb-4 flex items-center gap-2">
                <span className="w-4 h-4 bg-blue-500/20 rounded text-blue-400 text-xs font-black flex items-center justify-center">L</span>
                League of Legends
              </h2>

              <SectionLabel>Account</SectionLabel>
              <StatRow icon={<Hash className="w-4 h-4"/>} label="Riot ID" value={lolConn.platform_username} valueClass="text-blue-300 font-mono text-xs" />
              <StatRow icon={<Globe className="w-4 h-4"/>} label="Region" value={(lolData.region || '—').toUpperCase()} />
              {lolData.summoner?.summonerLevel > 0 && (
                <StatRow icon={<Star className="w-4 h-4"/>} label="Level" value={lolData.summoner.summonerLevel} valueClass="text-blue-400 font-bold" />
              )}

              {lolData.ranked_solo && (
                <>
                  <SectionLabel>Solo/Duo Rank</SectionLabel>
                  <div className="flex items-center gap-3 py-2">
                    <div className={`text-2xl font-black ${rankColors[lolData.ranked_solo.tier] || 'text-text-primary'}`}>
                      {lolData.ranked_solo.tier?.charAt(0)}
                    </div>
                    <div>
                      <p className={`font-bold ${rankColors[lolData.ranked_solo.tier] || 'text-text-primary'}`}>
                        {lolData.ranked_solo.tier} {lolData.ranked_solo.rank}
                      </p>
                      <p className="text-text-muted text-xs">{lolData.ranked_solo.leaguePoints} LP</p>
                    </div>
                    <div className="ml-auto text-right">
                      <p className="text-text-primary text-sm font-medium">{lolData.ranked_solo.wins}W {lolData.ranked_solo.losses}L</p>
                      <p className="text-text-muted text-xs">
                        {lolData.ranked_solo.wins + lolData.ranked_solo.losses > 0
                          ? Math.round((lolData.ranked_solo.wins / (lolData.ranked_solo.wins + lolData.ranked_solo.losses)) * 100)
                          : 0}% WR
                      </p>
                    </div>
                  </div>
                  {lolData.ranked_solo.hotStreak && <p className="text-orange-400 text-xs">🔥 Hot Streak</p>}
                </>
              )}

              {lolData.ranked_flex && (
                <>
                  <SectionLabel>Flex Rank</SectionLabel>
                  <div className="flex items-center gap-3 py-1.5">
                    <p className={`font-bold text-sm ${rankColors[lolData.ranked_flex.tier] || 'text-text-primary'}`}>
                      {lolData.ranked_flex.tier} {lolData.ranked_flex.rank}
                    </p>
                    <span className="text-text-muted text-xs">{lolData.ranked_flex.leaguePoints} LP</span>
                    <span className="ml-auto text-text-muted text-xs">
                      {lolData.ranked_flex.wins}W {lolData.ranked_flex.losses}L
                    </span>
                  </div>
                </>
              )}

              {lolData.top_masteries?.length > 0 && (
                <>
                  <SectionLabel>Top Champions</SectionLabel>
                  <div className="space-y-2">
                    {lolData.top_masteries.slice(0, 3).map((m: any, i: number) => (
                      <div key={m.championId} className="flex items-center gap-3 p-2 rounded-xl card-item">
                        {(m.championKey || m.championName) && (
                          <img
                            src={`https://ddragon.leagueoflegends.com/cdn/${ddVersion || '15.10.1'}/img/champion/${m.championKey || m.championName}.png`}
                            alt={m.championName || String(m.championId)}
                            className="w-9 h-9 rounded-full border border-blue-500/30"
                            onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-text-primary font-medium text-sm">{m.championName || `Champion ${m.championId}`}</p>
                          <p className="text-text-muted text-xs">
                            {m.championPoints?.toLocaleString()} pts · M{m.championLevel}
                          </p>
                        </div>
                        <span className="text-yellow-400 text-xs font-bold">#{i + 1}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Discord Card */}
          {discordConn && (
            <DiscordModule profileData={discordConn.profile_data} />
          )}
          {/* Chess.com Card */}
          {profile?.connections?.find(c => c.platform === 'chess') && (() => {
            const conn = profile.connections.find(c => c.platform === 'chess')!
            return <ChessModule username={conn.platform_username} profileData={conn.profile_data} />
          })()}

          {/* GitHub Card */}
          {profile?.connections?.find(c => c.platform === 'github') && (() => {
            const conn = profile.connections.find(c => c.platform === 'github')!
            const d = parseProfileData(conn.profile_data)
            if (!d) return null
            return (
              <div className="rounded-2xl p-5 profile-card">
                <h2 className="text-xs font-bold uppercase tracking-widest text-purple-400/80 mb-4 flex items-center gap-2">
                  <span className="text-purple-400 font-black text-sm">GH</span> GitHub
                </h2>
                <div className="flex items-center gap-3 mb-3">
                  {d.user?.avatar_url && <img src={d.user.avatar_url} alt={conn.platform_username} className="w-12 h-12 rounded-full border border-purple-500/30" />}
                  <div>
                    <p className="text-text-primary font-bold">{d.user?.name || conn.platform_username}</p>
                    <p className="text-text-muted text-sm">@{conn.platform_username}</p>
                    {d.user?.bio && <p className="text-text-disabled text-xs mt-0.5 line-clamp-2">{d.user.bio}</p>}
                  </div>
                </div>
                <SectionLabel>Stats</SectionLabel>
                <StatRow icon={<Star className="w-4 h-4"/>} label="Total stars" value={d.total_stars ?? 0} valueClass="text-yellow-400 font-bold" />
                <StatRow icon={<Gamepad2 className="w-4 h-4"/>} label="Public repos" value={d.user?.public_repos ?? 0} />
                <StatRow icon={<Users className="w-4 h-4"/>} label="Followers" value={d.user?.followers ?? 0} />
                <StatRow icon={<Globe className="w-4 h-4"/>} label="Following" value={d.user?.following ?? 0} />
                {d.languages?.length > 0 && (
                  <>
                    <SectionLabel>Top Languages</SectionLabel>
                    <div className="flex flex-wrap gap-1.5">
                      {d.languages.map((l: any) => (
                        <span key={l.language} className="px-2 py-0.5 bg-purple-500/10 border border-purple-500/20 rounded text-purple-300 text-xs font-mono">{l.language}</span>
                      ))}
                    </div>
                  </>
                )}
                {d.top_repos?.length > 0 && (
                  <>
                    <SectionLabel>Top Repos</SectionLabel>
                    <div className="space-y-1.5">
                      {d.top_repos.slice(0, 4).map((r: any) => (
                        <div key={r.name} className="flex items-center justify-between px-2 py-1.5 rounded-xl card-item">
                          <span className="text-sm text-text-primary truncate max-w-[160px]">{r.name}</span>
                          <div className="flex items-center gap-2 text-xs text-text-muted flex-shrink-0">
                            {r.language && <span className="text-purple-300">{r.language}</span>}
                            <span>⭐ {r.stargazers_count}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )
          })()}

          {/* osu! Card */}
          {profile?.connections?.find(c => c.platform === 'osu') && (() => {
            const conn = profile.connections.find(c => c.platform === 'osu')!
            return <OsuModule username={conn.platform_username} profileData={conn.profile_data} />
          })()}

          {/* Spotify Card */}
          {profile?.connections?.find(c => c.platform === 'spotify') && (() => {
            const conn = profile.connections.find(c => c.platform === 'spotify')!
            const d = parseProfileData(conn.profile_data)
            if (!d) return null
            return (
              <div className="rounded-2xl p-5 profile-card">
                <h2 className="text-xs font-bold uppercase tracking-widest text-green-500/80 mb-4 flex items-center gap-2">
                  <span className="text-green-500">♫</span> Spotify
                </h2>
                <div className="flex items-center gap-3 mb-3">
                  {d.user?.images?.[0]?.url && <img src={d.user.images[0].url} alt={conn.platform_username} className="w-12 h-12 rounded-full border border-green-500/30" />}
                  <div>
                    <p className="text-text-primary font-bold">{conn.platform_username}</p>
                    {d.user?.product && <p className={`text-xs font-bold ${d.user.product === 'premium' ? 'text-green-400' : 'text-text-muted'}`}>{d.user.product === 'premium' ? 'Premium' : 'Free'}</p>}
                    {d.user?.country && <p className="text-text-muted text-sm">{d.user.country}</p>}
                  </div>
                </div>
                {d.now_playing?.is_playing && d.now_playing.item && (
                  <>
                    <SectionLabel>Now Playing</SectionLabel>
                    <div className="flex items-center gap-3 p-2 bg-green-500/10 rounded-lg border border-green-500/20 mb-2">
                      {d.now_playing.item.album?.images?.[0]?.url && (
                        <img src={d.now_playing.item.album.images[0].url} alt="" className="w-10 h-10 rounded" />
                      )}
                      <div className="min-w-0">
                        <p className="text-text-primary text-sm font-medium truncate">{d.now_playing.item.name}</p>
                        <p className="text-text-muted text-xs truncate">{d.now_playing.item.artists?.map((a: any) => a.name).join(', ')}</p>
                      </div>
                      <span className="flex-shrink-0 w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                    </div>
                  </>
                )}
                {d.top_tracks?.length > 0 && (
                  <>
                    <SectionLabel>Top Tracks</SectionLabel>
                    <div className="space-y-1.5">
                      {d.top_tracks.slice(0, 5).map((t: any, i: number) => (
                        <div key={t.id} className="flex items-center gap-2 px-2 py-1.5 rounded-xl card-item">
                          <span className="text-text-disabled text-xs w-4">{i+1}</span>
                          {t.album?.images?.[0]?.url && <img src={t.album.images[0].url} alt="" className="w-7 h-7 rounded flex-shrink-0" />}
                          <div className="flex-1 min-w-0">
                            <p className="text-text-primary text-xs truncate">{t.name}</p>
                            <p className="text-text-muted text-xs truncate">{t.artists?.map((a: any) => a.name).join(', ')}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                {d.top_artists?.length > 0 && (
                  <>
                    <SectionLabel>Top Artists</SectionLabel>
                    <div className="flex flex-wrap gap-2">
                      {d.top_artists.slice(0, 5).map((a: any) => (
                        <div key={a.id} className="flex items-center gap-1.5 px-2 py-1 rounded-full card-item">
                          {a.images?.[0]?.url && <img src={a.images[0].url} alt="" className="w-5 h-5 rounded-full flex-shrink-0" />}
                          <span className="text-text-primary text-xs">{a.name}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )
          })()}

          {/* Minecraft Card */}
          {profile?.connections?.find(c => c.platform === 'minecraft') && (() => {
            const conn = profile.connections.find(c => c.platform === 'minecraft')!
            return <MinecraftModule username={conn.platform_username} profileData={conn.profile_data} />
          })()}

          {/* Letterboxd Card */}
          {profile?.connections?.find(c => c.platform === 'letterboxd') && (() => {
            const conn = profile.connections.find(c => c.platform === 'letterboxd')!
            const d = parseProfileData(conn.profile_data)
            if (!d) return null
            return (
              <div className="rounded-2xl p-5 profile-card">
                <h2 className="text-xs font-bold uppercase tracking-widest text-orange-400/80 mb-4 flex items-center gap-2">
                  <span className="text-orange-400 font-black text-sm">LB</span> Letterboxd
                </h2>
                <p className="text-text-muted text-sm mb-3">
                  <a href={d.profile_url} target="_blank" rel="noreferrer" className="hover:text-orange-400 transition-colors">@{conn.platform_username}</a>
                </p>
                {d.recent_films?.length > 0 ? (
                  <>
                    <SectionLabel>Recently Watched</SectionLabel>
                    <div className="space-y-2">
                      {d.recent_films.map((f: any, i: number) => {
                        const fullStars = Math.floor(f.rating)
                        const halfStar = f.rating % 1 >= 0.5
                        return (
                          <a key={i} href={f.link || '#'} target="_blank" rel="noreferrer"
                            className="flex items-center gap-3 p-2 rounded-xl card-item hover:border-orange-500/30 transition-colors">
                            {f.poster_url ? (
                              <img src={f.poster_url} alt={f.title}
                                className="w-8 h-12 rounded object-cover flex-shrink-0 border border-orange-500/10" />
                            ) : (
                              <div className="w-8 h-12 rounded bg-orange-500/10 flex-shrink-0 flex items-center justify-center text-orange-400 text-lg">🎬</div>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-text-primary text-sm font-medium truncate">{f.title}</span>
                                {f.year > 0 && <span className="text-text-muted text-xs flex-shrink-0">({f.year})</span>}
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                {f.rating > 0 && (
                                  <span className="text-orange-400 text-xs">
                                    {'★'.repeat(fullStars)}{halfStar ? '½' : ''}
                                  </span>
                                )}
                                {f.liked && <span className="text-red-400 text-xs" title="Liked">♥</span>}
                                {f.rewatch && <span className="text-blue-400 text-xs" title="Rewatch">↺</span>}
                                {f.watched_date && <span className="text-text-disabled text-xs">{f.watched_date}</span>}
                              </div>
                            </div>
                          </a>
                        )
                      })}
                    </div>
                  </>
                ) : (
                  <p className="text-text-disabled text-xs italic">No recent films found</p>
                )}
              </div>
            )
          })()}

        </div>

        {/* ── RIGHT COLUMN: games / big tables ── */}
        <div className="xl:col-span-2 space-y-6">

          {/* Steam Games */}
          {steamId && (
            <div className="rounded-2xl p-5 profile-card">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xs font-bold uppercase tracking-widest text-steam-blue/80 flex items-center gap-2">
                  <Gamepad2 className="w-3.5 h-3.5" />
                  Steam Library
                  {steamGames?.owned_games && (
                    <span className="text-text-disabled font-normal normal-case tracking-normal text-xs ml-1">{steamGames.owned_games.length} games</span>
                  )}
                </h2>
                {steamGames?.owned_games && (
                  <span className="text-text-disabled text-xs tabular-nums">
                    {formatHours(sortedGames.reduce((s: number, g: any) => s + (g.playtime_forever || 0), 0))} total
                  </span>
                )}
              </div>
              {sortedGames.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(showAllGames ? sortedGames : sortedGames.slice(0, 12)).map((game: any) => {
                      const icon = game.imgIconUrl || game.img_icon_url
                      const playtime = game.playtime_forever || 0
                      const recentPlaytime = game.playtime_2weeks || 0
                      return (
                        <div key={game.appid} className="flex items-center gap-3 p-3 rounded-xl card-item transition-all duration-150 group cursor-default hover:border-steam-blue/25">
                          {icon ? (
                            <img
                              src={`https://media.steampowered.com/steamcommunity/public/images/apps/${game.appid}/${icon}.jpg`}
                              alt={game.name}
                              className="w-10 h-10 rounded-lg flex-shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 bg-bg-elevated">
                              <Gamepad2 className="w-5 h-5 text-text-disabled" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-text-secondary text-sm font-medium truncate group-hover:text-text-primary transition-colors">{game.name}</p>
                            <div className="flex items-center gap-3 mt-0.5">
                              <div className="flex items-center gap-1 text-text-disabled text-xs">
                                <Clock className="w-3 h-3" />
                                {formatHours(playtime)}
                              </div>
                              {recentPlaytime > 0 && (
                                <span className="text-green-400/70 text-xs">+{formatHours(recentPlaytime)}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  {sortedGames.length > 12 && (
                    <button onClick={() => setShowAllGames(v => !v)}
                      className="mt-4 w-full py-2 rounded-xl text-xs text-text-muted hover:text-text-primary transition-colors border border-border-subtle/30">
                      {showAllGames ? 'Show less' : `Show all ${sortedGames.length} games`}
                    </button>
                  )}
                </>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Array.from({length: 6}).map((_, i) => <div key={i} className="h-16 rounded-xl animate-pulse bg-bg-elevated" />)}
                </div>
              )}
            </div>
          )}

          {/* Brawl Stars Brawler Detail Table (only if > 0) */}
          {bsConn && bsData && sortedBrawlers.length > 0 && (
            <div className="rounded-2xl p-5 profile-card">
              <h2 className="text-xs font-bold uppercase tracking-widest text-yellow-400/80 mb-5 flex items-center gap-2">
                <span className="w-4 h-4 bg-yellow-500/20 rounded text-yellow-400 text-xs font-black flex items-center justify-center">B</span>
                Top Brawlers by Trophies
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-text-disabled text-xs uppercase tracking-widest border-b border-border-subtle/20">
                      <th className="text-left pb-3 font-bold">Brawler</th>
                      <th className="text-center pb-3 font-bold">Power</th>
                      <th className="text-center pb-3 font-bold">Rank</th>
                      <th className="text-right pb-3 font-bold">Trophies</th>
                      <th className="text-right pb-3 font-bold">Best</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle/10">
                    {sortedBrawlers.slice(0, 20).map((b: any) => (
                      <tr key={b.id} className="group hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 text-text-secondary font-medium group-hover:text-text-primary transition-colors">{b.name}</td>
                        <td className="py-2.5 text-center">
                          <span className={`text-xs font-bold px-1.5 py-0.5 rounded-md ${b.power >= 10 ? 'bg-yellow-500/20 text-yellow-400' : b.power >= 7 ? 'bg-blue-500/20 text-blue-400' : 'bg-bg-elevated text-text-disabled'}`}>
                            P{b.power}
                          </span>
                        </td>
                        <td className="py-2.5 text-center text-text-muted tabular-nums">{b.rank}</td>
                        <td className="py-2.5 text-right text-yellow-400 font-bold tabular-nums">{b.trophies.toLocaleString()}</td>
                        <td className="py-2.5 text-right text-orange-400/60 text-xs tabular-nums">{b.highestTrophies?.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
