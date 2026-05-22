import { FaDiscord, FaExternalLinkAlt } from 'react-icons/fa'
import { X } from 'lucide-react'

interface DiscordSetupGuideProps {
  onClose: () => void
}

export default function DiscordSetupGuide({ onClose }: DiscordSetupGuideProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-steam-dark rounded-xl border border-steam-gray max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <FaDiscord className="w-6 h-6 text-discord-blue" />
              <h2 className="text-xl font-bold text-white">Discord OAuth Setup</h2>
            </div>
            <button
              onClick={onClose}
              className="text-steam-light/50 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-6">
            <div className="bg-discord-blue/10 border border-discord-blue/30 rounded-lg p-4">
              <p className="text-discord-blue font-medium mb-2">
                Discord authentication requires proper OAuth configuration.
              </p>
              <p className="text-steam-light/70 text-sm">
                Follow these steps to set up Discord OAuth for your application.
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white">Setup Instructions:</h3>
              
              <div className="space-y-3">
                <div className="flex gap-3">
                  <div className="w-8 h-8 bg-discord-blue rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    1
                  </div>
                  <div>
                    <p className="text-white font-medium">Go to Discord Developer Portal</p>
                    <a 
                      href="https://discord.com/developers/applications" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-discord-blue hover:text-discord-blue/80 text-sm flex items-center gap-1 mt-1 inline-block"
                    >
                      https://discord.com/developers/applications
                      <FaExternalLinkAlt className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-8 h-8 bg-discord-blue rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    2
                  </div>
                  <div>
                    <p className="text-white font-medium">Create a New Application</p>
                    <p className="text-steam-light/70 text-sm">
                      Click "New Application" and give it a name (e.g., "MegaProfile")
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-8 h-8 bg-discord-blue rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    3
                  </div>
                  <div>
                    <p className="text-white font-medium">Configure OAuth2</p>
                    <p className="text-steam-light/70 text-sm">
                      Go to "OAuth2" → "General" section in your application settings
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-8 h-8 bg-discord-blue rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    4
                  </div>
                  <div>
                    <p className="text-white font-medium">Add Redirect URI</p>
                    <p className="text-steam-light/70 text-sm mb-2">
                      Add this redirect URI to your OAuth2 settings:
                    </p>
                    <code className="bg-steam-gray px-3 py-2 rounded text-discord-blue text-sm block">
                      http://localhost:5173/auth/discord/callback
                    </code>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-8 h-8 bg-discord-blue rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    5
                  </div>
                  <div>
                    <p className="text-white font-medium">Copy Credentials</p>
                    <p className="text-steam-light/70 text-sm mb-2">
                      Copy your Client ID and Client Secret from the OAuth2 section
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-8 h-8 bg-discord-blue rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    6
                  </div>
                  <div>
                    <p className="text-white font-medium">Update Environment Variables</p>
                    <p className="text-steam-light/70 text-sm mb-2">
                      Add these to your .env file:
                    </p>
                    <div className="bg-steam-gray p-3 rounded text-sm font-mono">
                      <div className="text-discord-blue">DISCORD_CLIENT_ID=your_client_id_here</div>
                      <div className="text-discord-blue">DISCORD_CLIENT_SECRET=your_client_secret_here</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-green-600/10 border border-green-600/30 rounded-lg p-4">
              <p className="text-green-400 font-medium mb-1">After Setup:</p>
              <p className="text-steam-light/70 text-sm">
                Restart the backend server and the Discord login button will work properly.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 bg-steam-gray hover:bg-steam-gray/70 text-white rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
