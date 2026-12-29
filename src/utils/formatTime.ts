import type { DailyStats, WastedBreakdown } from '../types/pomodoro'

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getTotalWastedSec(wasted: WastedBreakdown): number {
  return (
    wasted.breakOvertimeSec +
    wasted.abandonedSec +
    wasted.tabAwaySec +
    wasted.manualDistractionSec
  )
}

export function createEmptyDayStats(dateKey: string = getTodayKey()): DailyStats {
  return {
    dateKey,
    netFocusSec: 0,
    netBreakSec: 0,
    pausedSec: 0,
    wasted: {
      breakOvertimeSec: 0,
      abandonedSec: 0,
      tabAwaySec: 0,
      manualDistractionSec: 0,
    },
    completedPomodoros: 0,
    xp: 0,
    coinsEarned: 0,
    timeline: [],
    spans: [],
  }
}

export function formatClockParts(totalSeconds: number): {
  minutes: string
  seconds: string
} {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return {
    minutes: String(mins).padStart(2, '0'),
    seconds: String(secs).padStart(2, '0'),
  }
}

export function formatClockString(totalSeconds: number): string {
  const { minutes, seconds } = formatClockParts(totalSeconds)
  return `${minutes}:${seconds}`
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  if (safe === 0) return '0s'
  const hours = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60

  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
  }
  if (mins > 0) {
    return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`
  }
  return `${secs}s`
}

export function formatCompactDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60

  if (hours > 0) return `${hours}h ${mins}m`
  if (mins > 0) return `${mins}m ${String(secs).padStart(2, '0')}s`
  return `${secs}s`
}

export function formatTimeOfDay(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatEndTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function calculateFocusEfficiency(
  netFocusSec: number,
  pausedSec: number,
  wastedSec: number
): number {
  const denom = netFocusSec + pausedSec + wastedSec
  if (denom <= 0) return 100
  return Math.round((netFocusSec / denom) * 100)
}

export function getEfficiencyBadge(score: number, totalFocusSec: number): {
  label: string
  color: string
  emoji: string
} {
  if (totalFocusSec === 0) {
    return { label: 'Warming Up', color: '#3B82A6', emoji: '✨' }
  }
  if (score >= 90) {
    return { label: 'Laser Mode', color: '#2F8F63', emoji: '🌿' }
  }
  if (score >= 75) {
    return { label: 'Solid Flow', color: '#3B82A6', emoji: '⚡' }
  }
  if (score >= 55) {
    return { label: 'Getting There', color: '#D98A2B', emoji: '🌱' }
  }
  return { label: 'Distracted', color: '#D95D4B', emoji: '👀' }
}

export function getLast7DateKeys(): string[] {
  const keys: string[] = []
  const now = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(now.getDate() - i)
    keys.push(getTodayKey(d))
  }
  return keys
}

export function getShortWeekday(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)
  return date.toLocaleDateString('en-US', { weekday: 'short' })
}
