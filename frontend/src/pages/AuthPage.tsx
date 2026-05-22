import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, Lock, User, AlertCircle, CheckCircle } from 'lucide-react'
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
})

export default function AuthPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    username: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const endpoint = mode === 'login' ? '/api/user/login' : '/api/user/register'
      const payload = mode === 'login' 
        ? { email: formData.email, password: formData.password }
        : formData

      const response = await api.post(endpoint, payload)
      
      // Store token
      localStorage.setItem('auth_token', response.data.token)
      
      if (mode === 'register') {
        setSuccess('Account created successfully! Redirecting...')
      } else {
        setSuccess('Login successful! Redirecting...')
      }

      // Redirect to profile page
      setTimeout(() => {
        navigate('/my-profile')
      }, 1500)
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'An error occurred. Please try again.'
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-steam-dark via-steam-gray to-steam-dark p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">MegaProfile</h1>
          <p className="text-steam-light/70">Your unified gaming profile</p>
        </div>

        {/* Auth Card */}
        <div className="bg-steam-gray rounded-lg shadow-xl border border-steam-light/10 overflow-hidden">
          {/* Mode Toggle */}
          <div className="flex border-b border-steam-light/10">
            <button
              onClick={() => setMode('login')}
              className={`flex-1 py-4 text-center font-medium transition-colors ${
                mode === 'login'
                  ? 'bg-steam-blue text-white'
                  : 'text-steam-light/70 hover:text-white hover:bg-steam-light/5'
              }`}
            >
              Login
            </button>
            <button
              onClick={() => setMode('register')}
              className={`flex-1 py-4 text-center font-medium transition-colors ${
                mode === 'register'
                  ? 'bg-steam-blue text-white'
                  : 'text-steam-light/70 hover:text-white hover:bg-steam-light/5'
              }`}
            >
              Register
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Error/Success Messages */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-200 text-sm">{error}</p>
              </div>
            )}

            {success && (
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <p className="text-green-200 text-sm">{success}</p>
              </div>
            )}

            {/* Username (Register only) */}
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-steam-light mb-2">
                  Username
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-steam-light/50" />
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 bg-steam-dark border border-steam-light/20 rounded-lg text-white placeholder-steam-light/30 focus:outline-none focus:border-steam-blue transition-colors"
                    placeholder="johndoe"
                    required={mode === 'register'}
                  />
                </div>
                <p className="text-xs text-steam-light/50 mt-1">
                  3-20 characters, letters, numbers, underscores, and hyphens only
                </p>
              </div>
            )}

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-steam-light mb-2">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-steam-light/50" />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-steam-dark border border-steam-light/20 rounded-lg text-white placeholder-steam-light/30 focus:outline-none focus:border-steam-blue transition-colors"
                  placeholder="you@example.com"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-steam-light mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-steam-light/50" />
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-steam-dark border border-steam-light/20 rounded-lg text-white placeholder-steam-light/30 focus:outline-none focus:border-steam-blue transition-colors"
                  placeholder="••••••••"
                  required
                  minLength={8}
                />
              </div>
              {mode === 'register' && (
                <p className="text-xs text-steam-light/50 mt-1">
                  At least 8 characters
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-steam-blue to-blue-600 hover:from-blue-600 hover:to-steam-blue text-white font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  {mode === 'login' ? 'Logging in...' : 'Creating account...'}
                </span>
              ) : (
                mode === 'login' ? 'Login' : 'Create Account'
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="px-6 py-4 bg-steam-dark/50 border-t border-steam-light/10">
            <p className="text-center text-sm text-steam-light/50">
              {mode === 'login' ? (
                <>
                  Don't have an account?{' '}
                  <button
                    onClick={() => setMode('register')}
                    className="text-steam-blue hover:underline"
                  >
                    Register here
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    onClick={() => setMode('login')}
                    className="text-steam-blue hover:underline"
                  >
                    Login here
                  </button>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Info */}
        <div className="mt-6 text-center">
          <p className="text-steam-light/50 text-sm">
            After creating your account, you can connect your Steam, Discord, and other gaming platforms
          </p>
        </div>
      </div>
    </div>
  )
}
