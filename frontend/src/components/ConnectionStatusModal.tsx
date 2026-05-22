import { useAuth } from '../contexts/AuthContext'
import { FaSteam, FaDiscord } from 'react-icons/fa'
import { X, User, Shield, Link as LinkIcon, CheckCircle, Plus, ExternalLink } from 'lucide-react'

interface PlatformData {
  name: string
  icon: any
  color: string
  bgColor: string
  borderColor: string
  linked: boolean
  description: string
  features: string[]
  connectAction: () => void
  profileUrl?: string
  username?: string
  avatar?: string
  verified?: boolean
  level?: number
  banner?: string
  premiumType?: number
  publicFlags?: number
}

interface ConnectionStatusModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function ConnectionStatusModal({ isOpen, onClose }: ConnectionStatusModalProps) {
  const { user, hasSteamLinked, hasDiscordLinked, loginWithSteam, loginWithDiscord } = useAuth()

  if (!isOpen) return null

  const platforms = [
    {
      name: 'Steam',
      icon: FaSteam,
      color: 'text-steam-blue',
      bgColor: 'bg-steam-blue/10',
      borderColor: 'border-steam-blue',
      linked: hasSteamLinked,
      description: 'Connect your Steam account to view games, playtime, achievements, and friends',
      features: ['Game Library', 'Playtime Stats', 'Achievements', 'Friends List', 'Recent Activity'],
      connectAction: loginWithSteam,
      profileUrl: user?.steam_id ? `https://steamcommunity.com/profiles/${user.steam_id}` : null,
      username: user?.steam_name,
      avatar: user?.steam_avatar,
      level: user?.steam_level
    },
    {
      name: 'Discord',
      icon: FaDiscord,
      color: 'text-discord-blue',
      bgColor: 'bg-discord-blue/10',
      borderColor: 'border-discord-blue',
      linked: hasDiscordLinked,
      description: 'Connect your Discord account to view servers, activity, and social connections',
      features: ['Server Memberships', 'Activity Status', 'Social Connections', 'Profile Info'],
      connectAction: loginWithDiscord,
      profileUrl: user?.discord_id ? `https://discord.com/users/${user.discord_id}` : null,
      username: user?.discord_global_name || user?.discord_username,
      avatar: user?.discord_avatar,
      verified: user?.discord_verified,
      banner: user?.discord_banner,
      premiumType: user?.discord_premium_type,
      publicFlags: user?.discord_public_flags
    }
  ]

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-steam-dark rounded-xl border border-steam-gray max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <LinkIcon className="w-6 h-6 text-purple-400" />
              <h2 className="text-xl font-bold text-white">Connection Status</h2>
            </div>
            <button
              onClick={onClose}
              className="text-steam-light/50 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User Summary */}
          {user && (
            <div className="bg-gradient-to-r from-steam-blue/10 to-discord-blue/10 rounded-lg p-4 mb-6 border border-steam-gray">
              <div className="flex items-center gap-4">
                <div className="relative">
                  {user.steam_avatar || user.discord_avatar ? (
                    <img
                      src={user.steam_avatar || user.discord_avatar}
                      alt={user.display_name || user.steam_name || user.discord_username}
                      className="w-12 h-12 rounded-full border-2 border-steam-gray"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-steam-blue to-discord-blue flex items-center justify-center">
                      <User className="w-6 h-6 text-white" />
                    </div>
                  )}
                  
                  {/* Connection indicators */}
                  <div className="absolute -bottom-1 -right-1 flex gap-1">
                    {hasSteamLinked && (
                      <div className="w-3 h-3 rounded-full bg-steam-blue border-2 border-steam-dark"></div>
                    )}
                    {hasDiscordLinked && (
                      <div className="w-3 h-3 rounded-full bg-discord-blue border-2 border-steam-dark"></div>
                    )}
                  </div>
                </div>
                
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white">
                    {user.display_name || user.steam_name || user.discord_username}
                  </h3>
                  <p className="text-steam-light/50 text-sm">
                    {hasSteamLinked && hasDiscordLinked 
                      ? 'All platforms connected' 
                      : hasSteamLinked 
                      ? 'Steam connected' 
                      : hasDiscordLinked 
                      ? 'Discord connected'
                      : 'No platforms connected'
                    }
                  </p>
                </div>

                <div className="text-right">
                  <div className="text-sm text-steam-light/50 mb-1">Profile Completion</div>
                  <div className="text-2xl font-bold text-white">
                    {(hasSteamLinked ? 50 : 0) + (hasDiscordLinked ? 50 : 0)}%
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Platform Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {platforms.map((platform) => {
              const Icon = platform.icon
              return (
                <div key={platform.name} className={`steam-card border-l-4 ${platform.borderColor}`}>
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-lg ${platform.bgColor} flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-6 h-6 ${platform.color}`} />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-white">{platform.name}</h3>
                        {platform.linked ? (
                          <div className="flex items-center gap-1 text-green-400">
                            <CheckCircle className="w-4 h-4" />
                            <span className="text-sm">Connected</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-steam-light/50">
                            <Plus className="w-4 h-4" />
                            <span className="text-sm">Not Connected</span>
                          </div>
                        )}
                      </div>
                      
                      <p className="text-sm text-steam-light/70 mb-3">{platform.description}</p>
                      
                      {platform.linked && platform.username ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            {platform.avatar && (
                              <img
                                src={platform.avatar}
                                alt={platform.username}
                                className="w-6 h-6 rounded"
                              />
                            )}
                            <span className="text-sm text-white">{platform.username}</span>
                            {platform.verified && (
                              <div className="w-3 h-3 rounded-full bg-discord-blue flex items-center justify-center" title="Verified">
                                <Shield className="w-2 h-2 text-white" />
                              </div>
                            )}
                            {platform.level && (
                              <span className="text-xs text-steam-blue">Level {platform.level}</span>
                            )}
                          </div>
                          
                          {platform.profileUrl && (
                            <a
                              href={platform.profileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex items-center gap-1 text-xs ${platform.color} hover:opacity-80 transition-opacity`}
                            >
                              View Profile
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          
                          <div className="flex flex-wrap gap-1">
                            {platform.features.map((feature) => (
                              <span
                                key={feature}
                                className={`text-xs px-2 py-1 rounded-full ${platform.bgColor} ${platform.color}`}
                              >
                                {feature}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex flex-wrap gap-1">
                            {platform.features.map((feature) => (
                              <span
                                key={feature}
                                className="text-xs px-2 py-1 rounded-full bg-steam-gray text-steam-light/50"
                              >
                                {feature}
                              </span>
                            ))}
                          </div>
                          
                          <button
                            onClick={platform.connectAction}
                            className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                              platform.name === 'Steam'
                                ? 'bg-steam-blue hover:bg-blue-600 text-white'
                                : 'bg-discord-blue hover:bg-indigo-600 text-white'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                            Connect {platform.name}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Footer */}
          <div className="mt-6 pt-6 border-t border-steam-gray">
            <div className="flex items-center justify-between">
              <p className="text-sm text-steam-light/50">
                Connect more platforms to enhance your unified gaming profile
              </p>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-steam-gray hover:bg-steam-gray/70 text-white rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
