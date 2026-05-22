import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

export default function SpotifyCallback() {
  const [params] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    const connected = params.get('connected')
    const error = params.get('error')
    if (connected === 'spotify') {
      navigate('/my-profile?connected=spotify')
    } else if (error) {
      navigate('/my-profile?error=' + error)
    } else {
      navigate('/my-profile')
    }
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500" />
    </div>
  )
}
