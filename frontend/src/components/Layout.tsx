import { Link, useNavigate } from 'react-router-dom'
import { User, LogIn, UserPlus, LogOut } from 'lucide-react'
import { FaSteam, FaDiscord } from 'react-icons/fa'

interface LayoutProps {
  children: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate()
  const token = localStorage.getItem('auth_token')
  const isAuthenticated = !!token

  const handleLogout = () => {
    localStorage.removeItem('auth_token')
    navigate('/')
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-steam-dark border-b border-steam-gray">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <User className="w-6 h-6 text-steam-blue" />
              <span className="text-xl font-bold text-white">MegaProfile</span>
            </Link>
            
            <div className="flex items-center gap-6">
              <nav className="hidden sm:flex items-center gap-6">
                <span className="text-steam-blue font-medium flex items-center gap-1">
                  <FaSteam className="w-4 h-4" />
                  Steam
                </span>
                <span className="text-discord-blue font-medium flex items-center gap-1">
                  <FaDiscord className="w-4 h-4" />
                  Discord
                </span>
              </nav>
              
              {!isAuthenticated ? (
                <div className="flex items-center gap-3">
                  <Link
                    to="/auth"
                    className="flex items-center gap-2 px-4 py-2 text-steam-light hover:text-white transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    <span className="hidden sm:inline">Sign In</span>
                  </Link>
                  <Link
                    to="/auth"
                    className="flex items-center gap-2 px-4 py-2 bg-steam-blue hover:bg-blue-600 text-white rounded-lg transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span className="hidden sm:inline">Register</span>
                  </Link>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Link
                    to="/my-profile"
                    className="flex items-center gap-2 px-4 py-2 text-steam-light hover:text-white transition-colors"
                  >
                    <User className="w-4 h-4" />
                    <span className="hidden sm:inline">My Profile</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-4 py-2 text-red-400 hover:text-red-300 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {children}
      </main>

      <footer className="bg-steam-dark border-t border-steam-gray py-6">
        <div className="max-w-7xl mx-auto px-4 text-center text-steam-light/50 text-sm">
          <p>MegaProfile - Unified gaming profile with Steam & Discord integration</p>
          <p className="mt-1 text-xs">Powered by Steam Web API and Discord OAuth</p>
        </div>
      </footer>
    </div>
  )
}
