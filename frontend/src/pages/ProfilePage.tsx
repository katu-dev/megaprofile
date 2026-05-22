import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Sparkles } from 'lucide-react'
import EnhancedProfileCard from '../components/EnhancedProfileCard'
import EnhancedGamesShowcase from '../components/EnhancedGamesShowcase'
import FriendsList from '../components/FriendsList'

export default function ProfilePage() {
  const { steamId } = useParams<{ steamId: string }>()

  if (!steamId) {
    return (
      <div className="text-center">
        <p className="text-red-400">Invalid Steam ID</p>
        <Link to="/" className="text-steam-blue hover:underline mt-2 inline-block">
          Go back
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-steam-light/70 hover:text-white mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to search
        </Link>
        
        <div className="flex items-center gap-3">
          <h1 className="text-4xl font-bold text-white">Steam Profile</h1>
          <Sparkles className="w-8 h-8 text-yellow-400 animate-pulse" />
        </div>
        <p className="text-steam-light/70 mt-2">Comprehensive gaming profile analysis</p>
      </div>

      {/* Enhanced Content */}
      <div className="space-y-8">
        <EnhancedProfileCard steamId={steamId} />
        
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2">
            <EnhancedGamesShowcase steamId={steamId} />
          </div>
          <div>
            <FriendsList steamId={steamId} />
          </div>
        </div>
      </div>
    </div>
  )
}
