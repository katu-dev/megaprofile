import { useAuth } from '../contexts/AuthContext'
import { useQuery } from '@tanstack/react-query'
import { steamApi } from '../api/steam'
import { FaSteam, FaDiscord } from 'react-icons/fa'
import { User, Shield, Link2, Clock, Users, Gamepad2 } from 'lucide-react'

export default function UnifiedProfile() {
  const { user, hasSteamLinked, hasDiscordLinked } = useAuth()

  // Fetch Steam data if linked
  const { data: steamData } = useQuery({
    queryKey: ['steam-profile', user?.steam_id],
    queryFn: () => steamApi.getFullProfile(user?.steam_id!),
    enabled: hasSteamLinked && !!user?.steam_id,
  })

  if (!user) {
    return (
      <div className="steam-card text-center py-8">
        <User className="w-12 h-12 text-steam-light/50 mx-auto mb-4" />
        <p className="text-steam-light/50">Please login to view your unified profile</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* User Header */}
      <div className="steam-card">
        <div className="flex items-center gap-4">
          <div className="relative">
            {user.steam_avatar || user.discord_avatar ? (
              <img
                src={user.steam_avatar || user.discord_avatar}
                alt={user.display_name || user.steam_name || user.discord_username}
                className="w-16 h-16 rounded-full border-2 border-steam-gray"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-steam-blue to-discord-blue flex items-center justify-center">
                <User className="w-8 h-8 text-white" />
              </div>
            )}
            
            {/* Platform indicators */}
            <div className="absolute -bottom-1 -right-1 flex gap-1">
              {hasSteamLinked && (
                <div className="w-4 h-4 rounded-full bg-steam-blue border-2 border-steam-dark" title="Steam connected"></div>
              )}
              {hasDiscordLinked && (
                <div className="w-4 h-4 rounded-full bg-discord-blue border-2 border-steam-dark" title="Discord connected"></div>
              )}
            </div>
          </div>
          
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-white mb-1">
              {user.display_name || user.steam_name || user.discord_username}
            </h2>
            <p className="text-steam-light/50 mb-2">{user.email}</p>
            <div className="flex flex-wrap gap-2">
              {hasSteamLinked && (
                <span className="flex items-center gap-1 px-2 py-1 bg-steam-blue/20 text-steam-blue text-xs rounded-full">
                  <FaSteam className="w-3 h-3" />
                  Steam Level {user.steam_level || 'N/A'}
                </span>
              )}
              {hasDiscordLinked && user.discord_verified && (
                <span className="flex items-center gap-1 px-2 py-1 bg-discord-blue/20 text-discord-blue text-xs rounded-full">
                  <FaDiscord className="w-3 h-3" />
                  Verified
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Platform Connection Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`steam-card border-l-4 ${hasSteamLinked ? 'border-steam-blue' : 'border-steam-gray'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FaSteam className={`w-6 h-6 ${hasSteamLinked ? 'text-steam-blue' : 'text-steam-gray'}`} />
              <div>
                <h3 className="font-semibold text-white">Steam</h3>
                <p className="text-sm text-steam-light/50">
                  {hasSteamLinked ? 'Connected' : 'Not connected'}
                </p>
              </div>
            </div>
            {hasSteamLinked && (
              <div className="text-green-400">
                <Shield className="w-5 h-5" />
              </div>
            )}
          </div>
        </div>

        <div className={`steam-card border-l-4 ${hasDiscordLinked ? 'border-discord-blue' : 'border-steam-gray'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FaDiscord className={`w-6 h-6 ${hasDiscordLinked ? 'text-discord-blue' : 'text-steam-gray'}`} />
              <div>
                <h3 className="font-semibold text-white">Discord</h3>
                <p className="text-sm text-steam-light/50">
                  {hasDiscordLinked ? 'Connected' : 'Not connected'}
                </p>
              </div>
            </div>
            {hasDiscordLinked && (
              <div className="text-green-400">
                <Shield className="w-5 h-5" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Steam Data Display */}
      {hasSteamLinked && steamData && (
        <div className="steam-card">
          <div className="flex items-center gap-2 mb-4">
            <FaSteam className="w-5 h-5 text-steam-blue" />
            <h3 className="text-lg font-semibold text-white">Steam Profile Data</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="bg-steam-gray/50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <Gamepad2 className="w-4 h-4 text-steam-blue" />
                <span className="text-sm text-steam-light/50">Total Games</span>
              </div>
              <p className="text-xl font-bold text-white">
                {steamData.profile.total_games || 0}
              </p>
            </div>
            
            <div className="bg-steam-gray/50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-steam-blue" />
                <span className="text-sm text-steam-light/50">Total Playtime</span>
              </div>
              <p className="text-xl font-bold text-white">
                {Math.round(steamData.profile.total_playtime_hours || 0)}h
              </p>
            </div>
            
            <div className="bg-steam-gray/50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <Users className="w-4 h-4 text-steam-blue" />
                <span className="text-sm text-steam-light/50">Friends</span>
              </div>
              <p className="text-xl font-bold text-white">
                {steamData.profile.friends ? Object.keys(steamData.profile.friends).length : 0}
              </p>
            </div>
          </div>

          {steamData.profile.recent_games && steamData.profile.recent_games.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-steam-light/70 mb-2">Recently Played</h4>
              <div className="space-y-2">
                {steamData.profile.recent_games.slice(0, 3).map((game: any, index: number) => (
                  <div key={index} className="flex items-center gap-3 bg-steam-gray/30 rounded-lg p-2">
                    {game.img_icon_url && (
                      <img
                        src={`https://media.steampowered.com/steamcommunity/public/images/apps/${game.appid}/${game.img_icon_url}.jpg`}
                        alt={game.name}
                        className="w-8 h-8 rounded"
                      />
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white">{game.name}</p>
                      <p className="text-xs text-steam-light/50">
                        {Math.round((game.playtime_2weeks || 0) / 60)}h last 2 weeks
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Discord Data Display */}
      {hasDiscordLinked && (
        <div className="steam-card">
          <div className="flex items-center gap-2 mb-4">
            <FaDiscord className="w-5 h-5 text-discord-blue" />
            <h3 className="text-lg font-semibold text-white">Discord Profile Data</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-steam-gray/50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <User className="w-4 h-4 text-discord-blue" />
                <span className="text-sm text-steam-light/50">Username</span>
              </div>
              <p className="text-lg font-bold text-white">
                {user.discord_username}#{user.discord_id?.slice(-4) || '0000'}
              </p>
            </div>
            
            <div className="bg-steam-gray/50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <Shield className="w-4 h-4 text-discord-blue" />
                <span className="text-sm text-steam-light/50">Verification</span>
              </div>
              <p className="text-lg font-bold text-white">
                {user.discord_verified ? 'Verified' : 'Not Verified'}
              </p>
            </div>
          </div>

          <div className="mt-4 p-3 bg-discord-blue/10 rounded-lg border border-discord-blue/30">
            <p className="text-sm text-discord-blue">
              <strong>Development Note:</strong> Discord server data and activity stats will be available when Discord OAuth credentials are configured.
            </p>
          </div>
        </div>
      )}

      {/* Unified Stats Summary */}
      {(hasSteamLinked || hasDiscordLinked) && (
        <div className="steam-card">
          <div className="flex items-center gap-2 mb-4">
            <Link2 className="w-5 h-5 text-purple-400" />
            <h3 className="text-lg font-semibold text-white">Unified Gaming Identity</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gradient-to-r from-steam-blue/20 to-discord-blue/20 rounded-lg p-4 border border-steam-gray">
              <h4 className="font-medium text-white mb-2">Connected Platforms</h4>
              <div className="flex gap-3">
                {hasSteamLinked && (
                  <div className="flex items-center gap-1 text-steam-blue">
                    <FaSteam className="w-4 h-4" />
                    <span className="text-sm">Steam</span>
                  </div>
                )}
                {hasDiscordLinked && (
                  <div className="flex items-center gap-1 text-discord-blue">
                    <FaDiscord className="w-4 h-4" />
                    <span className="text-sm">Discord</span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="bg-gradient-to-r from-green-600/20 to-blue-600/20 rounded-lg p-4 border border-steam-gray">
              <h4 className="font-medium text-white mb-2">Profile Completion</h4>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-steam-gray rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-steam-blue to-discord-blue h-2 rounded-full"
                    style={{ width: `${(hasSteamLinked ? 50 : 0) + (hasDiscordLinked ? 50 : 0)}%` }}
                  ></div>
                </div>
                <span className="text-sm text-white">
                  {(hasSteamLinked ? 50 : 0) + (hasDiscordLinked ? 50 : 0)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
