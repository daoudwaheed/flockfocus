import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Coffee,
  EyeOff,
  Flame,
  PauseCircle,
  RotateCcw,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import type { DailyStats, TimelineEvent, TimelineEventType } from '../../types/pomodoro'
import { dayStartSec, getDaySpans } from '../../utils/daySpans'
import { formatDuration, formatEndTime } from '../../utils/formatTime'
import {
  formatHour,
  formatMinutes,
  getHours,
  getSessions,
  getVisibleHours,
  plural,
} from '../../utils/progressStats'
import { ChartTooltip, TooltipRow } from './ChartTooltip'
import { KIND_META } from './kinds'

const EVENT_META: Record<TimelineEventType, { icon: LucideIcon; color: string }> = {
  focus_complete: { icon: CheckCircle2, color: 'var(--chart-focus)' },
  focus_partial: { icon: Flame, color: 'var(--chart-focus)' },
  break_complete: { icon: Coffee, color: 'var(--chart-break)' },
  pause: { icon: PauseCircle, color: 'var(--chart-paused)' },
  overtime: { icon: Clock, color: 'var(--chart-wasted)' },
  abandoned: { icon: RotateCcw, color: 'var(--chart-wasted)' },
  tab_away: { icon: EyeOff, color: 'var(--chart-wasted)' },
  distracted: { icon: AlertTriangle, color: 'var(--chart-wasted)' },
}

interface DayTimelineProps {
  day: DailyStats
  isToday: boolean
  now: Date
  onReset: () => void
}

/** One day from start to finish: a strip of what happened when, then the log. */
export function DayTimeline({ day, isToday, now, onReset }: DayTimelineProps) {
  const [confirmReset, setConfirmReset] = useState(false)

  return (
    <div className="surface-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2 mb-5">
        <h2 className="font-display text-base font-bold">Start to finish</h2>
        {isToday &&
          (confirmReset ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onReset()
                  setConfirmReset(false)
                }}
                className="rounded-full bg-[#C24B3A] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Erase today
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-full px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card-subtle)', color: 'var(--text-secondary)' }}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset today
            </button>
          ))}
      </div>

      <DayStrip day={day} now={isToday ? now : null} />

      <ul className="mt-5 max-h-[420px] overflow-y-auto pr-1">
        {day.timeline.map((event) => (
          <EventRow key={event.id} event={event} day={day} />
        ))}
      </ul>
    </div>
  )
}

function EventRow({ event, day }: { event: TimelineEvent; day: DailyStats }) {
  const { icon: Icon, color } = EVENT_META[event.type]
  const session = getSessions(day).find((s) => s.endedAt === event.timestamp && s.sec === event.durationSec)
  const start = session?.startedAt ?? event.timestamp - event.durationSec * 1000
  const from = formatEndTime(start)
  const to = formatEndTime(event.timestamp)

  const notes = [
    from === to ? from : `${from} – ${to}`,
    event.type === 'focus_partial' || event.type === 'abandoned'
      ? event.plannedSec && `${formatMinutes(event.plannedSec)} planned`
      : null,
    event.stops ? `${plural(event.stops, 'stop')} (${formatMinutes(event.stoppedSec ?? 0)})` : null,
    event.stops === 0 && event.type === 'focus_complete' ? 'no stops' : null,
    event.coinsEarned ? `+${event.coinsEarned} coins` : null,
  ].filter(Boolean)

  return (
    <li
      className="flex items-center gap-3 py-2.5 border-t"
      style={{ borderColor: 'var(--border-card)' }}
    >
      <Icon className="w-4 h-4 shrink-0" style={{ color }} />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold truncate">{event.label}</div>
        <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
          {notes.join(' · ')}
        </div>
      </div>
      <span className="font-display text-sm font-bold tabular-nums shrink-0">
        {formatDuration(event.durationSec)}
      </span>
    </li>
  )
}

function DayStrip({ day, now }: { day: DailyStats; now: Date | null }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const spans = getDaySpans(day)

  const [from, to] = useMemo(
    () => getVisibleHours([getHours(day).map((h) => h.focus + h.break + h.paused + h.wasted)]),
    [day]
  )
  const startSec = dayStartSec(day.dateKey) + from * 3600
  const lengthSec = (to + 1 - from) * 3600
  const place = (sec: number) => (sec - startSec) / lengthSec
  const nowAt = now ? place(now.getTime() / 1000) : null
  const active = activeIndex === null ? undefined : spans[activeIndex]

  return (
    <div>
      <div className="relative">
        <div
          className="relative h-8 rounded-lg overflow-hidden"
          style={{ backgroundColor: 'var(--bg-card-subtle)' }}
          role="img"
          aria-label="The day as a strip of focus, breaks, pauses and wasted time. The log below lists each one."
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setActiveIndex(null)
          }}
        >
          {spans.map(([kind, start, duration], i) => (
            <span
              key={`${start}-${i}`}
              onPointerEnter={() => setActiveIndex(i)}
              onPointerDown={() => setActiveIndex(i)}
              className="absolute inset-y-0"
              style={{
                left: `${place(start) * 100}%`,
                width: `max(1.5px, ${(duration / lengthSec) * 100}%)`,
                backgroundColor: KIND_META[kind].color,
                // A hairline of background keeps neighbours apart
                borderRight: '1px solid var(--bg-card)',
                opacity: activeIndex === null || activeIndex === i ? 1 : 0.45,
              }}
            />
          ))}
        </div>
        {nowAt !== null && nowAt > 0 && nowAt < 1 && (
          <span
            className="absolute -inset-y-1 w-[2px] rounded-full pointer-events-none"
            style={{ left: `${nowAt * 100}%`, backgroundColor: 'var(--text-primary)' }}
            aria-hidden
          />
        )}
        {active && (
          <ChartTooltip
            x={Math.min(1, Math.max(0, place(active[1] + active[2] / 2)))}
            title={`${formatEndTime(active[1] * 1000)} – ${formatEndTime((active[1] + active[2]) * 1000)}`}
          >
            <TooltipRow
              color={KIND_META[active[0]].color}
              value={formatDuration(active[2])}
              label={KIND_META[active[0]].label.toLowerCase()}
            />
          </ChartTooltip>
        )}
      </div>
      <div className="relative h-5 mt-1.5" aria-hidden>
        {Array.from({ length: to + 1 - from }, (_, i) => from + i)
          .filter((h) => h % 3 === 0)
          .map((h) => (
            <span
              key={h}
              className={`absolute text-[11px] font-medium whitespace-nowrap ${h > from ? '-translate-x-1/2' : ''}`}
              style={{
                left: `${((h - from) / (to + 1 - from)) * 100}%`,
                color: 'var(--text-secondary)',
              }}
            >
              {formatHour(h)}
            </span>
          ))}
      </div>
    </div>
  )
}
