import type { DailyStats, DaySpan, SpanKind, TimelineEvent } from '../types/pomodoro'

/** Two ticks this close together belong to the same stretch of time. */
const JOIN_GAP_SEC = 3

export function dayStartSec(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1).getTime() / 1000
}

/** Adds time to the day's record, growing the last span when it simply carries on. */
export function addSpan(
  day: DailyStats,
  kind: SpanKind,
  startSec: number,
  durationSec: number
): DailyStats {
  if (durationSec <= 0) return day
  const spans = day.spans ?? []
  const start = Math.max(dayStartSec(day.dateKey), Math.round(startSec))
  const last = spans[spans.length - 1]

  if (last && last[0] === kind && Math.abs(start - (last[1] + last[2])) <= JOIN_GAP_SEC) {
    return { ...day, spans: [...spans.slice(0, -1), [kind, last[1], last[2] + durationSec]] }
  }
  const added: DaySpan = [kind, start, durationSec]
  const next = [...spans, added]
  // Reclaimed time can belong before something already recorded
  if (last && start < last[1]) next.sort((a, b) => a[1] - b[1])
  return { ...day, spans: next }
}

/** An abandoned session turns the focus it had recorded into wasted time. */
export function wasteFocusSince(day: DailyStats, sinceSec: number): DailyStats {
  return {
    ...day,
    spans: (day.spans ?? []).map((span) =>
      span[0] === 'focus' && span[1] >= sinceSec - JOIN_GAP_SEC
        ? ['wasted', span[1], span[2]]
        : span
    ),
  }
}

/** The user says a stretch counted as wasted was really focus. */
export function reclaimWasted(day: DailyStats, durationSec: number): DailyStats {
  const spans = [...(day.spans ?? [])]
  const index = spans.findLastIndex((s) => s[0] === 'wasted' && s[2] === durationSec)
  if (index === -1) return day
  spans[index] = ['focus', spans[index][1], durationSec]
  return { ...day, spans }
}

const isStop = (e: TimelineEvent) =>
  e.type === 'pause' || e.type === 'distracted' || e.type === 'tab_away'

const KIND_OF_EVENT: Record<TimelineEvent['type'], SpanKind> = {
  focus_complete: 'focus',
  focus_partial: 'focus',
  break_complete: 'break',
  pause: 'paused',
  overtime: 'wasted',
  abandoned: 'wasted',
  tab_away: 'wasted',
  distracted: 'wasted',
}

/**
 * Works out when an event took place. Events only store when they ended and how long
 * they lasted, so walk back from the end and step over the stops in between.
 */
export function placeEvent(
  event: TimelineEvent,
  timeline: TimelineEvent[]
): { startSec: number; pieces: [startSec: number, durationSec: number][] } {
  let cursor = event.timestamp / 1000
  let left = event.durationSec
  const pieces: [number, number][] = []

  if (!isStop(event) && event.type !== 'overtime') {
    const stops = timeline
      .filter((e) => isStop(e) && e.timestamp <= event.timestamp)
      .sort((a, b) => b.timestamp - a.timestamp)
    for (const stop of stops) {
      const stopEnd = stop.timestamp / 1000
      const run = cursor - stopEnd
      if (run >= left) break
      if (run > 0) {
        pieces.unshift([stopEnd, run])
        left -= run
      }
      cursor = Math.min(cursor, stopEnd - stop.durationSec)
    }
  }
  pieces.unshift([cursor - left, left])
  return { startSec: cursor - left, pieces }
}

const spanCache = new WeakMap<DailyStats, DaySpan[]>()

/** The day as a list of spans. Days logged before spans existed are rebuilt from their log. */
export function getDaySpans(day: DailyStats): DaySpan[] {
  const cached = spanCache.get(day)
  if (cached) return cached

  const recorded = day.spans ?? []
  const recordedFrom = recorded.length > 0 ? recorded[0][1] : Infinity
  const rebuilt = day.timeline
    .filter((e) => e.timestamp / 1000 <= recordedFrom + JOIN_GAP_SEC)
    .flatMap((e) =>
      placeEvent(e, day.timeline).pieces.map(
        ([start, duration]): DaySpan => [KIND_OF_EVENT[e.type], start, duration]
      )
    )
  const spans = [...rebuilt, ...recorded].sort((a, b) => a[1] - b[1])
  spanCache.set(day, spans)
  return spans
}
