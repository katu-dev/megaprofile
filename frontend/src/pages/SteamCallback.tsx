import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { FaSteam } from 'react-icons/fa'
import { XCircle, AlertCircle } from 'lucide-react'

export default function SteamCallback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'cancelled'>('loading')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isMounted = true
    let handled = false
    
    const handleCallback = async () => {
      if (handled) return
      handled = true
      try {
        // Extract Steam ID from OpenID response
        const steamId = searchParams.get('steamid')
        const identity = searchParams.get('openid.identity')
        const error = searchParams.get('openid.error')
        
        // Debug: Log all URL parameters
        console.log('Steam callback URL params:', {
          steamId,
          identity,
          error,
          allParams: Object.fromEntries(searchParams.entries())
        })
        
        if (error) {
          console.error('Steam auth error:', error)
          
          if (!isMounted) return
          
          setStatus('error')
          setErrorMessage(`Steam authentication failed: ${error}`)
          
          setTimeout(() => {
            if (isMounted) navigate('/?error=steam_auth_failed')
          }, 3000)
          return
        }
        
        let extractedSteamId = steamId
        
        if (!extractedSteamId && identity) {
          // Extract Steam ID from identity URL
          // Format: https://steamcommunity.com/openid/id/76561198000000000
          // Prefix "https://steamcommunity.com/openid/id/" is 36 chars
          const prefix = 'https://steamcommunity.com/openid/id/'
          if (identity.startsWith(prefix)) {
            extractedSteamId = identity.substring(prefix.length)
          }
        }

        if (extractedSteamId) {
          console.log('Extracted Steam ID:', extractedSteamId)
          
          // Must be logged in to connect a platform
          const token = localStorage.getItem('auth_token')
          if (!token) {
            if (!isMounted) return
            setStatus('error')
            setErrorMessage('You must be logged in to connect Steam. Please log in first.')
            setTimeout(() => { if (isMounted) navigate('/auth') }, 3000)
            return
          }

          // Call backend platform connect endpoint with auth token
          const api = axios.create({
            baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
            headers: { Authorization: `Bearer ${token}` }
          })
          await api.post('/api/platform/steam/callback', { steamid: extractedSteamId })
          
          if (!isMounted) return
          setStatus('success')
          
          setTimeout(() => {
            if (isMounted) navigate('/my-profile')
          }, 1500)
        } else {
          console.error('Failed to extract Steam ID from URL parameters')
          console.error('This usually means you accessed the callback page directly without going through Steam authentication')
          
          if (!isMounted) return
          
          setStatus('error')
          setErrorMessage('No Steam authentication data found. Please use the "Login with Steam" button to authenticate.')
          
          setTimeout(() => {
            if (isMounted) navigate('/')
          }, 3000)
        }
      } catch (error: any) {
        console.error('Steam callback error:', error)
        
        if (!isMounted) return
        
        setStatus('error')
        
        // Extract detailed error message
        let errorMsg = 'An error occurred during Steam authentication. Please try again.'
        if (error?.response?.data) {
          const data = error.response.data
          
          // Check if it's a Steam API key configuration error
          if (data.error === 'Steam API key not configured' || 
              (data.details && data.details.includes('STEAM_API_KEY'))) {
            errorMsg = 'Steam API key is not configured on the server. Please contact the administrator.'
          } else if (data.details) {
            errorMsg = `${data.error || 'Error'}: ${data.details}`
          } else if (data.error) {
            errorMsg = data.error
          }
        }
        
        setErrorMessage(errorMsg)
        
        setTimeout(() => {
          if (isMounted) navigate('/?error=steam_callback_failed')
        }, 5000)
      }
    }

    handleCallback()
    
    return () => {
      isMounted = false
    }
  }, [])

  return (
    <div className="min-h-screen bg-steam-dark flex items-center justify-center">
      <div className="text-center max-w-md">
        {status === 'loading' && (
          <>
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-steam-blue mx-auto mb-4"></div>
            <p className="text-white text-lg mb-2">Completing Steam authentication...</p>
            <p className="text-steam-light/50 text-sm">Please wait while we connect your account</p>
          </>
        )}
        
        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaSteam className="w-8 h-8 text-white" />
            </div>
            <p className="text-white text-lg mb-2">Successfully connected!</p>
            <p className="text-steam-light/50 text-sm">Redirecting to your profile...</p>
          </>
        )}
        
        {status === 'cancelled' && (
          <>
            <div className="w-16 h-16 bg-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-8 h-8 text-white" />
            </div>
            <p className="text-white text-lg mb-2">Authentication Cancelled</p>
            <p className="text-steam-light/50 text-sm mb-4">{errorMessage}</p>
            <p className="text-steam-light/30 text-xs">Redirecting to home...</p>
          </>
        )}
        
        {status === 'error' && (
          <>
            <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-white" />
            </div>
            <p className="text-white text-lg mb-2">Authentication Error</p>
            <p className="text-steam-light/50 text-sm mb-4">{errorMessage}</p>
            <p className="text-steam-light/30 text-xs">Redirecting to home...</p>
          </>
        )}
      </div>
    </div>
  )
}
