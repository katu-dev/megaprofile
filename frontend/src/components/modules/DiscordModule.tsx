import React from 'react'
import { FaDiscord } from 'react-icons/fa'
import { Hash, Globe, Zap, Users } from 'lucide-react'

interface DiscordConnection {
  id: string
  type: string
  name: string
  verified?: boolean
}

interface DiscordGuild {
  id: string
  name: string
  icon?: string
  owner?: boolean
}

interface DiscordData {
  id: string
  username: string
  global_name?: string
  discriminator?: string
  avatar?: string
  banner?: string
  accent_color?: number
  verified?: boolean
  locale?: string
  premium_type?: number
  guild_count?: number
  connections?: DiscordConnection[]
  guilds?: DiscordGuild[]
}

interface DiscordModuleProps {
  profileData: string
}

function parseProfileData(raw: string): any {
  try { return typeof raw === 'string' ? JSON.parse(raw) : raw } catch { return null }
}

function StatRow({ icon, label, value, valueClass = 'text-text-primary' }: {
  icon: React.ReactNode; label: string; value: React.ReactNode; valueClass?: string
}) {
  return (
    <div className="flex items-center gap-3 py-1.5 group">
      <span className="text-text-disabled flex-shrink-0 group-hover:text-text-muted transition-colors">{icon}</span>
      <span className="text-text-muted text-xs flex-shrink-0 uppercase tracking-wide">{label}</span>
      <span className={`text-sm font-semibold ml-auto tabular-nums ${valueClass}`}>{value}</span>
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-3 mt-5 first:mt-0">
      <span className="text-text-disabled text-xs uppercase tracking-widest font-bold">{children}</span>
      <div className="flex-1 h-px bg-border-subtle/30" />
    </div>
  )
}

export default function DiscordModule({ profileData }: DiscordModuleProps) {
  const data = parseProfileData(profileData) as DiscordData | null

  return (
    <div className="rounded-2xl p-5 profile-card">
      <h2 className="text-xs font-bold uppercase tracking-widest mb-4 flex items-center gap-2 text-accent/80">
        <FaDiscord className="w-3.5 h-3.5" /> Discord
      </h2>

      {data ? (
        <>
          {/* Banner */}
          {data.banner && (
            <div className="w-full h-16 rounded-lg mb-3 overflow-hidden -mt-1">
              <img
                src={`https://cdn.discordapp.com/banners/${data.id}/${data.banner}.png?size=480`}
                alt="banner"
                className="w-full h-full object-cover"
              />
            </div>
          )}
          {!data.banner && data.accent_color && data.accent_color > 0 && (
            <div className="w-full h-8 rounded-lg mb-3 -mt-1" style={{backgroundColor: `#${data.accent_color.toString(16).padStart(6,'0')}`}} />
          )}

          <div className="flex items-center gap-4 mb-3">
            {data.avatar ? (
              <img
                src={`https://cdn.discordapp.com/avatars/${data.id}/${data.avatar}.png?size=128`}
                alt={data.username}
                className="w-14 h-14 rounded-full border-2 border-discord-blue/40"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-discord-blue/20 flex items-center justify-center text-discord-blue text-xl font-bold">
                {(data.username || '?')[0].toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <p className="text-text-primary font-bold text-base">{data.global_name || data.username}</p>
                {data.verified && <span className="text-green-400 text-xs" title="Verified email">✓</span>}
              </div>
              <p className="text-text-muted text-sm">@{data.username}</p>
              {data.discriminator && data.discriminator !== '0' && (
                <p className="text-text-disabled text-xs">#{data.discriminator}</p>
              )}
            </div>
          </div>

          <SectionLabel>Account</SectionLabel>
          <StatRow icon={<Hash className="w-4 h-4"/>} label="ID" value={data.id} valueClass="text-text-disabled font-mono text-xs" />
          {data.locale && <StatRow icon={<Globe className="w-4 h-4"/>} label="Locale" value={data.locale} />}
          {data.premium_type && data.premium_type > 0 && (
            <StatRow icon={<Zap className="w-4 h-4"/>} label="Nitro" value={data.premium_type === 2 ? 'Nitro Boost' : 'Nitro'} valueClass="text-purple-400 font-bold" />
          )}
          {data.guild_count && data.guild_count > 0 && (
            <StatRow icon={<Users className="w-4 h-4"/>} label="Servers" value={data.guild_count} />
          )}

          {data.connections && data.connections.length > 0 && (
            <>
              <SectionLabel>Linked accounts ({data.connections.length})</SectionLabel>
              <div className="space-y-1.5">
                {data.connections.map((conn) => (
                  <div key={conn.id} className="flex items-center justify-between px-2 py-1.5 rounded-xl card-item">
                    <div className="flex items-center gap-2">
                      <span className="capitalize text-sm text-text-primary">{conn.type}</span>
                      <span className="text-text-muted text-xs truncate max-w-[120px]">{conn.name}</span>
                    </div>
                    {conn.verified && <span className="text-green-400 text-xs">✓</span>}
                  </div>
                ))}
              </div>
            </>
          )}

          {data.guilds && data.guilds.length > 0 && (
            <>
              <SectionLabel>Servers ({data.guilds.length})</SectionLabel>
              <div className="grid grid-cols-2 gap-1.5">
                {data.guilds.slice(0, 10).map((g) => (
                  <div key={g.id} className="flex items-center gap-2 px-2 py-1.5 rounded-xl card-item min-w-0">
                    {g.icon ? (
                      <img
                        src={`https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=32`}
                        alt={g.name}
                        className="w-6 h-6 rounded-full flex-shrink-0"
                        onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-discord-blue/20 flex-shrink-0 flex items-center justify-center text-discord-blue text-xs font-bold">
                        {g.name[0]}
                      </div>
                    )}
                    <span className="text-text-primary text-xs truncate">{g.name}</span>
                    {g.owner && <span className="text-yellow-400 text-xs flex-shrink-0" title="Owner">👑</span>}
                  </div>
                ))}
              </div>
              {data.guilds.length > 10 && (
                <p className="text-text-disabled text-xs mt-1">+{data.guilds.length - 10} more</p>
              )}
            </>
          )}
        </>
      ) : (
        <p className="text-text-muted text-sm">Discord profile data unavailable</p>
      )}
    </div>
  )
}
