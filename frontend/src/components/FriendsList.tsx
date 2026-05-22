import { useQuery } from '@tanstack/react-query'
import { steamApi } from '../api/steam'
import { Users, UserPlus, Calendar } from 'lucide-react'

interface FriendsListProps {
  steamId: string
}

function formatFriendshipDuration(timestamp: number): string {
  const now = Date.now()
  const friendSince = timestamp * 1000
  const diffMs = now - friendSince
  const diffYears = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365))
  const diffMonths = Math.floor((diffMs % (1000 * 60 * 60 * 24 * 365)) / (1000 * 60 * 60 * 24 * 30))
  
  if (diffYears > 0) {
    return `${diffYears}y ${diffMonths}m`
  } else if (diffMonths > 0) {
    return `${diffMonths}m`
  } else {
    return 'Recently'
  }
}

export default function FriendsList({ steamId }: FriendsListProps) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['steam-friends', steamId],
    queryFn: () => steamApi.getFullProfile(steamId),
  })

  if (isLoading) {
    return (
      <div className="steam-card animate-pulse">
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
        <div className="text-red-400">Failed to load friends</div>
      </div>
    )
  }

  if (!data) return null

  const { profile } = data
  const { friends } = profile

  return (
    <div className="steam-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-purple-400" />
          Friends ({friends.length})
        </h3>
      </div>

      {friends.length > 0 ? (
        <div className="space-y-2">
          {friends.slice(0, 8).map((friend) => (
            <div
              key={friend.steamid}
              className="flex items-center justify-between py-2 px-3 rounded-lg bg-steam-gray/30 hover:bg-steam-gray/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                  <UserPlus className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-white text-sm font-medium">
                    {friend.steamid}
                  </p>
                  <p className="text-xs text-steam-light/50 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Friends for {formatFriendshipDuration(friend.friend_since)}
                  </p>
                </div>
              </div>
            </div>
          ))}
          
          {friends.length > 8 && (
            <p className="text-center text-steam-light/50 text-sm mt-4">
              +{friends.length - 8} more friends
            </p>
          )}
        </div>
      ) : (
        <div className="text-center py-8 text-steam-light/50">
          <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>No friends data available</p>
          <p className="text-xs mt-1">Profile might be private</p>
        </div>
      )}
    </div>
  )
}
