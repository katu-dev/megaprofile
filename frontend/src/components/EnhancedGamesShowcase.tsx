import { useQuery } from '@tanstack/react-query'
import { steamApi } from '../api/steam'
import { 
  Gamepad2, 
  Clock, 
  TrendingUp, 
  Trophy
} from 'lucide-react'

interface EnhancedGamesShowcaseProps {
  steamId: string
}

function formatPlaytime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  if (hours < 1) return `${minutes}m`
  if (hours < 100) return `${hours}h`
  return `${hours}h`
}

function formatDate(timestamp: number): string {
  if (!timestamp) return 'Never'
  const now = Date.now()
  const lastPlayed = timestamp * 1000
  const diffMs = now - lastPlayed
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`
  return `${Math.floor(diffDays / 365)} years ago`
}

function getPlaytimeLevel(hours: number): { level: string; color: string; bg: string } {
  if (hours >= 1000) return { level: 'Master', color: 'text-purple-400', bg: 'bg-purple-900/30' }
  if (hours >= 500) return { level: 'Expert', color: 'text-red-400', bg: 'bg-red-900/30' }
  if (hours >= 200) return { level: 'Veteran', color: 'text-orange-400', bg: 'bg-orange-900/30' }
  if (hours >= 100) return { level: 'Regular', color: 'text-blue-400', bg: 'bg-blue-900/30' }
  if (hours >= 50) return { level: 'Casual', color: 'text-green-400', bg: 'bg-green-900/30' }
  return { level: 'New', color: 'text-gray-400', bg: 'bg-gray-900/30' }
}

export default function EnhancedGamesShowcase({ steamId }: EnhancedGamesShowcaseProps) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['steam-full-profile-games', steamId],
    queryFn: () => steamApi.getFullProfile(steamId),
  })

  if (isLoading) {
    return (
      <div className="steam-card animate-pulse">
        <div className="h-8 w-48 bg-steam-gray rounded mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 bg-steam-gray rounded-lg" />
            ))}
          </div>
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 bg-steam-gray rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="steam-card">
        <div className="text-red-400">Failed to load games data</div>
      </div>
    )
  }

  if (!data) return null

  const { games } = data
  const topGames = games.owned_games.slice(0, 8)
  const recentGames = games.recently_played.slice(0, 6)

  return (
    <div className="space-y-6">
      {/* Games Overview Stats */}
      <div className="steam-card">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-white flex items-center gap-3">
            <Gamepad2 className="w-8 h-8 text-steam-blue" />
            Games Library
          </h3>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-steam-blue">{games.owned_games.length}</div>
              <div className="text-xs text-steam-light/70">Total Games</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">{games.total_playtime_hours.toFixed(0)}</div>
              <div className="text-xs text-steam-light/70">Total Hours</div>
            </div>
          </div>
        </div>

        {/* Playtime Distribution */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: '1000+ hours', count: games.owned_games.filter(g => g.playtime_forever >= 60000).length, color: 'bg-purple-600' },
            { label: '500-999 hours', count: games.owned_games.filter(g => g.playtime_forever >= 30000 && g.playtime_forever < 60000).length, color: 'bg-red-600' },
            { label: '100-499 hours', count: games.owned_games.filter(g => g.playtime_forever >= 6000 && g.playtime_forever < 30000).length, color: 'bg-orange-600' },
            { label: '<100 hours', count: games.owned_games.filter(g => g.playtime_forever < 6000).length, color: 'bg-gray-600' },
          ].map((stat, index) => (
            <div key={index} className="bg-steam-gray/50 rounded-lg p-3 text-center">
              <div className={`text-xl font-bold text-white mb-1`}>{stat.count}</div>
              <div className="text-xs text-steam-light/70">{stat.label}</div>
              <div className={`h-1 ${stat.color} rounded-full mt-2`} />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Played Games */}
        <div className="steam-card">
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="w-5 h-5 text-yellow-400" />
            <h4 className="text-lg font-semibold text-white">Most Played Games</h4>
          </div>
          
          <div className="space-y-3">
            {topGames.map((game, index) => {
              const hours = game.playtime_forever / 60
              const level = getPlaytimeLevel(hours)
              
              return (
                <div
                  key={game.appid}
                  className="flex items-center gap-3 p-3 rounded-lg bg-steam-gray/30 hover:bg-steam-gray/50 transition-all group"
                >
                  <div className="flex-shrink-0">
                    <div className={`w-8 h-8 rounded-full ${level.bg} flex items-center justify-center text-xs font-bold ${level.color}`}>
                      {index + 1}
                    </div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate group-hover:text-steam-blue transition-colors">
                      {game.name || `App ${game.appid}`}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded ${level.bg} ${level.color}`}>
                        {level.level}
                      </span>
                      <span className="text-xs text-steam-light/50">
                        Last: {formatDate(game.rtime_last_played)}
                      </span>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-lg font-bold text-steam-blue">
                      {formatPlaytime(game.playtime_forever)}
                    </div>
                    <div className="text-xs text-steam-light/50">
                      {hours.toFixed(1)}h total
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Recently Played Games */}
        <div className="steam-card">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-green-400" />
            <h4 className="text-lg font-semibold text-white">Recently Played</h4>
          </div>
          
          <div className="space-y-3">
            {recentGames.map((game) => {
              const recentHours = game.playtime_2weeks / 60
              const totalHours = game.playtime_forever / 60
              
              return (
                <div
                  key={game.appid}
                  className="flex items-center gap-3 p-3 rounded-lg bg-steam-gray/30 hover:bg-steam-gray/50 transition-all group"
                >
                  <div className="flex-shrink-0">
                    {game.img_icon_url ? (
                      <img
                        src={`https://media.steampowered.com/steamcommunity/public/images/apps/${game.appid}/${game.img_icon_url}.jpg`}
                        alt={game.name}
                        className="w-10 h-10 rounded"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded bg-steam-gray flex items-center justify-center">
                        <Gamepad2 className="w-5 h-5 text-steam-light/50" />
                      </div>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate group-hover:text-steam-blue transition-colors">
                      {game.name}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-green-400 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        {recentHours.toFixed(1)}h this week
                      </span>
                      <span className="text-xs text-steam-light/50">
                        {totalHours.toFixed(0)}h total
                      </span>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-sm font-medium text-white">
                      {formatPlaytime(game.playtime_2weeks)}
                    </div>
                    <div className="text-xs text-steam-light/50">2 weeks</div>
                  </div>
                </div>
              )
            })}
            
            {recentGames.length === 0 && (
              <div className="text-center py-8 text-steam-light/50">
                <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No recent games played</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
