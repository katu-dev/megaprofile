import { X, ExternalLink } from 'lucide-react'
import { FaSteam } from 'react-icons/fa'

interface SteamSetupGuideProps {
  onClose: () => void
}

export default function SteamSetupGuide({ onClose }: SteamSetupGuideProps) {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-steam-gray rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-steam-gray border-b border-steam-light/10 p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-steam-blue rounded-lg flex items-center justify-center">
              <FaSteam className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-bold text-white">Steam API Setup Required</h2>
          </div>
          <button
            onClick={onClose}
            className="text-steam-light hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
            <p className="text-yellow-200 text-sm">
              Steam authentication requires a Steam Web API Key to be configured on the backend.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">Setup Instructions</h3>
            
            <div className="space-y-3">
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-steam-blue rounded-full flex items-center justify-center text-white text-sm font-bold">
                  1
                </div>
                <div className="flex-1">
                  <p className="text-steam-light">
                    Go to the Steam Web API Key page
                  </p>
                  <a
                    href="https://steamcommunity.com/dev/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 mt-2 px-4 py-2 bg-steam-blue hover:bg-blue-600 text-white rounded-md transition-colors text-sm"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Open Steam API Key Page
                  </a>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-steam-blue rounded-full flex items-center justify-center text-white text-sm font-bold">
                  2
                </div>
                <div className="flex-1">
                  <p className="text-steam-light">
                    Log in with your Steam account and register for a Web API Key
                  </p>
                  <p className="text-steam-light/60 text-sm mt-1">
                    Domain Name: <code className="bg-steam-dark px-2 py-0.5 rounded">localhost</code> (or your domain)
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-steam-blue rounded-full flex items-center justify-center text-white text-sm font-bold">
                  3
                </div>
                <div className="flex-1">
                  <p className="text-steam-light">
                    Copy your API Key
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-steam-blue rounded-full flex items-center justify-center text-white text-sm font-bold">
                  4
                </div>
                <div className="flex-1">
                  <p className="text-steam-light mb-2">
                    Add it to your backend <code className="bg-steam-dark px-2 py-0.5 rounded">.env</code> file
                  </p>
                  <div className="bg-steam-dark rounded-md p-3 font-mono text-sm text-green-400">
                    STEAM_API_KEY=your_api_key_here
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-steam-blue rounded-full flex items-center justify-center text-white text-sm font-bold">
                  5
                </div>
                <div className="flex-1">
                  <p className="text-steam-light">
                    Restart your backend server
                  </p>
                  <div className="bg-steam-dark rounded-md p-3 font-mono text-sm text-blue-400 mt-2">
                    docker-compose restart api
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-steam-dark/50 rounded-lg p-4 border border-steam-light/10">
            <h4 className="text-white font-semibold mb-2">Need Help?</h4>
            <p className="text-steam-light/70 text-sm">
              If you're having trouble, check the backend logs for more details or refer to the{' '}
              <a
                href="https://steamcommunity.com/dev"
                target="_blank"
                rel="noopener noreferrer"
                className="text-steam-blue hover:underline"
              >
                Steam Web API Documentation
              </a>
            </p>
          </div>

          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-steam-blue hover:bg-blue-600 text-white rounded-lg transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
