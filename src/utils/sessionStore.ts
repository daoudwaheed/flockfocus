import type { TimerMode, TimerStatus } from '../types/pomodoro'

const SESSION_KEY = 'flockfocus_session_v2'

/** A closed tab this recent is treated as a refresh: the clock never stopped. */
const REFRESH_GAP_SEC = 60
/** Older than this and the session is no longer worth resuming. */
const STALE_GAP_SEC = 6 * 60 * 60

export interface SessionSnapshot {
  mode: TimerMode
  status: TimerStatus
  remainingSec: number
  phaseTotalSec: number
  cycleIndex: number
  sessionFocusSec: number
  sessionCoins: number
  breakElapsedSec: number
  pauseSec: number
  distractionSec: number
  overtimeSec: number
  overtimeWastedSec: number
}

export interface RestoredSession extends SessionSnapshot {
  /** Count time from this moment, so a refresh does not lose seconds. */
  resumeFrom: number | null
  /** The session was running but is now paused, because the app was closed. */
  heldWhileAway: boolean
  /** How much of the held session passed while the app was closed. */
  awaySec: number
}

const MODES: TimerMode[] = ['focus', 'shortBreak', 'longBreak']
const STATUSES: TimerStatus[] = ['idle', 'running', 'paused', 'overtime', 'distracted']

export function saveSession(snapshot: SessionSnapshot) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...snapshot, savedAt: Date.now() }))
  } catch {
    // ignore
  }
}

export function loadSession(
  getDurationSec: (mode: TimerMode) => number
): RestoredSession {
  const fresh = (mode: TimerMode = 'focus', cycleIndex = 0): RestoredSession => ({
    mode,
    status: 'idle',
    remainingSec: getDurationSec(mode),
    phaseTotalSec: getDurationSec(mode),
    cycleIndex,
    sessionFocusSec: 0,
    sessionCoins: 0,
    breakElapsedSec: 0,
    pauseSec: 0,
    distractionSec: 0,
    overtimeSec: 0,
    overtimeWastedSec: 0,
    resumeFrom: null,
    heldWhileAway: false,
    awaySec: 0,
  })

  let saved: SessionSnapshot & { savedAt: number }
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return fresh()
    saved = JSON.parse(raw)
  } catch {
    return fresh()
  }

  const numbers = [
    saved?.remainingSec,
    saved?.phaseTotalSec,
    saved?.cycleIndex,
    saved?.sessionFocusSec,
    saved?.sessionCoins,
    saved?.breakElapsedSec,
    saved?.pauseSec,
    saved?.distractionSec,
    saved?.overtimeSec,
    saved?.overtimeWastedSec,
    saved?.savedAt,
  ]
  if (
    !numbers.every((n) => Number.isFinite(n) && n >= 0) ||
    !MODES.includes(saved.mode) ||
    !STATUSES.includes(saved.status)
  ) {
    return fresh()
  }

  const gapSec = Math.max(0, (Date.now() - saved.savedAt) / 1000)
  if (gapSec > STALE_GAP_SEC) return fresh()

  const wasRefresh = gapSec <= REFRESH_GAP_SEC
  const session: RestoredSession = {
    ...saved,
    resumeFrom: null,
    heldWhileAway: false,
    awaySec: 0,
  }

  switch (saved.status) {
    case 'idle':
      return fresh(saved.mode, saved.cycleIndex)
    case 'paused':
      return session
    case 'running':
      // A break passes whether or not the app is open. Focus we did not see is not counted.
      if (wasRefresh || saved.mode !== 'focus') {
        return { ...session, resumeFrom: saved.savedAt }
      }
      return {
        ...session,
        status: 'paused',
        heldWhileAway: true,
        awaySec: Math.min(Math.round(gapSec), saved.remainingSec),
      }
    case 'distracted':
      return wasRefresh
        ? { ...session, resumeFrom: saved.savedAt }
        : { ...session, status: 'paused', distractionSec: 0 }
    case 'overtime':
      return wasRefresh
        ? { ...session, resumeFrom: saved.savedAt }
        : fresh('focus', saved.cycleIndex)
  }
}
