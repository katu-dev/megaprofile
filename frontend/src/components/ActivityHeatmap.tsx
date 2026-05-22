import { useMemo } from 'react'
import type React from 'react'

interface DayActivity {
  date: string   // YYYY-MM-DD
  count: number
  sources: { platform: string; detail: string }[]
}

interface ActivityHeatmapProps {
  activities: DayActivity[]
  weeks?: number
}

const PLATFORM_COLORS: Record<string, string> = {
  steam:      '#1a9fff',
  github:     '#a78bfa',
  osu:        '#ff66ab',
  spotify:    '#1ed760',
  letterboxd: '#f97316',
  brawlstars: '#eab308',
  valorant:   '#ef4444',
  lol:        '#3b82f6',
  chess:      '#d97706',
  discord:    '#5865F2',
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function getISODate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function getCellColor(count: number): string {
  if (count === 0) return 'rgba(255,255,255,0.04)'
  if (count <= 1)  return 'rgba(88,101,242,0.35)'
  if (count <= 3)  return 'rgba(88,101,242,0.55)'
  if (count <= 6)  return 'rgba(88,101,242,0.75)'
  return 'rgba(139,92,246,0.90)'
}

function getCellBorder(count: number): string {
  if (count === 0) return '1px solid rgba(255,255,255,0.05)'
  if (count <= 1)  return '1px solid rgba(88,101,242,0.4)'
  if (count <= 3)  return '1px solid rgba(88,101,242,0.6)'
  if (count <= 6)  return '1px solid rgba(88,101,242,0.8)'
  return '1px solid rgba(139,92,246,1)'
}

export default function ActivityHeatmap({ activities, weeks = 26 }: ActivityHeatmapProps) {
  const { grid, months } = useMemo(() => {
    const actMap = new Map<string, DayActivity>()
    for (const a of activities) actMap.set(a.date, a)

    // Build grid: weeks columns x 7 rows (Mon–Sun)
    // Anchor: today, go back `weeks` weeks, start on Monday
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Find the Monday of the current week
    const dayOfWeek = today.getDay() // 0=Sun
    const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1
    const lastMonday = new Date(today)
    lastMonday.setDate(today.getDate() - mondayOffset)

    // Extend to include the partial current week
    const endDay = new Date(lastMonday)
    endDay.setDate(lastMonday.getDate() + 6)

    const startDay = new Date(lastMonday)
    startDay.setDate(lastMonday.getDate() - (weeks - 1) * 7)

    // Build weeks array
    const cols: { date: string; count: number; sources: { platform: string; detail: string }[] }[][] = []
    const monthLabels: { label: string; col: number }[] = []
    let seenMonths = new Set<string>()

    for (let w = 0; w < weeks; w++) {
      const col: typeof cols[0] = []
      for (let d = 0; d < 7; d++) {
        const cur = new Date(startDay)
        cur.setDate(startDay.getDate() + w * 7 + d)
        const iso = getISODate(cur)
        const act = actMap.get(iso)
        col.push({ date: iso, count: act?.count ?? 0, sources: act?.sources ?? [] })

        // Track month label at first day of month
        const monthKey = iso.slice(0, 7)
        if (cur.getDate() <= 7 && !seenMonths.has(monthKey)) {
          seenMonths.add(monthKey)
          monthLabels.push({
            label: cur.toLocaleString('en', { month: 'short' }),
            col: w,
          })
        }
      }
      cols.push(col)
    }

    return { grid: cols, months: monthLabels }
  }, [activities, weeks])

  const totalActive = activities.reduce((s, a) => s + a.count, 0)
  const activeDays  = activities.filter(a => a.count > 0).length

  return (
    <div className="rounded-2xl p-5" style={{ background: 'rgba(15,20,30,0.7)', border: '1px solid rgba(255,255,255,0.07)', backdropFilter: 'blur(12px)' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-widest text-white/40 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
            Activity Heatmap
          </h2>
          <p className="text-white/20 text-xs mt-0.5">Combined across all platforms · last {weeks} weeks</p>
        </div>
        <div className="flex items-center gap-4 text-right">
          <div>
            <p className="text-white font-bold text-sm tabular-nums">{activeDays}</p>
            <p className="text-white/25 text-xs">active days</p>
          </div>
          <div>
            <p className="text-white font-bold text-sm tabular-nums">{totalActive}</p>
            <p className="text-white/25 text-xs">total events</p>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto">
        <div className="flex gap-0.5" style={{ width: 'max-content' }}>
          {/* Day labels */}
          <div className="flex flex-col gap-[3px] mr-1.5 flex-shrink-0">
            {DAYS.map((day, i) => (
              <div key={day} style={{ width: 22, height: 11 }} className="flex items-center justify-end">
                {i % 2 === 0 && (
                  <span className="text-white/20 text-[9px] font-medium">{day}</span>
                )}
              </div>
            ))}
          </div>

          {/* Columns */}
          <div className="flex flex-col">
            {/* Month labels row */}
            <div className="flex gap-[3px] mb-1">
              {grid.map((col, wi) => {
                const label = months.find(m => m.col === wi)
                return (
                  <div key={wi} style={{ width: 11 }} className="text-center overflow-visible">
                    {label && (
                      <span className="text-white/25 text-[10px] font-medium whitespace-nowrap">{label.label}</span>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Cell grid */}
            <div className="flex gap-[3px]">
              {grid.map((col, wi) => (
                <div key={wi} className="flex flex-col gap-[3px]">
                  {col.map((cell) => (
                    <Tooltip key={cell.date} cell={cell}>
                      <div
                        className="rounded-[2px] transition-all duration-100 hover:scale-125 cursor-default flex-shrink-0"
                        style={{
                          background: getCellColor(cell.count),
                          border: getCellBorder(cell.count),
                          width: 11,
                          height: 11,
                        }}
                      />
                    </Tooltip>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between mt-4">
        {/* Platform legend */}
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {Object.entries(PLATFORM_COLORS).map(([p, c]) => (
            <span key={p} className="flex items-center gap-1 text-[10px] text-white/25">
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: c }} />
              {p}
            </span>
          ))}
        </div>
        {/* Scale legend */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className="text-[10px] text-white/20">Less</span>
          {[0, 1, 3, 5, 7].map(v => (
            <div key={v} className="w-2.5 h-2.5 rounded-[2px]"
              style={{ background: getCellColor(v), border: getCellBorder(v) }} />
          ))}
          <span className="text-[10px] text-white/20">More</span>
        </div>
      </div>
    </div>
  )
}

// Simple CSS tooltip using title + custom hover overlay
function Tooltip({ cell, children }: {
  cell: { date: string; count: number; sources: { platform: string; detail: string }[] }
  children: React.ReactElement
}) {
  if (cell.count === 0) {
    return <div title={`${cell.date} — no activity`}>{children}</div>
  }
  const lines = cell.sources.slice(0, 5).map(s => `${s.platform}: ${s.detail}`).join('\n')
  const more  = cell.sources.length > 5 ? `\n+${cell.sources.length - 5} more` : ''
  return (
    <div title={`${cell.date} · ${cell.count} events\n${lines}${more}`}>
      {children}
    </div>
  )
}
