import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { FaSteam, FaDiscord } from 'react-icons/fa'
import { Link2, Plus, Trash2, RefreshCw, User, LogOut, ExternalLink } from 'lucide-react'
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
})

function SimpleCard({
  label, color, accentColor, icon, connection, onDisconnect,
  error, loading, onConnect, hint, children
}: {
  platform?: string; label: string; color: string; accentColor: string
  icon: ReactNode; connection: any; onDisconnect: () => void
  error: string; loading: boolean; onConnect: () => void; hint: string
  children: ReactNode
}) {
  return (
    <div className={`border rounded-lg p-4 ${connection ? color : 'border-steam-light/10'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${connection ? color : 'border-steam-light/10'}`}>{icon}</div>
          <div>
            <h3 className="text-white font-medium">{label}</h3>
            {connection && <p className="text-sm text-steam-light/70">{connection.platform_username}</p>}
          </div>
        </div>
        {connection && (
          <button onClick={onDisconnect} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
      {connection ? (
        <div className="text-xs text-steam-light/50">Connected {new Date(connection.last_sync_at).toLocaleDateString()}</div>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-2">
            {children}
            <button onClick={onConnect} disabled={loading}
              className={`flex items-center gap-1 px-3 py-1.5 bg-steam-blue hover:bg-blue-600 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 border ${accentColor}`}>
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Connect
            </button>
          </div>
          {error && <p className="text-red-400 text-xs">{error}</p>}
          <p className="text-steam-light/40 text-xs">{hint}</p>
        </div>
      )}
    </div>
  )
}

interface User {
  id: number
  email: string
  username: string
  display_name: string
  bio: string
  avatar_url: string
  profile_slug: string
  connections: PlatformConnection[]
}

interface PlatformConnection {
  id: number
  platform: string
  platform_user_id: string
  platform_username: string
  profile_data: any
  last_sync_at: string
  is_active: boolean
}

export default function UnifiedProfilePage() {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState<string | null>(null)
  const [bsTag, setBsTag] = useState('')
  const [bsError, setBsError] = useState('')
  const [bsLoading, setBsLoading] = useState(false)
  const [valName, setValName] = useState('')
  const [valTag, setValTag] = useState('')
  const [valRegion, setValRegion] = useState('eu')
  const [valError, setValError] = useState('')
  const [valLoading, setValLoading] = useState(false)
  const [lolName, setLolName] = useState('')
  const [lolTag, setLolTag] = useState('')
  const [lolRegion, setLolRegion] = useState('euw')
  const [lolError, setLolError] = useState('')
  const [lolLoading, setLolLoading] = useState(false)
  const [chessUser, setChessUser] = useState('')
  const [chessError, setChessError] = useState('')
  const [chessLoading, setChessLoading] = useState(false)
  const [githubUser, setGithubUser] = useState('')
  const [githubError, setGithubError] = useState('')
  const [githubLoading, setGithubLoading] = useState(false)
  const [osuUser, setOsuUser] = useState('')
  const [osuMode, setOsuMode] = useState('osu')
  const [osuError, setOsuError] = useState('')
  const [osuLoading, setOsuLoading] = useState(false)
  const [mcUser, setMcUser] = useState('')
  const [mcError, setMcError] = useState('')
  const [mcLoading, setMcLoading] = useState(false)
  const [lbUser, setLbUser] = useState('')
  const [lbError, setLbError] = useState('')
  const [lbLoading, setLbLoading] = useState(false)

  useEffect(() => {
    fetchUserData()
  }, [])

  const fetchUserData = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      if (!token) {
        navigate('/auth')
        return
      }

      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      const response = await api.get('/api/user/me')
      setUser(response.data)
    } catch (error) {
      console.error('Failed to fetch user data:', error)
      navigate('/auth')
    } finally {
      setLoading(false)
    }
  }

  const connectPlatform = async (platform: string) => {
    try {
      setConnecting(platform)
      const token = localStorage.getItem('auth_token')
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`

      const response = await api.get(`/api/platform/${platform}/connect`)
      
      // Redirect to platform OAuth
      window.location.href = response.data.auth_url
    } catch (error: any) {
      console.error(`Failed to connect ${platform}:`, error)
      alert(error.response?.data?.error || `Failed to connect ${platform}`)
      setConnecting(null)
    }
  }

  const disconnectPlatform = async (connectionId: number) => {
    if (!confirm('Are you sure you want to disconnect this platform?')) {
      return
    }

    try {
      const token = localStorage.getItem('auth_token')
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`

      await api.delete(`/api/user/connections/${connectionId}`)
      
      // Refresh user data
      fetchUserData()
    } catch (error) {
      console.error('Failed to disconnect platform:', error)
      alert('Failed to disconnect platform')
    }
  }

  const logout = () => {
    localStorage.removeItem('auth_token')
    navigate('/auth')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-steam-blue"></div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const steamConnection = user.connections?.find(c => c.platform === 'steam' && c.is_active)
  const discordConnection = user.connections?.find(c => c.platform === 'discord' && c.is_active)
  const bsConnection = user.connections?.find(c => c.platform === 'brawlstars' && c.is_active)
  const valConnection = user.connections?.find(c => c.platform === 'valorant' && c.is_active)
  const lolConnection        = user.connections?.find(c => c.platform === 'lol' && c.is_active)
  const chessConnection      = user.connections?.find(c => c.platform === 'chess' && c.is_active)
  const githubConnection     = user.connections?.find(c => c.platform === 'github' && c.is_active)
  const osuConnection        = user.connections?.find(c => c.platform === 'osu' && c.is_active)
  const spotifyConnection    = user.connections?.find(c => c.platform === 'spotify' && c.is_active)
  const minecraftConnection  = user.connections?.find(c => c.platform === 'minecraft' && c.is_active)
  const letterboxdConnection = user.connections?.find(c => c.platform === 'letterboxd' && c.is_active)

  const makeSimpleConnector = (
    platform: string,
    username: string,
    setUser: (v: string) => void,
    setError: (v: string) => void,
    setLoading: (v: boolean) => void,
    body: Record<string, string>
  ) => async () => {
    if (!username.trim()) return
    setLoading(true); setError('')
    try {
      const token = localStorage.getItem('auth_token')
      await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/${platform}/connect`,
        body,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setUser('')
      fetchUserData()
    } catch (err: any) {
      setError(err.response?.data?.error || `Failed to connect ${platform}`)
    } finally { setLoading(false) }
  }

  const makeDisconnector = (platform: string) => async () => {
    if (!confirm(`Disconnect ${platform}?`)) return
    try {
      const token = localStorage.getItem('auth_token')
      await axios.delete(
        `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/${platform}/disconnect`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      fetchUserData()
    } catch {}
  }

  const connectChess      = makeSimpleConnector('chess', chessUser, setChessUser, setChessError, setChessLoading, { username: chessUser.trim() })
  const disconnectChess   = makeDisconnector('chess')
  const connectGitHub     = makeSimpleConnector('github', githubUser, setGithubUser, setGithubError, setGithubLoading, { username: githubUser.trim() })
  const disconnectGitHub  = makeDisconnector('github')
  const connectOsu        = makeSimpleConnector('osu', osuUser, setOsuUser, setOsuError, setOsuLoading, { username: osuUser.trim(), mode: osuMode })
  const disconnectOsu     = makeDisconnector('osu')
  const connectMinecraft  = makeSimpleConnector('minecraft', mcUser, setMcUser, setMcError, setMcLoading, { username: mcUser.trim() })
  const disconnectMinecraft = makeDisconnector('minecraft')
  const connectLetterboxd = makeSimpleConnector('letterboxd', lbUser, setLbUser, setLbError, setLbLoading, { username: lbUser.trim() })
  const disconnectLetterboxd = makeDisconnector('letterboxd')
  const disconnectSpotify = makeDisconnector('spotify')

  const connectSpotify = async () => {
    const token = localStorage.getItem('auth_token')
    const resp = await axios.get(
      `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/spotify/auth?state=${token}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    window.location.href = resp.data.url
  }

  const connectLoL = async () => {
    if (!lolName.trim() || !lolTag.trim()) return
    setLolLoading(true)
    setLolError('')
    try {
      const token = localStorage.getItem('auth_token')
      await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/lol/connect`,
        { game_name: lolName.trim(), tag_line: lolTag.trim(), region: lolRegion },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setLolName('')
      setLolTag('')
      fetchUserData()
    } catch (err: any) {
      setLolError(err.response?.data?.error || 'Failed to connect League of Legends')
    } finally {
      setLolLoading(false)
    }
  }

  const disconnectLoL = async () => {
    if (!confirm('Disconnect League of Legends?')) return
    try {
      const token = localStorage.getItem('auth_token')
      await axios.delete(
        `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/lol/disconnect`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      fetchUserData()
    } catch {}
  }

  const connectValorant = async () => {
    if (!valName.trim() || !valTag.trim()) return
    setValLoading(true)
    setValError('')
    try {
      const token = localStorage.getItem('auth_token')
      await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/valorant/connect`,
        { game_name: valName.trim(), tag_line: valTag.trim(), region: valRegion },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setValName('')
      setValTag('')
      fetchUserData()
    } catch (err: any) {
      setValError(err.response?.data?.error || 'Failed to connect Valorant')
    } finally {
      setValLoading(false)
    }
  }

  const disconnectValorant = async () => {
    if (!confirm('Disconnect Valorant?')) return
    try {
      const token = localStorage.getItem('auth_token')
      await axios.delete(
        `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/valorant/disconnect`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      fetchUserData()
    } catch {}
  }

  const connectBrawlStars = async () => {
    if (!bsTag.trim()) return
    setBsLoading(true)
    setBsError('')
    try {
      const token = localStorage.getItem('auth_token')
      await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/brawlstars/connect`,
        { tag: bsTag.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setBsTag('')
      fetchUserData()
    } catch (err: any) {
      setBsError(err.response?.data?.error || 'Failed to connect Brawl Stars')
    } finally {
      setBsLoading(false)
    }
  }

  const disconnectBrawlStars = async () => {
    if (!confirm('Disconnect Brawl Stars?')) return
    try {
      const token = localStorage.getItem('auth_token')
      await axios.delete(
        `${import.meta.env.VITE_API_URL || 'http://localhost:8080'}/api/brawlstars/disconnect`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      fetchUserData()
    } catch {}
  }

  return (
    <div className="min-h-screen bg-steam-dark">
      {/* Header */}
      <div className="bg-steam-gray border-b border-steam-light/10">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-steam-blue to-purple-600 flex items-center justify-center text-white text-2xl font-bold">
                {user.username[0].toUpperCase()}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">{user.display_name || user.username}</h1>
                <p className="text-steam-light/70">@{user.username}</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Profile Info */}
        <div className="bg-steam-gray rounded-lg border border-steam-light/10 p-6 mb-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <User className="w-5 h-5" />
            Profile Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-steam-light/70">Email</label>
              <p className="text-white">{user.email}</p>
            </div>
            <div>
              <label className="text-sm text-steam-light/70">Username</label>
              <p className="text-white">{user.username}</p>
            </div>
            {user.bio && (
              <div className="md:col-span-2">
                <label className="text-sm text-steam-light/70">Bio</label>
                <p className="text-white">{user.bio}</p>
              </div>
            )}
          </div>
        </div>

        {/* Connected Platforms */}
        <div className="bg-steam-gray rounded-lg border border-steam-light/10 p-6 mb-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <Link2 className="w-5 h-5" />
            Connected Platforms
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Steam */}
            <div className={`border rounded-lg p-4 ${steamConnection ? 'border-steam-blue/30 bg-steam-blue/5' : 'border-steam-light/10'}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-steam-blue rounded-lg flex items-center justify-center text-white">
                    <FaSteam className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium">Steam</h3>
                    {steamConnection && (
                      <p className="text-sm text-steam-light/70">{steamConnection.platform_username}</p>
                    )}
                  </div>
                </div>
                {steamConnection ? (
                  <button
                    onClick={() => disconnectPlatform(steamConnection.id)}
                    className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    title="Disconnect"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => connectPlatform('steam')}
                    disabled={connecting === 'steam'}
                    className="flex items-center gap-2 px-3 py-1.5 bg-steam-blue hover:bg-blue-600 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
                  >
                    {connecting === 'steam' ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    Connect
                  </button>
                )}
              </div>
              {steamConnection && (
                <div className="text-xs text-steam-light/50">
                  Connected {new Date(steamConnection.last_sync_at).toLocaleDateString()}
                </div>
              )}
            </div>

            {/* Discord */}
            <div className={`border rounded-lg p-4 ${discordConnection ? 'border-discord-blue/30 bg-discord-blue/5' : 'border-steam-light/10'}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-discord-blue rounded-lg flex items-center justify-center text-white">
                    <FaDiscord className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium">Discord</h3>
                    {discordConnection && (
                      <p className="text-sm text-steam-light/70">{discordConnection.platform_username}</p>
                    )}
                  </div>
                </div>
                {discordConnection ? (
                  <button
                    onClick={() => disconnectPlatform(discordConnection.id)}
                    className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    title="Disconnect"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => connectPlatform('discord')}
                    disabled={connecting === 'discord'}
                    className="flex items-center gap-2 px-3 py-1.5 bg-discord-blue hover:bg-indigo-600 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
                  >
                    {connecting === 'discord' ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    Connect
                  </button>
                )}
              </div>
              {discordConnection && (
                <div className="text-xs text-steam-light/50">
                  Connected {new Date(discordConnection.last_sync_at).toLocaleDateString()}
                </div>
              )}
            </div>
            {/* Valorant */}
            <div className={`border rounded-lg p-4 ${valConnection ? 'border-red-500/30 bg-red-500/5' : 'border-steam-light/10'}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center text-white font-bold text-xs">
                    VAL
                  </div>
                  <div>
                    <h3 className="text-white font-medium">Valorant</h3>
                    {valConnection && (
                      <p className="text-sm text-steam-light/70">{valConnection.platform_username}</p>
                    )}
                  </div>
                </div>
                {valConnection && (
                  <button onClick={disconnectValorant} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors" title="Disconnect">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              {valConnection ? (
                <div className="text-xs text-steam-light/50">Connected {new Date(valConnection.last_sync_at).toLocaleDateString()}</div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={valName}
                      onChange={e => { setValName(e.target.value); setValError('') }}
                      placeholder="GameName"
                      className="flex-1 px-3 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm placeholder-steam-light/30 focus:outline-none focus:border-red-500/50"
                    />
                    <span className="text-steam-light/50 flex items-center">#</span>
                    <input
                      type="text"
                      value={valTag}
                      onChange={e => { setValTag(e.target.value); setValError('') }}
                      onKeyDown={e => e.key === 'Enter' && connectValorant()}
                      placeholder="EUW"
                      className="w-20 px-3 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm placeholder-steam-light/30 focus:outline-none focus:border-red-500/50"
                    />
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={valRegion}
                      onChange={e => setValRegion(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm focus:outline-none focus:border-red-500/50"
                    >
                      <option value="eu">EU</option>
                      <option value="na">NA</option>
                      <option value="ap">AP</option>
                      <option value="kr">KR</option>
                      <option value="br">BR</option>
                      <option value="latam">LATAM</option>
                    </select>
                    <button
                      onClick={connectValorant}
                      disabled={valLoading || !valName.trim() || !valTag.trim()}
                      className="flex items-center gap-1 px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
                    >
                      {valLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                      Connect
                    </button>
                  </div>
                  {valError && <p className="text-red-400 text-xs">{valError}</p>}
                  <p className="text-steam-light/40 text-xs">Your Riot ID: GameName#TAG (e.g. katuyo#EUW)</p>
                </div>
              )}
            </div>

            {/* League of Legends */}
            <div className={`border rounded-lg p-4 ${lolConnection ? 'border-blue-400/30 bg-blue-400/5' : 'border-steam-light/10'}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xs">
                    LoL
                  </div>
                  <div>
                    <h3 className="text-white font-medium">League of Legends</h3>
                    {lolConnection && (
                      <p className="text-sm text-steam-light/70">{lolConnection.platform_username}</p>
                    )}
                  </div>
                </div>
                {lolConnection && (
                  <button onClick={disconnectLoL} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors" title="Disconnect">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              {lolConnection ? (
                <div className="text-xs text-steam-light/50">Connected {new Date(lolConnection.last_sync_at).toLocaleDateString()}</div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input type="text" value={lolName} onChange={e => { setLolName(e.target.value); setLolError('') }} placeholder="SummonerName"
                      className="flex-1 px-3 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm placeholder-steam-light/30 focus:outline-none focus:border-blue-400/50" />
                    <span className="text-steam-light/50 flex items-center">#</span>
                    <input type="text" value={lolTag} onChange={e => { setLolTag(e.target.value); setLolError('') }}
                      onKeyDown={e => e.key === 'Enter' && connectLoL()} placeholder="EUW"
                      className="w-20 px-3 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm placeholder-steam-light/30 focus:outline-none focus:border-blue-400/50" />
                  </div>
                  <div className="flex gap-2">
                    <select value={lolRegion} onChange={e => setLolRegion(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm focus:outline-none focus:border-blue-400/50">
                      <option value="euw">EUW</option>
                      <option value="eune">EUNE</option>
                      <option value="na">NA</option>
                      <option value="kr">KR</option>
                      <option value="br">BR</option>
                      <option value="tr">TR</option>
                      <option value="jp">JP</option>
                      <option value="oce">OCE</option>
                    </select>
                    <button onClick={connectLoL} disabled={lolLoading || !lolName.trim() || !lolTag.trim()}
                      className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50">
                      {lolLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                      Connect
                    </button>
                  </div>
                  {lolError && <p className="text-red-400 text-xs">{lolError}</p>}
                  <p className="text-steam-light/40 text-xs">Your Riot ID: SummonerName#TAG (e.g. Faker#KR1)</p>
                </div>
              )}
            </div>

            {/* Chess.com */}
            <SimpleCard
              platform="chess" label="Chess.com" color="border-amber-700/30 bg-amber-700/5" accentColor="border-amber-700/50"
              icon={<span className="font-black text-amber-600 text-base">♟</span>}
              connection={chessConnection} onDisconnect={disconnectChess}
              error={chessError} loading={chessLoading}
              onConnect={connectChess}
              hint="Your Chess.com username"
            >
              <input type="text" value={chessUser} onChange={e => { setChessUser(e.target.value); setChessError('') }}
                onKeyDown={e => e.key === 'Enter' && connectChess()}
                placeholder="MagnusCarlsen"
                className="flex-1 px-3 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm placeholder-steam-light/30 focus:outline-none focus:border-amber-700/50" />
            </SimpleCard>

            {/* GitHub */}
            <SimpleCard
              platform="github" label="GitHub" color="border-purple-500/30 bg-purple-500/5" accentColor="border-purple-500/50"
              icon={<span className="font-black text-purple-400 text-sm">GH</span>}
              connection={githubConnection} onDisconnect={disconnectGitHub}
              error={githubError} loading={githubLoading}
              onConnect={connectGitHub}
              hint="Your GitHub username"
            >
              <input type="text" value={githubUser} onChange={e => { setGithubUser(e.target.value); setGithubError('') }}
                onKeyDown={e => e.key === 'Enter' && connectGitHub()}
                placeholder="torvalds"
                className="flex-1 px-3 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm placeholder-steam-light/30 focus:outline-none focus:border-purple-500/50" />
            </SimpleCard>

            {/* osu! */}
            <SimpleCard
              platform="osu" label="osu!" color="border-pink-500/30 bg-pink-500/5" accentColor="border-pink-500/50"
              icon={<span className="font-black text-pink-400 text-base">osu!</span>}
              connection={osuConnection} onDisconnect={disconnectOsu}
              error={osuError} loading={osuLoading}
              onConnect={connectOsu}
              hint="Your osu! username"
            >
              <input type="text" value={osuUser} onChange={e => { setOsuUser(e.target.value); setOsuError('') }}
                onKeyDown={e => e.key === 'Enter' && connectOsu()}
                placeholder="peppy"
                className="flex-1 px-3 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm placeholder-steam-light/30 focus:outline-none focus:border-pink-500/50" />
              <select value={osuMode} onChange={e => setOsuMode(e.target.value)}
                className="w-24 px-2 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm focus:outline-none">
                <option value="osu">osu!</option>
                <option value="taiko">Taiko</option>
                <option value="fruits">Catch</option>
                <option value="mania">Mania</option>
              </select>
            </SimpleCard>

            {/* Spotify */}
            <div className={`border rounded-lg p-4 ${spotifyConnection ? 'border-green-500/30 bg-green-500/5' : 'border-steam-light/10'}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
                    <span className="text-white font-black text-sm">♫</span>
                  </div>
                  <div>
                    <h3 className="text-white font-medium">Spotify</h3>
                    {spotifyConnection && <p className="text-sm text-steam-light/70">{spotifyConnection.platform_username}</p>}
                  </div>
                </div>
                {spotifyConnection && (
                  <button onClick={disconnectSpotify} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                )}
              </div>
              {spotifyConnection ? (
                <div className="text-xs text-steam-light/50">Connected {new Date(spotifyConnection.last_sync_at).toLocaleDateString()}</div>
              ) : (
                <div className="space-y-2">
                  <button onClick={connectSpotify}
                    className="flex items-center gap-2 w-full justify-center px-3 py-2 bg-green-600 hover:bg-green-500 text-white text-sm font-medium rounded-lg transition-colors">
                    <Plus className="w-4 h-4" /> Connect with Spotify
                  </button>
                  <p className="text-steam-light/40 text-xs">Redirects to Spotify OAuth</p>
                </div>
              )}
            </div>

            {/* Minecraft */}
            <SimpleCard
              platform="minecraft" label="Minecraft" color="border-green-700/30 bg-green-700/5" accentColor="border-green-700/50"
              icon={<span className="font-black text-green-600 text-sm">MC</span>}
              connection={minecraftConnection} onDisconnect={disconnectMinecraft}
              error={mcError} loading={mcLoading}
              onConnect={connectMinecraft}
              hint="Your Minecraft Java username"
            >
              <input type="text" value={mcUser} onChange={e => { setMcUser(e.target.value); setMcError('') }}
                onKeyDown={e => e.key === 'Enter' && connectMinecraft()}
                placeholder="Notch"
                className="flex-1 px-3 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm placeholder-steam-light/30 focus:outline-none focus:border-green-700/50" />
            </SimpleCard>

            {/* Letterboxd */}
            <SimpleCard
              platform="letterboxd" label="Letterboxd" color="border-orange-500/30 bg-orange-500/5" accentColor="border-orange-500/50"
              icon={<span className="font-black text-orange-400 text-sm">LB</span>}
              connection={letterboxdConnection} onDisconnect={disconnectLetterboxd}
              error={lbError} loading={lbLoading}
              onConnect={connectLetterboxd}
              hint="Your Letterboxd username"
            >
              <input type="text" value={lbUser} onChange={e => { setLbUser(e.target.value); setLbError('') }}
                onKeyDown={e => e.key === 'Enter' && connectLetterboxd()}
                placeholder="scorsese"
                className="flex-1 px-3 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm placeholder-steam-light/30 focus:outline-none focus:border-orange-500/50" />
            </SimpleCard>

            {/* Brawl Stars */}
            <div className={`border rounded-lg p-4 ${bsConnection ? 'border-yellow-500/30 bg-yellow-500/5' : 'border-steam-light/10'}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center text-white font-bold text-lg">
                    BS
                  </div>
                  <div>
                    <h3 className="text-white font-medium">Brawl Stars</h3>
                    {bsConnection && (
                      <p className="text-sm text-steam-light/70">{bsConnection.platform_username} · {bsConnection.platform_user_id}</p>
                    )}
                  </div>
                </div>
                {bsConnection && (
                  <button
                    onClick={disconnectBrawlStars}
                    className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                    title="Disconnect"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              {bsConnection ? (
                <div className="text-xs text-steam-light/50">
                  Connected {new Date(bsConnection.last_sync_at).toLocaleDateString()}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={bsTag}
                      onChange={e => { setBsTag(e.target.value); setBsError('') }}
                      onKeyDown={e => e.key === 'Enter' && connectBrawlStars()}
                      placeholder="#2PP (player tag)"
                      className="flex-1 px-3 py-1.5 bg-steam-dark border border-steam-light/20 rounded-lg text-white text-sm placeholder-steam-light/30 focus:outline-none focus:border-yellow-500/50"
                    />
                    <button
                      onClick={connectBrawlStars}
                      disabled={bsLoading || !bsTag.trim()}
                      className="flex items-center gap-1 px-3 py-1.5 bg-yellow-500 hover:bg-yellow-400 text-black text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
                    >
                      {bsLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                      Connect
                    </button>
                  </div>
                  {bsError && <p className="text-red-400 text-xs">{bsError}</p>}
                  <p className="text-steam-light/40 text-xs">Find your tag in-game: Profile → share icon</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Public profile link */}
        <div className="bg-steam-gray rounded-lg border border-steam-light/10 p-4 mb-6 flex items-center justify-between">
          <div>
            <p className="text-white font-medium">Your public profile</p>
            <p className="text-steam-light/50 text-sm">megaprofile.app/u/{user.username}</p>
          </div>
          <Link
            to={`/u/${user.username}`}
            className="flex items-center gap-2 px-4 py-2 bg-steam-blue hover:bg-blue-600 text-white text-sm rounded-lg transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            View Profile
          </Link>
        </div>

        {/* Platform Data Preview */}
        {(steamConnection || discordConnection) && (
          <div className="bg-steam-gray rounded-lg border border-steam-light/10 p-6">
            <h2 className="text-xl font-bold text-white mb-4">Platform Data</h2>
            <div className="space-y-4">
              {steamConnection && (
                <div>
                  <h3 className="text-lg font-medium text-white mb-2 flex items-center gap-2">
                    <FaSteam className="w-5 h-5 text-steam-blue" />
                    Steam Profile
                  </h3>
                  <div className="bg-steam-dark rounded-lg p-4">
                    <p className="text-steam-light/70 text-sm">
                      Steam profile data synced. View full profile details coming soon!
                    </p>
                  </div>
                </div>
              )}
              {discordConnection && (
                <div>
                  <h3 className="text-lg font-medium text-white mb-2 flex items-center gap-2">
                    <FaDiscord className="w-5 h-5 text-discord-blue" />
                    Discord Profile
                  </h3>
                  <div className="bg-steam-dark rounded-lg p-4">
                    <p className="text-steam-light/70 text-sm">
                      Discord profile data synced. View full profile details coming soon!
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
