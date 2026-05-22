import { useQuery } from '@tanstack/react-query'
import { steamApi } from '../api/steam'
import { Monitor, Shield, ShieldAlert } from 'lucide-react'

interface SteamProfileCardProps {
  steamId: string
}

const personaStates: Record<number, string> = {
  0: 'Offline',
  1: 'Online',
  2: 'Busy',
  3: 'Away',
  4: 'Snooze',
  5: 'Looking to Trade',
  6: 'Looking to Play',
}

export default function SteamProfileCard({ steamId }: SteamProfileCardProps) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['steam-profile', steamId],
    queryFn: () => steamApi.getProfile(steamId),
  })

  if (isLoading) {
    return (
      <div className="steam-card animate-pulse">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 bg-steam-gray rounded-lg" />
          <div className="space-y-2 flex-1">
            <div className="h-6 w-48 bg-steam-gray rounded" />
            <div className="h-4 w-32 bg-steam-gray rounded" />
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="steam-card">
        <div className="text-red-400">Failed to load Steam profile</div>
      </div>
    )
  }

  if (!data) return null

  const { summary, level, bans } = data
  const statusColor = summary.personastate === 1 ? 'text-green-400' : 'text-gray-400'

  return (
    <div className="steam-card">
      <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
        <img
          src={summary.avatarfull}
          alt={summary.personaname}
          className="w-24 h-24 rounded-lg"
        />

        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold text-white truncate">
            {summary.personaname}
          </h2>
          <p className={`text-sm font-medium ${statusColor}`}>
            {personaStates[summary.personastate] || 'Unknown'}
          </p>
          {summary.realname && (
            <p className="text-steam-light/70 text-sm mt-1">
              {summary.realname}
            </p>
          )}
          {summary.gameextrainfo && (
            <p className="text-steam-blue text-sm mt-1 flex items-center gap-1">
              <Monitor className="w-4 h-4" />
              Playing: {summary.gameextrainfo}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 items-end">
          <div className="bg-steam-gray px-4 py-2 rounded-lg text-center">
            <span className="text-2xl font-bold text-steam-blue">{level}</span>
            <p className="text-xs text-steam-light/70">Level</p>
          </div>

          {bans.VACBanned || bans.NumberOfGameBans > 0 ? (
            <div className="flex items-center gap-1 text-red-400 text-sm">
              <ShieldAlert className="w-4 h-4" />
              <span>
                {bans.NumberOfVACBans} VAC / {bans.NumberOfGameBans} Game
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-green-400 text-sm">
              <Shield className="w-4 h-4" />
              <span>Clean</span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-steam-gray flex gap-4 text-sm">
        <a
          href={summary.profileurl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-steam-blue hover:underline"
        >
          View Steam Profile
        </a>
      </div>
    </div>
  )
}
