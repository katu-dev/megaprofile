import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'

export default function SteamIdInput() {
  const [steamId, setSteamId] = useState('')
  const navigate = useNavigate()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (steamId.trim()) {
      navigate(`/profile/${steamId.trim()}`)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md mx-auto">
      <div className="relative">
        <input
          type="text"
          value={steamId}
          onChange={(e) => setSteamId(e.target.value)}
          placeholder="Enter Steam ID, Custom URL, or Steam64 ID..."
          className="w-full px-4 py-3 pr-12 bg-steam-dark border border-steam-gray rounded-lg text-white placeholder-steam-light/50 focus:outline-none focus:border-steam-blue focus:ring-1 focus:ring-steam-blue"
        />
        <button
          type="submit"
          disabled={!steamId.trim()}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-steam-blue hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Search className="w-5 h-5" />
        </button>
      </div>
      <p className="mt-2 text-xs text-steam-light/50">
        Examples: 76561198000000000, gabelogannewell, or custom URL name
      </p>
    </form>
  )
}
