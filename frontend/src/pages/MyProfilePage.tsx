import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'
import UnifiedProfile from '../components/UnifiedProfile'
import { ArrowLeft, User, Settings } from 'lucide-react'

export default function MyProfilePage() {
  const { isAuthenticated, user } = useAuth()

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-steam-dark flex items-center justify-center">
        <div className="text-center">
          <User className="w-16 h-16 text-steam-light/50 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Authentication Required</h1>
          <p className="text-steam-light/70 mb-6">Please login to view your profile page</p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-steam-blue hover:bg-blue-600 text-white rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-steam-dark">
      {/* Header */}
      <div className="bg-steam-dark border-b border-steam-gray">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link
              to="/"
              className="flex items-center gap-2 text-steam-light/70 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Link>
            
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-bold text-white">My Profile</h1>
              <div className="w-8 h-8 bg-steam-gray rounded-full flex items-center justify-center">
                <Settings className="w-4 h-4 text-steam-light/50" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <UnifiedProfile />
      </div>
    </div>
  )
}
