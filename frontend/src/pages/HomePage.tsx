import { Link } from 'react-router-dom'
import SteamIdInput from '../components/SteamIdInput'
import { BarChart3, Users, Shield, Zap, Link2, Sparkles, UserPlus, LogIn } from 'lucide-react'
import { FaSteam, FaDiscord } from 'react-icons/fa'

export default function HomePage() {
  // Check if user is logged in by checking for auth token
  const token = localStorage.getItem('auth_token')
  const isAuthenticated = !!token

  return (
    <div className="max-w-4xl mx-auto">
      {/* Hero Section */}
      <div className="text-center mb-16">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Sparkles className="w-8 h-8 text-yellow-400 animate-pulse" />
          <h1 className="text-5xl font-bold text-white">
            Your Gaming Identity,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-steam-blue to-discord-blue">
              Unified
            </span>
          </h1>
          <Sparkles className="w-8 h-8 text-yellow-400 animate-pulse" />
        </div>
        
        <p className="text-xl text-steam-light/70 mb-8 max-w-3xl mx-auto">
          Create an account and connect your Steam and Discord to build a comprehensive gaming profile. 
          View detailed stats, track activity, and showcase your gaming identity across platforms.
        </p>

        {!isAuthenticated && (
          <div className="mb-12 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/auth"
              className="group flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-steam-blue to-blue-600 hover:from-blue-600 hover:to-steam-blue text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-105"
            >
              <UserPlus className="w-5 h-5" />
              Create Account
            </Link>
            <Link
              to="/auth"
              className="group flex items-center gap-2 px-8 py-4 bg-steam-gray hover:bg-steam-light/10 text-white font-medium rounded-lg border border-steam-light/20 hover:border-steam-blue transition-all duration-200"
            >
              <LogIn className="w-5 h-5" />
              Sign In
            </Link>
          </div>
        )}

        {isAuthenticated && (
          <div className="mb-12">
            <Link
              to="/my-profile"
              className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-emerald-600 hover:to-green-600 text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-105"
            >
              <Shield className="w-5 h-5" />
              View My Profile
            </Link>
          </div>
        )}
      </div>

      {/* Quick Search */}
      <div className="mb-16">
        <SteamIdInput />
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
        <div className="steam-card group hover:border-steam-blue transition-all duration-300">
          <div className="flex items-center gap-3 mb-3">
            <FaSteam className="w-8 h-8 text-steam-blue group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-white">Steam Integration</h3>
          </div>
          <p className="text-sm text-steam-light/50">
            Complete game library, playtime statistics, achievements, badges, and friend network analysis.
          </p>
        </div>

        <div className="steam-card group hover:border-discord-blue transition-all duration-300">
          <div className="flex items-center gap-3 mb-3">
            <FaDiscord className="w-8 h-8 text-discord-blue group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-white">Discord Connection</h3>
          </div>
          <p className="text-sm text-steam-light/50">
            Server memberships, activity patterns, social connections, and communication preferences.
          </p>
        </div>

        <div className="steam-card group hover:border-purple-500 transition-all duration-300">
          <div className="flex items-center gap-3 mb-3">
            <Link2 className="w-8 h-8 text-purple-400 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-white">Unified Profile</h3>
          </div>
          <p className="text-sm text-steam-light/50">
            Merged data visualization, cross-platform insights, and comprehensive gaming analytics.
          </p>
        </div>

        <div className="steam-card group hover:border-green-500 transition-all duration-300">
          <div className="flex items-center gap-3 mb-3">
            <BarChart3 className="w-8 h-8 text-green-400 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-white">Advanced Analytics</h3>
          </div>
          <p className="text-sm text-steam-light/50">
            Playtime trends, gaming patterns, skill progression, and detailed statistical breakdowns.
          </p>
        </div>

        <div className="steam-card group hover:border-yellow-500 transition-all duration-300">
          <div className="flex items-center gap-3 mb-3">
            <Zap className="w-8 h-8 text-yellow-400 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-white">Real-time Updates</h3>
          </div>
          <p className="text-sm text-steam-light/50">
            Live status tracking, recent activity monitoring, and automatic profile synchronization.
          </p>
        </div>

        <div className="steam-card group hover:border-red-500 transition-all duration-300">
          <div className="flex items-center gap-3 mb-3">
            <Users className="w-8 h-8 text-red-400 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold text-white">Social Network</h3>
          </div>
          <p className="text-sm text-steam-light/50">
            Friend relationships, mutual connections, community involvement, and social influence metrics.
          </p>
        </div>
      </div>

      {/* Call to Action */}
      {!isAuthenticated && (
        <div className="text-center p-8 bg-gradient-to-r from-steam-blue/20 to-discord-blue/20 rounded-xl border border-steam-gray">
          <h2 className="text-2xl font-bold text-white mb-4">
            Ready to unify your gaming identity?
          </h2>
          <p className="text-steam-light/70 mb-6">
            Create an account to connect Steam, Discord, and more platforms into one comprehensive gaming profile.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/auth"
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-steam-blue to-blue-600 hover:from-blue-600 hover:to-steam-blue text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <UserPlus className="w-5 h-5" />
              Get Started
            </Link>
            <Link
              to="/auth"
              className="flex items-center gap-2 px-6 py-3 bg-transparent hover:bg-steam-light/10 text-steam-light border border-steam-light/30 hover:border-steam-blue font-medium rounded-lg transition-all duration-200"
            >
              <LogIn className="w-5 h-5" />
              Already have an account?
            </Link>
          </div>
        </div>
      )}

      {isAuthenticated && (
        <div className="text-center p-8 bg-gradient-to-r from-green-600/20 to-blue-600/20 rounded-xl border border-green-600/30">
          <h2 className="text-2xl font-bold text-white mb-4">
            Welcome Back!
          </h2>
          <p className="text-steam-light/70 mb-6">
            Manage your connected platforms and explore your unified gaming profile.
          </p>
          <Link
            to="/my-profile"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-emerald-600 hover:to-green-600 text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            <Shield className="w-5 h-5" />
            Go to My Profile
          </Link>
        </div>
      )}
    </div>
  )
}
