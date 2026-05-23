import React from 'react'

interface MinecraftData {
  skin_url?: string
  uuid: string
  capes?: Array<{
    id: string
    url: string
    alias?: string
  }>
}

interface MinecraftModuleProps {
  username: string
  profileData: string
}

function parseProfileData(raw: string): any {
  try { return typeof raw === 'string' ? JSON.parse(raw) : raw } catch { return null }
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-3 mt-5 first:mt-0">
      <span className="text-text-disabled text-xs uppercase tracking-widest font-bold">{children}</span>
      <div className="flex-1 h-px bg-border-subtle/30" />
    </div>
  )
}

export default function MinecraftModule({ username, profileData }: MinecraftModuleProps) {
  const data = parseProfileData(profileData) as MinecraftData | null
  if (!data) return null

  return (
    <div className="rounded-2xl p-5 profile-card">
      <h2 className="text-xs font-bold uppercase tracking-widest text-green-600/80 mb-4 flex items-center gap-2">
        <span className="text-green-600 font-black text-sm">MC</span> Minecraft
      </h2>

      <div className="flex items-center gap-4 mb-4">
        {data.skin_url && (
          <img src={data.skin_url} alt={username} className="h-24 w-auto rounded border border-green-700/20" />
        )}
        <div>
          <p className="text-text-primary font-bold text-base">{username}</p>
          <p className="text-text-disabled text-xs font-mono mt-1">{data.uuid}</p>
        </div>
      </div>

      {data.capes && data.capes.length > 0 && (
        <>
          <SectionLabel>Owned Capes ({data.capes.length})</SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            {data.capes.map((cape) => (
              <div key={cape.id} className="relative group">
                <img
                  src={cape.url}
                  alt={cape.alias || cape.id}
                  className="w-full h-16 object-cover rounded-lg border border-green-700/20 group-hover:border-green-600/40 transition-colors"
                />
                {cape.alias && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1 rounded-b-lg">
                    <p className="text-white text-xs truncate">{cape.alias}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {data.capes && data.capes.length === 0 && (
        <p className="text-text-disabled text-xs italic mt-4">No capes owned</p>
      )}
    </div>
  )
}
