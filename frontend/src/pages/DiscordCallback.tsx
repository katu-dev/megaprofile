import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { FaDiscord } from 'react-icons/fa'
import { XCircle, AlertCircle } from 'lucide-react'

export default function DiscordCallback() {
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
        const code = searchParams.get('code')
        const state = searchParams.get('state')
        const error = searchParams.get('error')
        const errorDescription = searchParams.get('error_description')
        
        if (error) {
          console.error('Discord auth error:', error, errorDescription)
          
          if (!isMounted) return
          
          // Handle specific error cases
          if (error === 'access_denied') {
            setStatus('cancelled')
            setErrorMessage('You cancelled the Discord authorization. Please try again if you want to connect your Discord account.')
          } else {
            setStatus('error')
            setErrorMessage(errorDescription || `Discord authorization failed: ${error}`)
          }
          
          // Redirect after delay
          setTimeout(() => {
            if (isMounted) navigate('/?error=discord_auth_failed')
          }, 3000)
          return
        }
        
        if (!code) {
          console.error('Missing Discord authorization code')
          if (!isMounted) return
          
          setStatus('error')
          setErrorMessage('Missing authorization code. Please try logging in again.')
          
          setTimeout(() => {
            if (isMounted) navigate('/?error=discord_auth_missing_params')
          }, 3000)
          return
        }
        
        // Must be logged in to connect a platform
        const token = localStorage.getItem('auth_token')
        if (!token) {
          if (!isMounted) return
          setStatus('error')
          setErrorMessage('You must be logged in to connect Discord. Please log in first.')
          setTimeout(() => { if (isMounted) navigate('/auth') }, 3000)
          return
        }

        // Call backend platform connect endpoint with auth token
        const api = axios.create({
          baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
          headers: { Authorization: `Bearer ${token}` }
        })
        await api.post('/api/platform/discord/callback', { code, state: state || '' })
        
        if (!isMounted) return
        setStatus('success')
        
        setTimeout(() => {
          if (isMounted) navigate('/my-profile')
        }, 1500)
      } catch (error: any) {
        console.error('Discord callback error:', error)
        
        if (!isMounted) return
        
        setStatus('error')
        const data = error?.response?.data
        const errorMsg = data?.details?.error_description
          || data?.details?.error
          || data?.error
          || 'An error occurred during Discord authentication. Please try again.'
        const redirectUsed = data?.redirect_uri_used ? ` (redirect_uri: ${data.redirect_uri_used})` : ''
        setErrorMessage(errorMsg + redirectUsed)
        console.error('Discord error details:', data)
        
        setTimeout(() => {
          if (isMounted) navigate('/?error=discord_callback_failed')
        }, 3000)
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
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-discord-blue mx-auto mb-4"></div>
            <p className="text-white text-lg mb-2">Completing Discord authentication...</p>
            <p className="text-steam-light/50 text-sm">Please wait while we connect your account</p>
          </>
        )}
        
        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaDiscord className="w-8 h-8 text-white" />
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
            <p className="text-white text-lg mb-2">Authorization Cancelled</p>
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
