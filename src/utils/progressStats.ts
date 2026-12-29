import type {
  AmbientSoundType,
  DailyStats,
  SpanKind,
  TimelineEvent,
  WastedBreakdown,
} from '../types/pomodoro'
import { getDaySpans, placeEvent } from './daySpans'
import { getTodayKey, getTotalWastedSec } from './formatTime'

export type History = Record<string, DailyStats>
export type ProgressRange = 'day' | 'week' | 'month' | 'year'

export const SPAN_KINDS: SpanKind[] = ['focus', 'break', 'paused', 'wasted']

/* ==================== DATES & FORMATTING ==================== */

export function toDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function shiftKey(key: string, days: number): string {
  const date = toDate(key)
  date.setDate(date.getDate() + days)
  return getTodayKey(date)
}

function daysBetween(from: string, to: string): number {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000)
}

/** 0 is Sunday. Follows the calendar of the user's region. */
export const FIRST_WEEKDAY = (() => {
  try {
    const locale = new Intl.Locale(navigator.language) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number }
      weekInfo?: { firstDay: number }
    }
    return ((locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 1) % 7
  } catch {
    return 1
  }
})()

const USES_12_HOURS = Boolean(
  new Intl.DateTimeFormat([], { hour: 'numeric' }).resolvedOptions().hour12
)

export function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24
  if (!USES_12_HOURS) return `${String(h).padStart(2, '0')}:00`
  return `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`
}

export function formatHourRange(from: number, to: number): string {
  const a = formatHour(from)
  const b = formatHour(to)
  const sameHalf = USES_12_HOURS && a.slice(-2) === b.slice(-2)
  return `${sameHalf ? a.slice(0, -3) : a} – ${b}`
}

/** Whole minutes: a report does not need seconds, unless there is nothing else. */
export function formatMinutes(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec))
  if (sec === 0) return '0m'
  if (sec < 60) return `${sec}s`
  const min = Math.floor(sec / 60)
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

export function formatDay(key: string, withYear = false): string {
  return toDate(key).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
  })
}

const weekdayName = (day: number, style: 'short' | 'long') =>
  // 4 January 1970 was a Sunday
  new Date(1970, 0, 4 + day).toLocaleDateString('en-US', { weekday: style })

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/* ==================== PERIODS ==================== */

export interface Period {
  range: ProgressRange
  /** 0 is the current one, -1 the one before. */
  offset: number
  keys: string[]
  title: string
  subtitle: string
  isCurrent: boolean
}

function keysFrom(start: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => shiftKey(start, i))
}

function startOfWeek(key: string): string {
  return shiftKey(key, -((toDate(key).getDay() - FIRST_WEEKDAY + 7) % 7))
}

export function getPeriod(range: ProgressRange, offset: number, todayKey: string): Period {
  const today = toDate(todayKey)
  const base = { range, offset, isCurrent: offset === 0 }

  if (range === 'day') {
    const key = shiftKey(todayKey, offset)
    const date = formatDay(key, toDate(key).getFullYear() !== today.getFullYear())
    const title = offset === 0 ? 'Today' : offset === -1 ? 'Yesterday' : date
    return { ...base, keys: [key], title, subtitle: title === date ? '' : date }
  }

  if (range === 'week') {
    const keys = keysFrom(shiftKey(startOfWeek(todayKey), offset * 7), 7)
    const from = toDate(keys[0])
    const to = toDate(keys[6])
    const month = (d: Date) => d.toLocaleDateString('en-US', { month: 'short' })
    const dates =
      `${month(from)} ${from.getDate()} – ` +
      `${from.getMonth() === to.getMonth() ? '' : `${month(to)} `}${to.getDate()}`
    const title = offset === 0 ? 'This week' : offset === -1 ? 'Last week' : dates
    return { ...base, keys, title, subtitle: title === dates ? String(to.getFullYear()) : dates }
  }

  if (range === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth() + offset, 1)
    const count = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
    return {
      ...base,
      keys: keysFrom(getTodayKey(start), count),
      title: start.toLocaleDateString('en-US', { month: 'long' }),
      subtitle: String(start.getFullYear()),
    }
  }

  const year = today.getFullYear() + offset
  const start = getTodayKey(new Date(year, 0, 1))
  return {
    ...base,
    keys: keysFrom(start, daysBetween(start, getTodayKey(new Date(year + 1, 0, 1)))),
    title: String(year),
    subtitle: '',
  }
}

/** Which period of this size a day falls in. */
export function getOffsetOf(range: ProgressRange, key: string, todayKey: string): number {
  const date = toDate(key)
  const today = toDate(todayKey)
  if (range === 'day') return daysBetween(todayKey, key)
  if (range === 'week') return Math.round(daysBetween(startOfWeek(todayKey), startOfWeek(key)) / 7)
  const years = date.getFullYear() - today.getFullYear()
  return range === 'year' ? years : years * 12 + date.getMonth() - today.getMonth()
}

/* ==================== READING THE HISTORY ==================== */

const hasTime = (day: DailyStats | undefined): day is DailyStats =>
  Boolean(day) &&
  day!.netFocusSec + day!.netBreakSec + day!.pausedSec + getTotalWastedSec(day!.wasted) > 0

/** Days with anything recorded, oldest first. */
export function getRecordedKeys(history: History): string[] {
  return Object.keys(history)
    .filter((key) => hasTime(history[key]))
    .sort()
}

export interface FocusSession {
  dateKey: string
  startedAt: number
  endedAt: number
  sec: number
  task: string | null
  outcome: 'finished' | 'early' | 'abandoned'
  /** Unknown on sessions logged before it was recorded. */
  plannedSec?: number
  stops?: number
  firstStopSec?: number
  sound?: AmbientSoundType
}

/** Earlier versions kept the task only inside the log entry's label. */
function getTaskName(event: TimelineEvent): string | null {
  if (event.task) return event.task
  if (event.startedAt !== undefined) return null
  const name = event.label.replace(/^Abandoned: /, '').replace(/ \(partial\)$/, '').trim()
  const unnamed = [
    'Completed focus session',
    'Finished focus early',
    'Saved partial focus',
    'Partial focus block',
    'Abandoned focus session',
  ]
  return name && !unnamed.includes(name) ? name : null
}

const sessionCache = new WeakMap<DailyStats, FocusSession[]>()

export function getSessions(day: DailyStats): FocusSession[] {
  const cached = sessionCache.get(day)
  if (cached) return cached
  const sessions = day.timeline
    .filter((e) => ['focus_complete', 'focus_partial', 'abandoned'].includes(e.type))
    .map(
      (e): FocusSession => ({
        dateKey: day.dateKey,
        startedAt: e.startedAt ?? placeEvent(e, day.timeline).startSec * 1000,
        endedAt: e.timestamp,
        sec: e.durationSec,
        task: getTaskName(e),
        outcome:
          e.type === 'focus_complete' ? 'finished' : e.type === 'abandoned' ? 'abandoned' : 'early',
        plannedSec: e.plannedSec,
        stops: e.stops,
        firstStopSec: e.firstStopSec,
        sound: e.sound,
      })
    )
    .reverse()
  sessionCache.set(day, sessions)
  return sessions
}

export type KindSeconds = Record<SpanKind, number>
const noSeconds = (): KindSeconds => ({ focus: 0, break: 0, paused: 0, wasted: 0 })

const hourCache = new WeakMap<DailyStats, KindSeconds[]>()

/** Seconds of each kind in each hour of the day. */
export function getHours(day: DailyStats): KindSeconds[] {
  const cached = hourCache.get(day)
  if (cached) return cached
  const hours = Array.from({ length: 24 }, noSeconds)
  for (const [kind, start, duration] of getDaySpans(day)) {
    let at = start
    let left = duration
    while (left > 0) {
      const time = new Date(at * 1000)
      const toNextHour = 3600 - time.getMinutes() * 60 - time.getSeconds()
      const part = Math.min(left, toNextHour)
      hours[time.getHours()][kind] += part
      at += part
      left -= part
    }
  }
  hourCache.set(day, hours)
  return hours
}

export interface Totals extends KindSeconds {
  waste: WastedBreakdown
  finished: number
  started: number
  /** Lengths of finished and shortened sessions. */
  lengths: number[]
  coins: number
  activeDays: number
}

export function sumDays(history: History, keys: string[]): Totals {
  const total: Totals = {
    ...noSeconds(),
    waste: { breakOvertimeSec: 0, abandonedSec: 0, tabAwaySec: 0, manualDistractionSec: 0 },
    finished: 0,
    started: 0,
    lengths: [],
    coins: 0,
    activeDays: 0,
  }
  for (const key of keys) {
    const day = history[key]
    if (!hasTime(day)) continue
    total.focus += day.netFocusSec
    total.break += day.netBreakSec
    total.paused += day.pausedSec
    total.wasted += getTotalWastedSec(day.wasted)
    total.waste.breakOvertimeSec += day.wasted.breakOvertimeSec
    total.waste.abandonedSec += day.wasted.abandonedSec
    total.waste.tabAwaySec += day.wasted.tabAwaySec
    total.waste.manualDistractionSec += day.wasted.manualDistractionSec
    total.coins += day.coinsEarned ?? 0
    if (day.netFocusSec > 0) total.activeDays++
    const sessions = getSessions(day)
    total.finished += day.completedPomodoros
    total.started +=
      day.completedPomodoros + sessions.filter((s) => s.outcome !== 'finished').length
    for (const s of sessions) if (s.outcome !== 'abandoned') total.lengths.push(s.sec)
  }
  return total
}

/** Share of working time that was focus. Breaks do not count against it. */
export function getFocusScore(t: KindSeconds): number | null {
  const all = t.focus + t.paused + t.wasted
  return all > 0 ? Math.round((t.focus / all) * 100) : null
}

export function getMedian(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/* ==================== CHART DATA ==================== */

export interface Bucket {
  id: string
  /** Under the axis. Not every bar gets one. */
  tick: string
  name: string
  seconds: KindSeconds
  finished: number
  when: 'past' | 'now' | 'future'
  opens?: { range: ProgressRange; key: string }
}

/** Hours worth drawing: the waking day, stretched if something happened outside it. */
export function getVisibleHours(hours: number[][]): [from: number, to: number] {
  let from = 7
  let to = 21
  for (const day of hours) {
    day.forEach((sec, h) => {
      if (sec <= 0) return
      from = Math.min(from, h)
      to = Math.max(to, h)
    })
  }
  return [from, to]
}

const sumKinds = (s: KindSeconds) => s.focus + s.break + s.paused + s.wasted

export function getBuckets(history: History, period: Period, now: Date): Bucket[] {
  const todayKey = getTodayKey(now)
  const whenOf = (key: string) => (key === todayKey ? 'now' : key > todayKey ? 'future' : 'past')

  if (period.range === 'day') {
    const key = period.keys[0]
    const day = history[key]
    const hours = day ? getHours(day) : Array.from({ length: 24 }, noSeconds)
    const [from, to] = getVisibleHours([hours.map(sumKinds)])
    return hours.slice(from, to + 1).map((seconds, i) => {
      const h = from + i
      return {
        id: String(h),
        tick: h % 3 === 0 ? formatHour(h) : '',
        name: formatHourRange(h, h + 1),
        seconds,
        finished: day
          ? getSessions(day).filter(
              (s) => s.outcome === 'finished' && new Date(s.endedAt).getHours() === h
            ).length
          : 0,
        when:
          key !== todayKey
            ? whenOf(key)
            : h === now.getHours()
              ? 'now'
              : h > now.getHours()
                ? 'future'
                : 'past',
      }
    })
  }

  if (period.range === 'year') {
    const year = toDate(period.keys[0]).getFullYear()
    return Array.from({ length: 12 }, (_, month) => {
      const keys = period.keys.filter((k) => toDate(k).getMonth() === month)
      const { focus, break: rest, paused, wasted, finished } = sumDays(history, keys)
      const first = new Date(year, month, 1)
      return {
        id: String(month),
        tick: first.toLocaleDateString('en-US', { month: 'short' }),
        name: first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        seconds: { focus, break: rest, paused, wasted },
        finished,
        when: keys.includes(todayKey) ? 'now' : whenOf(keys[0]),
        opens: { range: 'month', key: keys[0] },
      }
    })
  }

  return period.keys.map((key) => {
    const { focus, break: rest, paused, wasted, finished } = sumDays(history, [key])
    const date = toDate(key)
    const isWeek = period.range === 'week'
    return {
      id: key,
      tick: isWeek
        ? weekdayName(date.getDay(), 'short')
        : (date.getDate() - 1) % 7 === 0
          ? String(date.getDate())
          : '',
      name: formatDay(key),
      seconds: { focus, break: rest, paused, wasted },
      finished,
      when: whenOf(key),
      opens: { range: 'day', key },
    }
  })
}

const TICK_STEPS = [
  15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 10_800, 14_400, 18_000, 36_000, 72_000,
  90_000, 180_000, 360_000, 720_000,
]

/** Round axis values, from zero to just above the tallest bar. */
export function getAxisTicks(maxSec: number): number[] {
  const max = Math.max(60, maxSec)
  const step = TICK_STEPS.find((s) => max / s <= 5) ?? Math.ceil(max / 5 / 360_000) * 360_000
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step)
}

export function formatAxis(sec: number): string {
  if (sec === 0) return '0'
  if (sec < 60) return `${sec}s`
  if (sec < 3600 && sec % 60) return `${Math.floor(sec / 60)}m ${sec % 60}s`
  return formatMinutes(sec)
}

export interface HourGrid {
  rows: { label: string; name: string; /** null is still to come */ cells: (number | null)[] }[]
  from: number
  /** The value of the darkest cell. */
  max: number
  busiest: { name: string; hour: number; sec: number } | null
  isAverage: boolean
}

/** Focus by weekday and hour. A week shows its own days, longer periods show averages. */
export function getHourGrid(history: History, period: Period, now: Date): HourGrid {
  const todayKey = getTodayKey(now)
  const isAverage = period.range !== 'week'
  const firstKey = getRecordedKeys(history)[0] ?? todayKey

  const full = Array.from({ length: 7 }, (_, i) => {
    const weekday = (FIRST_WEEKDAY + i) % 7
    const keys = period.keys.filter(
      (k) => toDate(k).getDay() === weekday && k <= todayKey && (!isAverage || k >= firstKey)
    )
    const cells = Array.from({ length: 24 }, (_, h): number | null => {
      if (!isAverage && (keys.length === 0 || (keys[0] === todayKey && h > now.getHours()))) {
        return null
      }
      const sum = keys.reduce(
        (acc, k) => acc + (history[k] ? getHours(history[k])[h].focus : 0),
        0
      )
      return keys.length > 0 ? sum / keys.length : 0
    })
    return {
      label: weekdayName(weekday, 'short'),
      name: isAverage ? `${weekdayName(weekday, 'long')}s` : formatDay(period.keys[i]),
      cells,
    }
  })

  const [from, to] = getVisibleHours(full.map((r) => r.cells.map((c) => c ?? 0)))
  let busiest: HourGrid['busiest'] = null
  for (const row of full) {
    row.cells.forEach((sec, hour) => {
      if (sec && sec > (busiest?.sec ?? 0)) busiest = { name: row.name, hour, sec }
    })
  }
  const top = (busiest as { sec: number } | null)?.sec ?? 0
  return {
    rows: full.map((r) => ({ ...r, cells: r.cells.slice(from, to + 1) })),
    from,
    max: isAverage ? Math.max(60, top) : 3600,
    busiest,
    isAverage,
  }
}

export interface TaskTotal {
  name: string | null
  sec: number
  sessions: number
}

export function getTasks(
  history: History,
  keys: string[],
  live?: { task: string; sec: number }
): TaskTotal[] {
  const byName = new Map<string, TaskTotal>()
  const add = (name: string | null, sec: number, sessions: number) => {
    const id = name?.toLowerCase() ?? ''
    const entry = byName.get(id) ?? { name, sec: 0, sessions: 0 }
    byName.set(id, { name, sec: entry.sec + sec, sessions: entry.sessions + sessions })
  }
  for (const key of keys) {
    if (!history[key]) continue
    for (const s of getSessions(history[key])) {
      if (s.outcome !== 'abandoned') add(s.task, s.sec, 1)
    }
  }
  if (live && live.sec > 0) add(live.task.trim() || null, live.sec, 1)
  return [...byName.values()].sort((a, b) =>
    a.name === null ? 1 : b.name === null ? -1 : b.sec - a.sec
  )
}

/* ==================== COMPARISONS ==================== */

/** Focus recorded up to a time of day. */
function getFocusBefore(day: DailyStats, now: Date): number {
  const spans = getDaySpans(day)
  if (spans.length === 0) return day.netFocusSec
  const at = toDate(day.dateKey)
  at.setHours(now.getHours(), now.getMinutes(), now.getSeconds())
  const cutoff = at.getTime() / 1000
  return spans.reduce(
    (acc, [kind, start, duration]) =>
      kind === 'focus' ? acc + Math.min(duration, Math.max(0, cutoff - start)) : acc,
    0
  )
}

export interface Comparison {
  previousSec: number
  /** "this time last week" */
  label: string
}

/** The period before, cut off at the same point if this one is still going. */
export function compareWithPrevious(
  history: History,
  period: Period,
  now: Date
): Comparison | null {
  const todayKey = getTodayKey(now)
  const previous = getPeriod(period.range, period.offset - 1, todayKey)
  const firstKey = getRecordedKeys(history)[0]
  if (!firstKey || firstKey > previous.keys[previous.keys.length - 1]) return null

  const fullSec = (keys: string[]) =>
    keys.reduce((acc, k) => acc + (history[k]?.netFocusSec ?? 0), 0)

  if (!period.isCurrent) {
    const names: Record<ProgressRange, string> = {
      day: 'the day before',
      week: 'the week before',
      month: previous.title,
      year: previous.title,
    }
    return { previousSec: fullSec(previous.keys), label: names[period.range] }
  }

  const index = period.keys.indexOf(todayKey)
  const sameDay = history[previous.keys[index]]
  const names: Record<ProgressRange, string> = {
    day: 'this time yesterday',
    week: 'this time last week',
    month: `this point in ${previous.title}`,
    year: `this point in ${previous.title}`,
  }
  return {
    previousSec:
      fullSec(previous.keys.slice(0, index)) + (sameDay ? getFocusBefore(sameDay, now) : 0),
    label: names[period.range],
  }
}

const roundUp = (sec: number) => Math.max(1, Math.ceil(sec / 60)) * 60

/** One sentence that puts the period in perspective, or nothing if there is nothing to say. */
export function getHeadline(history: History, period: Period, now: Date): string | null {
  const todayKey = getTodayKey(now)
  const recorded = getRecordedKeys(history)
  if (recorded.length === 0) return null

  const byOffset = new Map<number, number>()
  for (const key of recorded) {
    const offset = getOffsetOf(period.range, key, todayKey)
    byOffset.set(offset, (byOffset.get(offset) ?? 0) + history[key].netFocusSec)
  }
  const mine = byOffset.get(period.offset) ?? 0
  const others = [...byOffset].flatMap(([o, sec]) => (o !== period.offset && sec > 0 ? [sec] : []))
  const best = Math.max(0, ...others)
  const unit = period.range

  if (!period.isCurrent) {
    if (mine === 0 || others.length < 2) return null
    const rank = others.filter((sec) => sec > mine).length + 1
    const total = others.length + 1
    if (rank === 1) return `Your best ${unit} of all ${total}.`
    if (rank <= total / 2) return `Number ${rank} of your ${total} ${unit}s so far.`
    return `Lighter than usual. Your typical ${unit} is ${formatMinutes(getMedian(others))}.`
  }

  const previous = byOffset.get(period.offset - 1) ?? 0
  const previousName = unit === 'day' ? 'yesterday' : `last ${unit}`
  if (mine === 0) {
    return previous > 0
      ? `Nothing yet. ${unit === 'day' ? 'Yesterday' : `Last ${unit}`} ended on ${formatMinutes(previous)}.`
      : null
  }
  if (others.length >= 2 && mine > best) return `This is your best ${unit} yet.`
  if (previous > 0 && mine < previous) {
    return `${formatMinutes(roundUp(previous - mine))} more and you pass ${previousName}.`
  }
  if (others.length >= 2) {
    return `${formatMinutes(roundUp(best - mine))} more and this is your best ${unit} yet.`
  }
  return previous > 0 ? `You are already past ${previousName}’s ${formatMinutes(previous)}.` : null
}
