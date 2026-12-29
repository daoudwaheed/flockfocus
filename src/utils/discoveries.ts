import type { DailyStats } from '../types/pomodoro'
import { getTotalWastedSec } from './formatTime'
import {
  FIRST_WEEKDAY,
  formatHour,
  formatHourRange,
  formatMinutes,
  getHours,
  getMedian,
  getPeriod,
  getOffsetOf,
  getRecordedKeys,
  getSessions,
  plural,
  shiftKey,
  toDate,
  type FocusSession,
  type History,
  type ProgressRange,
} from './progressStats'

export interface NoteBar {
  label: string
  value: number
  text: string
  highlight: boolean
}

/** A question about the user's habits, answered once there is enough to go on. */
export interface Discovery {
  id: string
  question: string
  /** What is still missing. Null once the answer is ready. */
  missing: { have: number; need: number; text: string } | null
  answer: string
  detail: string
  bars: NoteBar[]
}

interface Evidence {
  history: History
  todayKey: string
  keys: string[]
  days: DailyStats[]
  sessions: FocusSession[]
}

type Finding = Pick<Discovery, 'answer' | 'detail'> & { bars?: NoteBar[] }
type Missing = NonNullable<Discovery['missing']>

/** The first requirement that is not met yet. */
function firstMissing(...gates: Missing[]): Missing | null {
  return gates.find((g) => g.have < g.need) ?? null
}

const percent = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 100) : 0

const mean = (values: number[]) =>
  values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6]
const weekdayName = (day: number, weekday: 'short' | 'long') =>
  new Date(1970, 0, 4 + day).toLocaleDateString('en-US', { weekday })

const QUESTIONS: {
  id: string
  question: string
  missing: (e: Evidence) => Missing | null
  find: (e: Evidence) => Finding
}[] = [
  {
    id: 'golden-hours',
    question: 'What are your golden hours?',
    missing: ({ sessions, days }) =>
      firstMissing(
        { have: sessions.length, need: 5, text: 'sessions' },
        { have: days.filter((d) => d.netFocusSec > 0).length, need: 3, text: 'days with focus' }
      ),
    find: ({ days }) => {
      const byHour = Array.from({ length: 24 }, () => 0)
      for (const day of days) getHours(day).forEach((h, i) => (byHour[i] += h.focus))
      const pair = (h: number) => byHour[h] + byHour[h + 1]
      let best = 0
      for (let h = 1; h < 23; h++) if (pair(h) > pair(best)) best = h
      const all = byHour.reduce((a, b) => a + b, 0)
      return {
        answer: formatHourRange(best, best + 2),
        detail: `${percent(pair(best), all)}% of all your focus happens in these two hours.`,
        bars: byHour.map((value, h) => ({
          label: h % 6 === 0 ? formatHour(h) : '',
          value,
          text: `${formatHourRange(h, h + 1)}: ${formatMinutes(value)} in total`,
          highlight: h === best || h === best + 1,
        })),
      }
    },
  },
  {
    id: 'best-weekday',
    question: 'Which day of the week do you focus most?',
    missing: ({ keys, todayKey, days }) =>
      firstMissing(
        {
          have: keys.length > 0 ? -getOffsetOf('day', keys[0], todayKey) + 1 : 0,
          need: 14,
          text: 'days since you started',
        },
        { have: days.filter((d) => d.netFocusSec > 0).length, need: 5, text: 'days with focus' }
      ),
    find: ({ history, keys, todayKey }) => {
      const sums = WEEKDAYS.map(() => ({ sec: 0, days: 0 }))
      for (let key = keys[0]; key < todayKey; key = shiftKey(key, 1)) {
        const entry = sums[toDate(key).getDay()]
        entry.sec += history[key]?.netFocusSec ?? 0
        entry.days++
      }
      const averages = sums.map((s) => (s.days > 0 ? s.sec / s.days : 0))
      const best = averages.indexOf(Math.max(...averages))
      const worst = averages.indexOf(Math.min(...averages))
      return {
        answer: `${weekdayName(best, 'long')}s`,
        detail:
          `You average ${formatMinutes(averages[best])}. ` +
          `${weekdayName(worst, 'long')}s are the quietest, at ${formatMinutes(averages[worst])}.`,
        bars: WEEKDAYS.map((i) => (FIRST_WEEKDAY + i) % 7).map((d) => ({
          label: weekdayName(d, 'short'),
          value: averages[d],
          text: `${weekdayName(d, 'long')}s: ${formatMinutes(averages[d])} on average`,
          highlight: d === best,
        })),
      }
    },
  },
  {
    id: 'thief',
    question: 'What steals most of your time?',
    missing: ({ days }) =>
      firstMissing({
        have: Math.floor(days.reduce((a, d) => a + d.pausedSec + getTotalWastedSec(d.wasted), 0) / 60),
        need: 10,
        text: 'minutes lost. No rush',
      }),
    find: ({ days }) => {
      const sum = (pick: (d: DailyStats) => number) => days.reduce((a, d) => a + pick(d), 0)
      const thieves = [
        { label: 'Breaks', name: 'Breaks that run over', sec: sum((d) => d.wasted.breakOvertimeSec) },
        { label: 'Pauses', name: 'Pausing the timer', sec: sum((d) => d.pausedSec) },
        { label: 'Quits', name: 'Abandoned sessions', sec: sum((d) => d.wasted.abandonedSec) },
        { label: 'Tabs', name: 'Other tabs', sec: sum((d) => d.wasted.tabAwaySec) },
        { label: 'Drift', name: 'Distractions', sec: sum((d) => d.wasted.manualDistractionSec) },
      ].sort((a, b) => b.sec - a.sec)
      const all = thieves.reduce((a, t) => a + t.sec, 0)
      return {
        answer: thieves[0].name,
        detail: `${formatMinutes(thieves[0].sec)} so far, ${percent(thieves[0].sec, all)}% of all the time you lost.`,
        bars: thieves.map((t, i) => ({
          label: t.label,
          value: t.sec,
          text: `${t.name}: ${formatMinutes(t.sec)}`,
          highlight: i === 0,
        })),
      }
    },
  },
  {
    id: 'first-stop',
    question: 'How long can you go before you stop?',
    missing: ({ sessions }) =>
      firstMissing({
        have: sessions.filter((s) => s.firstStopSec !== undefined).length,
        need: 5,
        text: 'sessions with a pause or distraction',
      }),
    find: ({ sessions }) => {
      const stops = sessions.flatMap((s) => (s.firstStopSec !== undefined ? [s.firstStopSec] : []))
      const known = sessions.filter((s) => s.stops !== undefined)
      const clean = known.filter((s) => s.stops === 0).length
      const typical = getMedian(stops)
      const size = typical > 1200 ? 600 : 300
      const slots = Array.from({ length: 6 }, (_, i) => ({
        from: i * size,
        count: stops.filter((s) => Math.min(5, Math.floor(s / size)) === i).length,
      }))
      return {
        answer: `About ${formatMinutes(typical)}`,
        detail:
          'That is when you usually stop for the first time. ' +
          `You get through ${percent(clean, known.length)}% of sessions without stopping at all.`,
        bars: slots.map(({ from, count }, i) => {
          const name = i === 5 ? `${from / 60}m+` : `${from / 60}–${(from + size) / 60}m`
          return {
            label: name,
            value: count,
            text: `First stop at ${name}: ${plural(count, 'session')}`,
            highlight: i === Math.min(5, Math.floor(typical / size)),
          }
        }),
      }
    },
  },
  {
    id: 'session-length',
    question: 'What session length suits you?',
    missing: (e) =>
      firstMissing({
        have: getLengthGroups(e.sessions).length,
        need: 2,
        text: 'session lengths tried 3 times each',
      }),
    find: ({ sessions }) => {
      const groups = getLengthGroups(sessions)
      const best = groups.reduce((a, b) => (b.rate > a.rate ? b : a))
      const worst = groups.reduce((a, b) => (b.rate < a.rate ? b : a))
      return {
        answer: best.rate === worst.rate ? 'Any length works' : `${best.minutes} minutes`,
        detail:
          best.rate === worst.rate
            ? `You finish ${best.rate}% of them, however long they are.`
            : `You finish ${best.rate}% of those, against ${worst.rate}% of your ${worst.minutes}-minute sessions.`,
        bars: groups.map((g) => ({
          label: `${g.minutes}m`,
          value: g.rate,
          text: `${g.minutes} minutes: ${g.finished} of ${g.count} finished`,
          highlight: best.rate !== worst.rate && g === best,
        })),
      }
    },
  },
  {
    id: 'early-start',
    question: 'Does starting early pay off?',
    missing: ({ days, todayKey }) =>
      firstMissing({ have: getStarts(days, todayKey).length, need: 8, text: 'full days with focus' }),
    find: ({ days, todayKey }) => {
      const starts = getStarts(days, todayKey).sort((a, b) => a.minute - b.minute)
      const half = Math.floor(starts.length / 2)
      const early = mean(starts.slice(0, half).map((s) => s.sec))
      const late = mean(starts.slice(-half).map((s) => s.sec))
      const cut = Math.round(getMedian(starts.map((s) => s.minute)) / 15) * 15
      const time = new Date(1970, 0, 4, 0, cut).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
      const gap = Math.abs(early - late)
      const matters = gap > Math.max(early, late) * 0.1
      return {
        answer: !matters ? 'Not really' : early > late ? 'Yes, it does' : 'No, late starts win',
        detail: matters
          ? `On days you start before about ${time} you focus ${formatMinutes(gap)} ${early > late ? 'more' : 'less'}.`
          : `Whether you start before or after ${time}, you end up with about the same focus.`,
        bars: [
          {
            label: `Early · ${formatMinutes(early)}`,
            value: early,
            text: `Your ${plural(half, 'earliest start')}: ${formatMinutes(early)} on average`,
            highlight: matters && early > late,
          },
          {
            label: `Late · ${formatMinutes(late)}`,
            value: late,
            text: `Your ${plural(half, 'latest start')}: ${formatMinutes(late)} on average`,
            highlight: matters && late > early,
          },
        ],
      }
    },
  },
  {
    id: 'sound',
    question: 'Do you focus better with sound?',
    missing: ({ sessions }) => {
      const { on, off } = splitBySound(sessions)
      return on.length < 4
        ? { have: on.length, need: 4, text: 'sessions with background sound' }
        : firstMissing({ have: off.length, need: 4, text: 'sessions in silence' })
    },
    find: ({ sessions }) => {
      const { on, off } = splitBySound(sessions)
      const rate = (list: FocusSession[]) =>
        percent(list.filter((s) => s.stops === 0 && s.outcome === 'finished').length, list.length)
      const withSound = rate(on)
      const silent = rate(off)
      const matters = Math.abs(withSound - silent) >= 10
      return {
        answer: !matters ? 'No real difference' : withSound > silent ? 'Yes, sound helps' : 'Silence suits you',
        detail: `You finish ${withSound}% of sessions without stopping with sound on, and ${silent}% in silence.`,
        bars: [
          {
            label: `Sound · ${withSound}%`,
            value: withSound,
            text: `${plural(on.length, 'session')} with sound`,
            highlight: matters && withSound > silent,
          },
          {
            label: `Silence · ${silent}%`,
            value: silent,
            text: `${plural(off.length, 'session')} in silence`,
            highlight: matters && silent > withSound,
          },
        ],
      }
    },
  },
  {
    id: 'all-together',
    question: 'What does all your focus add up to?',
    missing: ({ days }) =>
      firstMissing({
        have: Math.floor(days.reduce((a, d) => a + d.netFocusSec, 0) / 3600),
        need: 5,
        text: 'hours of focus',
      }),
    find: ({ days, keys }) => {
      const sec = days.reduce((a, d) => a + d.netFocusSec, 0)
      const hours = sec / 3600
      const same =
        hours < 16
          ? `${plural(Math.floor(hours / 2), 'two-hour film')}, back to back`
          : hours < 120
            ? `${plural(Math.floor(hours / 8), 'full working day')} with no meetings`
            : `${plural(Math.floor(hours / 40), 'full working week')} with no meetings`
      const since = toDate(keys[0]).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
      return { answer: formatMinutes(sec), detail: `The same as ${same}. All since ${since}.` }
    },
  },
]

/** Planned lengths tried at least three times, with how often they were finished. */
function getLengthGroups(sessions: FocusSession[]) {
  const groups = new Map<number, { count: number; finished: number }>()
  for (const s of sessions) {
    if (s.plannedSec === undefined || s.plannedSec < 60) continue
    const minutes = Math.round(s.plannedSec / 60)
    const g = groups.get(minutes) ?? { count: 0, finished: 0 }
    g.count++
    if (s.outcome === 'finished') g.finished++
    groups.set(minutes, g)
  }
  return [...groups]
    .filter(([, g]) => g.count >= 3)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5)
    .map(([minutes, g]) => ({ minutes, ...g, rate: percent(g.finished, g.count) }))
    .sort((a, b) => a.minutes - b.minutes)
}

function splitBySound(sessions: FocusSession[]) {
  const known = sessions.filter((s) => s.sound !== undefined && s.stops !== undefined)
  return {
    on: known.filter((s) => s.sound !== 'off'),
    off: known.filter((s) => s.sound === 'off'),
  }
}

/** When each finished day's focus began. */
function getStarts(days: DailyStats[], todayKey: string) {
  return days
    .filter((d) => d.dateKey !== todayKey && d.netFocusSec > 0)
    .flatMap((d) => {
      const first = getSessions(d)[0]
      if (!first) return []
      const at = new Date(first.startedAt)
      return [{ minute: at.getHours() * 60 + at.getMinutes(), sec: d.netFocusSec }]
    })
}

export function getDiscoveries(history: History, todayKey: string): Discovery[] {
  const keys = getRecordedKeys(history)
  const days = keys.map((k) => history[k])
  const evidence: Evidence = {
    history,
    todayKey,
    keys,
    days,
    sessions: days.flatMap(getSessions),
  }
  return QUESTIONS.map(({ id, question, missing, find }) => {
    const gap = missing(evidence)
    const finding = gap ? { answer: '', detail: '' } : find(evidence)
    return { id, question, missing: gap, bars: [], ...finding }
  })
}

/* ==================== PERSONAL BESTS ==================== */

export interface PersonalBest {
  id: string
  label: string
  value: string
  when: string
  isNow: boolean
  opens?: { range: ProgressRange; key: string }
}

const isStreakDay = (day: DailyStats | undefined) =>
  Boolean(day && (day.completedPomodoros > 0 || day.netFocusSec >= 30))

export function getPersonalBests(history: History, todayKey: string): PersonalBest[] {
  const keys = getRecordedKeys(history)
  if (keys.length === 0) return []
  const date = (key: string) =>
    key === todayKey
      ? 'Today'
      : toDate(key).toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          ...(key.slice(0, 4) === todayKey.slice(0, 4) ? {} : { year: 'numeric' }),
        })

  const bests: PersonalBest[] = []
  const add = (
    id: string,
    label: string,
    value: string,
    key: string,
    range: ProgressRange = 'day'
  ) => {
    const period = getPeriod(range, getOffsetOf(range, key, todayKey), todayKey)
    bests.push({
      id,
      label,
      value,
      when: range === 'day' ? date(key) : period.title,
      isNow: period.isCurrent,
      opens: { range, key },
    })
  }

  const topDay = keys.reduce((a, b) =>
    history[b].netFocusSec > history[a].netFocusSec ? b : a
  )
  if (history[topDay].netFocusSec > 0) {
    add('day', 'Best day', formatMinutes(history[topDay].netFocusSec), topDay)
  }

  const weeks = new Map<number, { sec: number; key: string }>()
  for (const key of keys) {
    const offset = getOffsetOf('week', key, todayKey)
    weeks.set(offset, { sec: (weeks.get(offset)?.sec ?? 0) + history[key].netFocusSec, key })
  }
  const topWeek = [...weeks.values()].reduce((a, b) => (b.sec > a.sec ? b : a))
  if (weeks.size > 1 && topWeek.sec > 0) {
    add('week', 'Best week', formatMinutes(topWeek.sec), topWeek.key, 'week')
  }

  const sessions = keys
    .flatMap((k) => getSessions(history[k]))
    .filter((s) => s.outcome !== 'abandoned')
  if (sessions.length > 0) {
    const longest = sessions.reduce((a, b) => (b.sec > a.sec ? b : a))
    add('session', 'Longest session', formatMinutes(longest.sec), longest.dateKey)
  }

  const busiest = keys.reduce((a, b) =>
    history[b].completedPomodoros > history[a].completedPomodoros ? b : a
  )
  if (history[busiest].completedPomodoros > 0) {
    add('count', 'Most sessions in a day', String(history[busiest].completedPomodoros), busiest)
  }

  let run = 0
  let longestRun = { days: 0, end: keys[0] }
  for (let key = keys[0]; key <= todayKey; key = shiftKey(key, 1)) {
    run = isStreakDay(history[key]) ? run + 1 : 0
    if (run > longestRun.days) longestRun = { days: run, end: key }
  }
  if (longestRun.days > 0) {
    // A run that reached yesterday can still grow today
    const isNow = longestRun.end >= shiftKey(todayKey, -1)
    bests.push({
      id: 'streak',
      label: 'Longest streak',
      value: plural(longestRun.days, 'day'),
      when: isNow ? 'Still going' : `Ended ${date(longestRun.end)}`,
      isNow,
    })
  }
  return bests
}

/* ==================== OPENED CARDS ==================== */

const OPENED_KEY = 'flockfocus_discoveries_v1'

/** The questions whose answer the user has already looked at. */
export function loadOpenedDiscoveries(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(OPENED_KEY) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

export function saveOpenedDiscoveries(ids: string[]) {
  try {
    localStorage.setItem(OPENED_KEY, JSON.stringify(ids))
  } catch {
    // They will ask to be opened again next time
  }
}
