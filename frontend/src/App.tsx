import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import ProfilePage from './pages/ProfilePage'
import MyProfilePage from './pages/MyProfilePage'
import SteamCallback from './pages/SteamCallback'
import DiscordCallback from './pages/DiscordCallback'
import SpotifyCallback from './pages/SpotifyCallback'
import AuthPage from './pages/AuthPage'
import UnifiedProfilePage from './pages/UnifiedProfilePage'
import UserProfilePage from './pages/UserProfilePage'

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Auth page (no layout) */}
        <Route path="/auth" element={<AuthPage />} />
        
        {/* Main app with layout */}
        <Route path="/" element={<Layout><HomePage /></Layout>} />
        <Route path="/profile/:steamId" element={<Layout><ProfilePage /></Layout>} />
        <Route path="/my-profile" element={<Layout><UnifiedProfilePage /></Layout>} />
        
        {/* Legacy route for backward compatibility */}
        <Route path="/my-profile-old" element={<Layout><MyProfilePage /></Layout>} />
        
        {/* Public user profiles */}
        <Route path="/u/:username" element={<Layout><UserProfilePage /></Layout>} />
        
        {/* OAuth callbacks */}
        <Route path="/auth/steam/callback" element={<SteamCallback />} />
        <Route path="/auth/discord/callback" element={<DiscordCallback />} />
        <Route path="/connect/steam/callback" element={<SteamCallback />} />
        <Route path="/connect/discord/callback" element={<DiscordCallback />} />
        <Route path="/auth/spotify/callback" element={<SpotifyCallback />} />
      </Routes>
    </AuthProvider>
  )
}

export default App
