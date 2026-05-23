import React from 'react'
import { Users, Trophy, Award, Clock, Star, Zap } from 'lucide-react'

interface ChessData {
  profile?: {
    avatar?: string
    followers?: number
    league?: string
    title?: string
  }
  stats?: {
    chess_rapid?: {
      last?: { rating?: number }
      best?: { rating?: number }
      record?: { win?: number; loss?: number; draw?: number }
    }
    chess_blitz?: {
      last?: { rating?: number }
      best?: { rating?: number }
      record?: { win?: number; loss?: number; draw?: number }
    }
    chess_bullet?: {
      last?: { rating?: number }
      best?: { rating?: number }
      record?: { win?: number; loss?: number; draw?: number }
    }
    tactics?: {
      highest?: { rating?: number }
    }
    puzzle?: {
      best?: { score?: number }
    }
  }
}

interface ChessModuleProps {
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

export default function ChessModule({ username, profileData }: ChessModuleProps) {
  const data = parseProfileData(profileData) as ChessData | null
  if (!data) return null

  const rapid = data.stats?.chess_rapid
  const blitz = data.stats?.chess_blitz
  const bullet = data.stats?.chess_bullet

  return (
    <div className="rounded-2xl p-5 profile-card">
      <h2 className="text-xs font-bold uppercase tracking-widest text-amber-600/80 mb-4 flex items-center gap-2">
        <span className="text-amber-600">♟</span> Chess.com
      </h2>

      {data.profile?.avatar && (
        <img src={data.profile.avatar} alt={username} className="w-12 h-12 rounded-full mb-3 border border-amber-700/30" />
      )}

      <SectionLabel>Profile</SectionLabel>
      <StatRow icon={<Users className="w-4 h-4"/>} label="Followers" value={data.profile?.followers ?? 0} />
      {data.profile?.league && <StatRow icon={<Trophy className="w-4 h-4"/>} label="League" value={data.profile.league} valueClass="text-amber-400 font-bold" />}
      {data.profile?.title && <StatRow icon={<Award className="w-4 h-4"/>} label="Title" value={data.profile.title} valueClass="text-yellow-400 font-bold" />}

      {rapid && (
        <>
          <SectionLabel>Rapid</SectionLabel>
          <StatRow icon={<Clock className="w-4 h-4"/>} label="Rating" value={rapid.last?.rating} valueClass="text-amber-400 font-bold" />
          <StatRow icon={<Trophy className="w-4 h-4"/>} label="Best" value={rapid.best?.rating} />
          <StatRow icon={<Star className="w-4 h-4"/>} label="W/L/D" value={`${rapid.record?.win ?? 0} / ${rapid.record?.loss ?? 0} / ${rapid.record?.draw ?? 0}`} />
        </>
      )}

      {blitz && (
        <>
          <SectionLabel>Blitz</SectionLabel>
          <StatRow icon={<Clock className="w-4 h-4"/>} label="Rating" value={blitz.last?.rating} valueClass="text-amber-400 font-bold" />
          <StatRow icon={<Star className="w-4 h-4"/>} label="W/L/D" value={`${blitz.record?.win ?? 0} / ${blitz.record?.loss ?? 0} / ${blitz.record?.draw ?? 0}`} />
        </>
      )}

      {bullet && (
        <>
          <SectionLabel>Bullet</SectionLabel>
          <StatRow icon={<Clock className="w-4 h-4"/>} label="Rating" value={bullet.last?.rating} valueClass="text-amber-400 font-bold" />
          <StatRow icon={<Star className="w-4 h-4"/>} label="W/L/D" value={`${bullet.record?.win ?? 0} / ${bullet.record?.loss ?? 0} / ${bullet.record?.draw ?? 0}`} />
        </>
      )}

      {data.stats?.tactics?.highest?.rating && data.stats.tactics.highest.rating > 0 && (
        <StatRow icon={<Zap className="w-4 h-4"/>} label="Tactics best" value={data.stats.tactics.highest.rating} valueClass="text-purple-400 font-bold" />
      )}

      {data.stats?.puzzle?.best?.score && data.stats.puzzle.best.score > 0 && (
        <StatRow icon={<Award className="w-4 h-4"/>} label="Puzzle Rush" value={data.stats.puzzle.best.score} />
      )}
    </div>
  )
}
