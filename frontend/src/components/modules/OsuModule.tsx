import React from 'react'
import { Trophy, Globe, Zap, Star, Gamepad2, Clock, Hash, Award } from 'lucide-react'

interface OsuStatistics {
  global_rank?: number
  country_rank?: number
  pp?: number
  hit_accuracy?: number
  play_count?: number
  play_time?: number
  level?: {
    current: number
    progress: number
  }
  grade_counts?: {
    ss: number
    ssh: number
  }
}

interface OsuUser {
  avatar_url?: string
  title?: string
  country?: {
    name: string
  }
  statistics?: OsuStatistics
}

interface OsuBeatmap {
  version?: string
  beatmapset?: {
    title?: string
    artist?: string
  }
}

interface OsuScore {
  beatmap?: OsuBeatmap
  pp?: number
  rank?: string
}

interface OsuData {
  mode?: string
  user?: OsuUser
  top_scores?: OsuScore[]
}

interface OsuModuleProps {
  username: string
  profileData: string
}

function parseProfileData(raw: string): any {
  try { return typeof raw === 'string' ? JSON.parse(raw) : raw } catch { return null }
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

function formatBeatmapName(score: OsuScore): string {
  const title = score.beatmap?.beatmapset?.title
  const artist = score.beatmap?.beatmapset?.artist
  const version = score.beatmap?.version

  if (title && artist) {
    return `${artist} - ${title} [${version || ''}]`.trim()
  }
  if (title) return title
  if (artist) return artist
  return 'Unknown beatmap'
}

export default function OsuModule({ username, profileData }: OsuModuleProps) {
  const data = parseProfileData(profileData) as OsuData | null
  if (!data) return null

  const s = data.user?.statistics

  return (
    <div className="rounded-2xl p-5 profile-card">
      <h2 className="text-xs font-bold uppercase tracking-widest text-pink-400/80 mb-4 flex items-center gap-2">
        <span className="text-pink-400 font-black">osu!</span>
        <span className="text-text-disabled text-sm font-normal capitalize">{data.mode}</span>
      </h2>

      <div className="flex items-center gap-3 mb-3">
        {data.user?.avatar_url && (
          <img src={data.user.avatar_url} alt={username} className="w-12 h-12 rounded-full border border-pink-500/30" />
        )}
        <div>
          <p className="text-text-primary font-bold">{username}</p>
          {data.user?.title && <p className="text-pink-400 text-xs font-bold">{data.user.title}</p>}
          {data.user?.country?.name && <p className="text-text-muted text-sm">{data.user.country.name}</p>}
        </div>
      </div>

      {s && (
        <>
          <SectionLabel>Stats</SectionLabel>
          <StatRow icon={<Trophy className="w-4 h-4"/>} label="Global rank" value={s.global_rank ? `#${s.global_rank.toLocaleString()}` : 'Unranked'} valueClass="text-pink-400 font-bold" />
          <StatRow icon={<Globe className="w-4 h-4"/>} label="Country rank" value={s.country_rank ? `#${s.country_rank.toLocaleString()}` : '—'} />
          <StatRow icon={<Zap className="w-4 h-4"/>} label="PP" value={s.pp ? `${Math.round(s.pp).toLocaleString()}pp` : '—'} valueClass="text-yellow-400 font-bold" />
          <StatRow icon={<Star className="w-4 h-4"/>} label="Accuracy" value={s.hit_accuracy ? `${s.hit_accuracy.toFixed(2)}%` : '—'} />
          <StatRow icon={<Gamepad2 className="w-4 h-4"/>} label="Play count" value={s.play_count?.toLocaleString() ?? 0} />
          <StatRow icon={<Clock className="w-4 h-4"/>} label="Play time" value={s.play_time ? `${Math.floor(s.play_time / 3600)}h` : '—'} />
          <StatRow icon={<Hash className="w-4 h-4"/>} label="Level" value={`${s.level?.current} (${s.level?.progress}%)`} />
          {s.grade_counts && (s.grade_counts.ss + s.grade_counts.ssh) > 0 && (
            <StatRow icon={<Award className="w-4 h-4"/>} label="SS grades" value={s.grade_counts.ss + s.grade_counts.ssh} valueClass="text-yellow-300 font-bold" />
          )}
        </>
      )}

      {data.top_scores && data.top_scores.length > 0 && (
        <>
          <SectionLabel>Top Plays</SectionLabel>
          <div className="space-y-1.5">
            {data.top_scores.slice(0, 3).map((sc, i) => (
              <div key={i} className="flex items-center gap-2 px-2 py-1.5 rounded-xl card-item">
                <span className="text-pink-400 font-bold text-xs w-4">#{i+1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-text-primary text-xs truncate">{formatBeatmapName(sc)}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-yellow-400 text-xs font-bold">{sc.pp ? `${Math.round(sc.pp)}pp` : ''}</p>
                  <p className="text-text-muted text-xs">{sc.rank}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
