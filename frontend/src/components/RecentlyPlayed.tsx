import { useQuery } from '@tanstack/react-query'
import { steamApi } from '../api/steam'
import { Clock, TrendingUp } from 'lucide-react'

interface RecentlyPlayedProps {
  steamId: string
}

function formatPlaytime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours > 0) return `${hours}h ${mins}m`
  return `${mins}m`
}

export default function RecentlyPlayed({ steamId }: RecentlyPlayedProps) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['steam-recent', steamId],
    queryFn: () => steamApi.getRecentlyPlayed(steamId),
  })

  if (isLoading) {
    return (
      <div className="steam-card">
        <div className="h-6 w-32 bg-steam-gray rounded mb-4" />
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-steam-gray rounded animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="steam-card">
        <div className="text-red-400">Failed to load recent activity</div>
      </div>
    )
  }

  const games = data?.response?.games || []

  if (games.length === 0) {
    return (
      <div className="steam-card">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-steam-blue" />
          Recently Played
        </h3>
        <p className="text-steam-light/50">No recent activity</p>
      </div>
    )
  }

  return (
    <div className="steam-card">
      <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
        <TrendingUp className="w-5 h-5 text-steam-blue" />
        Recently Played (2 Weeks)
      </h3>

      <div className="space-y-3">
        {games.map((game) => (
          <div
            key={game.appid}
            className="flex items-center gap-3 p-3 bg-steam-gray/50 rounded-lg"
          >
            <img
              src={`https://media.steampowered.com/steamcommunity/public/images/apps/${game.appid}/${game.img_icon_url}.jpg`}
              alt={game.name}
              className="w-12 h-12 rounded"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://via.placeholder.com/48'
              }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium truncate">{game.name}</p>
              <p className="text-xs text-steam-light/50 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatPlaytime(game.playtime_2weeks)} past 2 weeks
              </p>
            </div>
            <div className="text-right text-sm text-steam-light/70">
              {formatPlaytime(game.playtime_forever)} total
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
