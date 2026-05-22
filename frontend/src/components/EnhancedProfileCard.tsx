import { useQuery } from '@tanstack/react-query'
import { steamApi } from '../api/steam'
import { 
  Monitor, 
  Shield, 
  ShieldAlert, 
  Trophy, 
  Users, 
  Calendar,
  Globe,
  Star,
  Award,
  TrendingUp
} from 'lucide-react'

interface EnhancedProfileCardProps {
  steamId: string
}

const personaStates: Record<number, { name: string; color: string }> = {
  0: { name: 'Offline', color: 'text-gray-400' },
  1: { name: 'Online', color: 'text-green-400' },
  2: { name: 'Busy', color: 'text-red-400' },
  3: { name: 'Away', color: 'text-yellow-400' },
  4: { name: 'Snooze', color: 'text-purple-400' },
  5: { name: 'Looking to Trade', color: 'text-blue-400' },
  6: { name: 'Looking to Play', color: 'text-cyan-400' },
}

function formatDate(timestamp: number): string {
  if (!timestamp) return 'Unknown'
  return new Date(timestamp * 1000).toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })
}


export default function EnhancedProfileCard({ steamId }: EnhancedProfileCardProps) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['steam-full-profile', steamId],
    queryFn: () => steamApi.getFullProfile(steamId),
  })

  if (isLoading) {
    return (
      <div className="steam-card animate-pulse">
        <div className="flex items-center gap-6">
          <div className="w-32 h-32 bg-steam-gray rounded-xl" />
          <div className="space-y-3 flex-1">
            <div className="h-8 w-64 bg-steam-gray rounded" />
            <div className="h-5 w-48 bg-steam-gray rounded" />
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

  const { profile } = data
  const { summary, level, bans, badges, friends } = profile
  const status = personaStates[summary.personastate] || { name: 'Unknown', color: 'text-gray-400' }

  return (
    <div className="steam-card">
      {/* Main Profile Section */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center gap-8">
        <div className="relative">
          <img
            src={summary.avatarfull}
            alt={summary.personaname}
            className="w-32 h-32 rounded-xl border-4 border-steam-gray"
          />
          <div className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-full ${status.color} bg-current flex items-center justify-center`}>
            <div className="w-3 h-3 rounded-full bg-white" />
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h1 className="text-3xl font-bold text-white mb-2 truncate">
            {summary.personaname}
          </h1>
          
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <span className={`text-sm font-medium ${status.color} flex items-center gap-1`}>
              <div className="w-2 h-2 rounded-full bg-current" />
              {status.name}
            </span>
            
            {summary.realname && (
              <span className="text-steam-light/70 text-sm">
                {summary.realname}
              </span>
            )}
            
            {summary.loccountrycode && (
              <span className="flex items-center gap-1 text-steam-light/70 text-sm">
                <Globe className="w-3 h-3" />
                {summary.loccountrycode}
              </span>
            )}
          </div>

          {summary.gameextrainfo && (
            <div className="flex items-center gap-2 text-steam-blue text-sm mb-3">
              <Monitor className="w-4 h-4" />
              <span>Currently playing: <strong>{summary.gameextrainfo}</strong></span>
            </div>
          )}

          <div className="text-steam-light/50 text-sm">
            Member since {formatDate(summary.timecreated)}
          </div>
        </div>

        {/* Stats Column */}
        <div className="flex flex-col gap-4">
          <div className="bg-gradient-to-r from-steam-blue to-blue-600 px-6 py-3 rounded-xl text-center">
            <span className="text-3xl font-bold text-white">{level}</span>
            <p className="text-xs text-white/80">Steam Level</p>
          </div>

          <div className="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-3 rounded-xl text-center">
            <span className="text-3xl font-bold text-white">{profile.total_games}</span>
            <p className="text-xs text-white/80">Games Owned</p>
          </div>

          <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-3 rounded-xl text-center">
            <span className="text-3xl font-bold text-white">{profile.total_playtime_hours.toFixed(0)}</span>
            <p className="text-xs text-white/80">Hours Played</p>
          </div>
        </div>
      </div>

      {/* Badges Section */}
      <div className="mt-8 pt-6 border-t border-steam-gray">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <h3 className="text-lg font-semibold text-white">Badges & XP</h3>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-steam-gray/50 rounded-lg p-3 text-center">
            <Award className="w-6 h-6 text-yellow-400 mx-auto mb-1" />
            <div className="text-xl font-bold text-white">{badges.badges.length}</div>
            <div className="text-xs text-steam-light/70">Badges</div>
          </div>
          
          <div className="bg-steam-gray/50 rounded-lg p-3 text-center">
            <Star className="w-6 h-6 text-blue-400 mx-auto mb-1" />
            <div className="text-xl font-bold text-white">{badges.player_xp.toLocaleString()}</div>
            <div className="text-xs text-steam-light/70">Total XP</div>
          </div>
          
          <div className="bg-steam-gray/50 rounded-lg p-3 text-center">
            <TrendingUp className="w-6 h-6 text-green-400 mx-auto mb-1" />
            <div className="text-xl font-bold text-white">{badges.player_next_level_xp - badges.player_current_level_xp}</div>
            <div className="text-xs text-steam-light/70">XP to Next</div>
          </div>
          
          <div className="bg-steam-gray/50 rounded-lg p-3 text-center">
            <Users className="w-6 h-6 text-purple-400 mx-auto mb-1" />
            <div className="text-xl font-bold text-white">{friends.length}</div>
            <div className="text-xs text-steam-light/70">Friends</div>
          </div>
        </div>
      </div>

      {/* Account Status */}
      <div className="mt-6 pt-6 border-t border-steam-gray">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {bans.VACBanned || bans.NumberOfGameBans > 0 ? (
              <div className="flex items-center gap-2 text-red-400">
                <ShieldAlert className="w-5 h-5" />
                <div>
                  <span className="font-medium">
                    {bans.NumberOfVACBans} VAC / {bans.NumberOfGameBans} Game bans
                  </span>
                  {bans.DaysSinceLastBan > 0 && (
                    <span className="text-sm text-red-300 ml-2">
                      ({bans.DaysSinceLastBan} days ago)
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-green-400">
                <Shield className="w-5 h-5" />
                <span className="font-medium">Clean Record</span>
              </div>
            )}
          </div>

          <a
            href={summary.profileurl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-steam-blue hover:text-blue-400 transition-colors flex items-center gap-1"
          >
            View on Steam
            <Calendar className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  )
}
