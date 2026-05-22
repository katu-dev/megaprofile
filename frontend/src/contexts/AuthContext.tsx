import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { steamApi, setAuthToken, removeAuthToken } from '../api/steam'
import DiscordSetupGuide from '../components/DiscordSetupGuide'
import SteamSetupGuide from '../components/SteamSetupGuide'

interface User {
  id: number
  email: string
  steam_id?: string
  discord_id?: string
  display_name?: string
  steam_name?: string
  discord_username?: string
  discord_global_name?: string
  steam_avatar?: string
  discord_avatar?: string
  discord_banner?: string
  discord_avatar_decoration?: string
  discord_premium_type?: number
  discord_public_flags?: number
  steam_level?: number
  discord_verified?: boolean
  created_at?: string
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  hasSteamLinked: boolean
  hasDiscordLinked: boolean
  loginWithSteam: () => Promise<void>
  loginWithDiscord: () => Promise<void>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showDiscordSetup, setShowDiscordSetup] = useState(false)
  const [showSteamSetup, setShowSteamSetup] = useState(false)

  const isAuthenticated = !!user
  const hasSteamLinked = !!user?.steam_id
  const hasDiscordLinked = !!user?.discord_id

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('auth_token')
      if (!token) {
        setIsLoading(false)
        return
      }

      setAuthToken(token)
      const response = await steamApi.getCurrentUser()
      setUser(response)
    } catch (error) {
      console.error('Auth check failed:', error)
      localStorage.removeItem('auth_token')
      removeAuthToken()
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }

  const loginWithSteam = async () => {
    try {
      const response = await steamApi.getSteamAuthUrl()
      
      // Redirect to Steam login (simpler approach for Steam OpenID)
      window.location.href = response.auth_url
    } catch (error) {
      console.error('Steam login failed:', error)
      throw error
    }
  }

  
  const loginWithDiscord = async () => {
    try {
      const response = await steamApi.getDiscordAuthUrl()
      
      // Check if Discord OAuth is configured
      if (response.error || !response.auth_url) {
        // Show setup guide modal
        setShowDiscordSetup(true)
        return
      }
      
      // Redirect to Discord login (simpler approach for Discord OAuth)
      window.location.href = response.auth_url
    } catch (error) {
      console.error('Discord login failed:', error)
      setShowDiscordSetup(true)
    }
  }

  
  const refreshUser = async () => {
    await checkAuth()
  }

  const logout = async () => {
    try {
      await steamApi.logout()
    } catch (error) {
      console.error('Logout failed:', error)
    } finally {
      localStorage.removeItem('auth_token')
      removeAuthToken()
      setUser(null)
    }
  }

  useEffect(() => {
    checkAuth()
  }, [])

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated,
    hasSteamLinked,
    hasDiscordLinked,
    loginWithSteam,
    loginWithDiscord,
    logout,
    checkAuth,
    refreshUser,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
      {showDiscordSetup && (
        <DiscordSetupGuide onClose={() => setShowDiscordSetup(false)} />
      )}
      {showSteamSetup && (
        <SteamSetupGuide onClose={() => setShowSteamSetup(false)} />
      )}
    </AuthContext.Provider>
  )
}
