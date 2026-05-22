import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { LogOut, User, Link as LinkIcon } from 'lucide-react'
import { FaSteam, FaDiscord } from 'react-icons/fa'
import ConnectionStatusModal from './ConnectionStatusModal'

export default function LoginButtons() {
  const { user, isAuthenticated, hasSteamLinked, hasDiscordLinked, loginWithSteam, loginWithDiscord, logout, isLoading } = useAuth()
  const [showConnectionModal, setShowConnectionModal] = useState(false)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-steam-blue"></div>
      </div>
    )
  }

  if (isAuthenticated && user) {
    return (
      <>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              {user.steam_avatar || user.discord_avatar ? (
                <img
                  src={user.steam_avatar || user.discord_avatar}
                  alt={user.display_name || user.steam_name || user.discord_username}
                  className="w-10 h-10 rounded-full border-2 border-steam-gray"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-steam-blue to-purple-600 flex items-center justify-center">
                  <User className="w-5 h-5 text-white" />
                </div>
              )}
              
              {/* Connection indicators */}
              <div className="absolute -bottom-1 -right-1 flex gap-0.5">
                {hasSteamLinked && (
                  <div className="w-3 h-3 rounded-full bg-steam-blue border border-steam-dark" title="Steam connected"></div>
                )}
                {hasDiscordLinked && (
                  <div className="w-3 h-3 rounded-full bg-discord-blue border border-steam-dark" title="Discord connected"></div>
                )}
              </div>
            </div>
            
            <div className="hidden sm:block">
              <p className="text-white font-medium">
                {user.display_name || user.steam_name || user.discord_username}
              </p>
              <div className="flex items-center gap-2 text-xs">
                {hasSteamLinked && (
                  <span className="text-steam-blue flex items-center gap-1">
                    <FaSteam className="w-3 h-3" />
                    Steam
                  </span>
                )}
                {hasDiscordLinked && (
                  <span className="text-discord-blue flex items-center gap-1">
                    <FaDiscord className="w-3 h-3" />
                    Discord
                  </span>
                )}
                {!hasSteamLinked && !hasDiscordLinked && (
                  <span className="text-steam-light/50">No platforms linked</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Connection Status Button */}
            <button
              onClick={() => setShowConnectionModal(true)}
              className="flex items-center gap-1 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs rounded-md transition-all duration-200"
              title="View connection status"
            >
              <LinkIcon className="w-3 h-3" />
              <span className="hidden sm:inline">Connections</span>
            </button>

            {/* My Page Button */}
            <Link
              to="/my-profile"
              className="flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-steam-blue to-discord-blue hover:from-blue-600 hover:to-indigo-600 text-white text-xs rounded-md transition-all duration-200"
              title="View my profile"
            >
              <User className="w-3 h-3" />
              <span className="hidden sm:inline">My Page</span>
            </Link>

            <button
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2 bg-steam-gray hover:bg-steam-gray/70 text-white rounded-lg transition-all duration-200 text-sm"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        <ConnectionStatusModal isOpen={showConnectionModal} onClose={() => setShowConnectionModal(false)} />
      </>
    )
  }

  return (
    <div className="flex flex-col sm:flex-row gap-3 items-center">
      <button
        onClick={loginWithSteam}
        className="group relative flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-steam-blue to-blue-600 hover:from-blue-600 hover:to-steam-blue text-white font-medium rounded-lg transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl"
      >
        <FaSteam className="w-5 h-5" />
        <span>Login with Steam</span>
        <div className="absolute inset-0 rounded-lg bg-white opacity-0 group-hover:opacity-10 transition-opacity"></div>
      </button>

      <div className="text-steam-light/50 text-sm">or</div>

      <button
        onClick={loginWithDiscord}
        className="group relative flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-discord-blue to-indigo-600 hover:from-indigo-600 hover:to-discord-blue text-white font-medium rounded-lg transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl"
      >
        <FaDiscord className="w-5 h-5" />
        <span>Login with Discord</span>
        <div className="absolute inset-0 rounded-lg bg-white opacity-0 group-hover:opacity-10 transition-opacity"></div>
      </button>
    </div>
  )
}
