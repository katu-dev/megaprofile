import { useQuery } from '@tanstack/react-query'
import { steamApi } from '../api/steam'
import { Clock, Gamepad2 } from 'lucide-react'

interface SteamGamesListProps {
  steamId: string
}

function formatPlaytime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  if (hours < 1) return `${minutes}m`
  return `${hours}h`
}

function formatDate(timestamp: number): string {
  if (!timestamp) return 'Never'
  return new Date(timestamp * 1000).toLocaleDateString()
}

export default function SteamGamesList({ steamId }: SteamGamesListProps) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['steam-games', steamId],
    queryFn: () => steamApi.getGames(steamId),
  })

  if (isLoading) {
    return (
      <div className="steam-card">
        <div className="h-6 w-32 bg-steam-gray rounded mb-4" />
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 bg-steam-gray rounded animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="steam-card">
        <div className="text-red-400">Failed to load games</div>
      </div>
    )
  }

  if (!data) return null

  const topGames = data.owned_games.slice(0, 10)

  return (
    <div className="steam-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <Gamepad2 className="w-5 h-5 text-steam-blue" />
          Top Games
        </h3>
        <div className="text-sm text-steam-light/70">
          <Clock className="w-4 h-4 inline mr-1" />
          {data.total_playtime_hours.toFixed(0)}h total
        </div>
      </div>

      <div className="space-y-2">
        {topGames.map((game) => (
          <div
            key={game.appid}
            className="flex items-center justify-between py-2 px-3 rounded hover:bg-steam-gray/50 transition-colors"
          >
            <div className="flex-1 min-w-0 mr-4">
              <p className="text-white truncate font-medium">
                {game.name || `App ${game.appid}`}
              </p>
              <p className="text-xs text-steam-light/50">
                Last played: {formatDate(game.rtime_last_played)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-steam-blue font-medium">
                {formatPlaytime(game.playtime_forever)}
              </p>
            </div>
          </div>
        ))}
      </div>

      {data.owned_games.length > 10 && (
        <p className="text-center text-steam-light/50 text-sm mt-4">
          +{data.owned_games.length - 10} more games
        </p>
      )}
    </div>
  )
}
