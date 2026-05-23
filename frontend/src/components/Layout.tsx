import { Link, useNavigate } from 'react-router-dom'
import { User, LogIn, UserPlus, LogOut, Sun, Moon } from 'lucide-react'
import { FaSteam, FaDiscord } from 'react-icons/fa'
import { useTheme } from '../contexts/ThemeContext'

interface LayoutProps {
  children: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate()
  const token = localStorage.getItem('auth_token')
  const isAuthenticated = !!token
  const { theme, toggle } = useTheme()

  const handleLogout = () => {
    localStorage.removeItem('auth_token')
    navigate('/')
  }

  return (
    <div className="min-h-screen flex flex-col bg-bg-base text-text-primary transition-colors duration-200">
      <header className="bg-bg-surface border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <User className="w-6 h-6 text-accent" />
              <span className="text-xl font-bold text-text-primary">MegaProfile</span>
            </Link>

            <div className="flex items-center gap-4">
              <nav className="hidden sm:flex items-center gap-6">
                <span className="text-steam-blue font-medium flex items-center gap-1 text-sm">
                  <FaSteam className="w-4 h-4" />
                  Steam
                </span>
                <span className="text-discord-blue font-medium flex items-center gap-1 text-sm">
                  <FaDiscord className="w-4 h-4" />
                  Discord
                </span>
              </nav>

              {/* Theme toggle */}
              <button
                onClick={toggle}
                aria-label="Toggle theme"
                className="flex items-center justify-center w-8 h-8 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-all"
              >
                {theme === 'dark'
                  ? <Sun className="w-4 h-4" />
                  : <Moon className="w-4 h-4" />}
              </button>

              {!isAuthenticated ? (
                <div className="flex items-center gap-2">
                  <Link
                    to="/auth"
                    className="flex items-center gap-2 px-4 py-2 text-text-secondary hover:text-text-primary transition-colors text-sm"
                  >
                    <LogIn className="w-4 h-4" />
                    <span className="hidden sm:inline">Sign In</span>
                  </Link>
                  <Link
                    to="/auth"
                    className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent/80 text-white rounded-lg transition-colors text-sm"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span className="hidden sm:inline">Register</span>
                  </Link>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    to="/my-profile"
                    className="flex items-center gap-2 px-4 py-2 text-text-secondary hover:text-text-primary transition-colors text-sm"
                  >
                    <User className="w-4 h-4" />
                    <span className="hidden sm:inline">My Profile</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-4 py-2 text-red-400 hover:text-red-500 transition-colors text-sm"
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

      <footer className="bg-bg-surface border-t border-border-subtle py-6">
        <div className="max-w-7xl mx-auto px-4 text-center text-text-disabled text-sm">
          <p>MegaProfile - Unified gaming profile with Steam & Discord integration</p>
          <p className="mt-1 text-xs">Powered by Steam Web API and Discord OAuth</p>
        </div>
      </footer>
    </div>
  )
}
