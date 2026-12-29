import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  DEFAULT_SETTINGS,
  type CompanionId,
  type DailyStats,
  type FarmDecorId,
  type FarmState,
  type InfrastructureId,
  type LeaveIntent,
  type MascotAlert,
  type PresetConfig,
  type SheepBreedId,
  type TimelineEvent,
  type TimerMode,
  type TimerSettings,
  type TimerStatus,
} from '../types/pomodoro'
import {
  calculateFarmRates,
  calculateSessionHarvestBonus,
  createInitialFarmState,
  FARM_DECOR_CATALOG,
  getBulkSheepCost,
  getFlockCapacity,
  getSheepdogCost,
  getUpgradeCost,
  SHEEP_NAMES,
} from '../utils/farmEconomy'
import {
  createEmptyDayStats,
  formatClockString,
  formatDuration,
  getTodayKey,
  getTotalWastedSec,
} from '../utils/formatTime'
import { getCompanion, toCompanionId } from '../utils/companions'
import { addSpan, reclaimWasted, wasteFocusSince } from '../utils/daySpans'
import { saveOpenedDiscoveries } from '../utils/discoveries'
import { notifyIfAway } from '../utils/notifications'
import { say, type Cue } from '../utils/phrases'
import { EMPTY_FOCUS_LOG, loadSession, saveSession, type FocusLog } from '../utils/sessionStore'
import { soundEngine } from '../utils/soundEngine'
import { startTicker } from '../utils/ticker'

/** Leaving a focus session shorter than this does not need a confirmation. */
const CONFIRM_LEAVE_AFTER_SEC = 30
/** Past this, a break was not overrun: the app was left open. */
const MAX_OVERTIME_SEC = 30 * 60
/** Log entries kept per day. The progress report reads them, so a busy day must fit. */
const MAX_DAY_EVENTS = 300

const STORAGE_KEYS = {
  settings: 'flockfocus_settings_v2',
  history: 'flockfocus_history_v2',
  task: 'flockfocus_task_v2',
  farm: 'flockfocus_farm_v2',
}

/** Settings saved before the current cast still name the old companions and what they wore. */
function updateCompanion(saved: Record<string, unknown>): Partial<TimerSettings> {
  const { woolColor: _wool, skinTone: _skin, ...kept } = saved
  const next = kept as Partial<TimerSettings>
  next.activeCompanion = toCompanionId(saved.activeCompanion) ?? DEFAULT_SETTINGS.activeCompanion
  if (saved.mascotAccessory === 'auto') next.mascotAccessory = 'none'
  if (!saved.coats) {
    next.coats = {}
    // The bell came with the old sheep, it was not a choice
    if (saved.mascotNeckwear === 'cowbell') next.mascotNeckwear = 'none'
  }
  return next
}

function loadSettings(): TimerSettings {
  // Until the user chooses, the snow follows their reduced-motion preference
  const defaults: TimerSettings = {
    ...DEFAULT_SETTINGS,
    snowfall: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings)
    if (!raw) {
      return {
        ...defaults,
        darkMode: window.matchMedia('(prefers-color-scheme: dark)').matches,
      }
    }
    return { ...defaults, ...updateCompanion(JSON.parse(raw)) }
  } catch {
    return defaults
  }
}

function loadHistory(): Record<string, DailyStats> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history)
    if (!raw) return {}
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

function loadFarm(): FarmState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.farm)
    if (!raw) return createInitialFarmState()
    const parsed = JSON.parse(raw) as Partial<FarmState>
    const base = createInitialFarmState()
    return {
      ...base,
      ...parsed,
      upgrades: { ...base.upgrades, ...(parsed.upgrades ?? {}) },
      decor: Array.isArray(parsed.decor) ? parsed.decor : base.decor,
      sheep:
        Array.isArray(parsed.sheep) && parsed.sheep.length > 0
          ? parsed.sheep
          : base.sheep,
      unlockedCompanions: [
        ...new Set([
          ...base.unlockedCompanions,
          ...(Array.isArray(parsed.unlockedCompanions) ? parsed.unlockedCompanions : [])
            .map(toCompanionId)
            .filter((id) => id !== null),
        ]),
      ],
    }
  } catch {
    return createInitialFarmState()
  }
}

function loadTask(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.task) ?? ''
  } catch {
    return ''
  }
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function getModeDurationSec(mode: TimerMode, settings: TimerSettings): number {
  switch (mode) {
    case 'focus':
      return Math.max(5, settings.focusDurationSec)
    case 'shortBreak':
      return Math.max(5, settings.shortBreakDurationSec)
    case 'longBreak':
      return Math.max(5, settings.longBreakDurationSec)
  }
}

export function usePomodoroEngine(onCelebrate?: () => void) {
  const [settings, setSettings] = useState<TimerSettings>(loadSettings)
  const [history, setHistory] = useState<Record<string, DailyStats>>(loadHistory)
  const [farm, setFarm] = useState<FarmState>(loadFarm)
  const [currentTask, setCurrentTask] = useState<string>(loadTask)

  // Pick up where the last page load left off
  const [restored] = useState(() => {
    const initial = loadSettings()
    return loadSession((m) => getModeDurationSec(m, initial))
  })

  const [mode, setMode] = useState<TimerMode>(restored.mode)
  const [status, setStatus] = useState<TimerStatus>(restored.status)
  const [remainingSec, setRemainingSec] = useState<number>(restored.remainingSec)
  // Fixed when a phase is set up, so changing settings mid-session cannot move the ring
  const [phaseTotalSec, setPhaseTotalSec] = useState<number>(restored.phaseTotalSec)
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [cycleIndex, setCycleIndex] = useState<number>(restored.cycleIndex)

  const [sessionFocusSec, setSessionFocusSec] = useState<number>(restored.sessionFocusSec)
  const [currentPauseSec, setCurrentPauseSec] = useState<number>(restored.pauseSec)
  const [overtimeSec, setOvertimeSec] = useState<number>(restored.overtimeSec)
  const [currentDistractionSec, setCurrentDistractionSec] = useState<number>(
    restored.distractionSec
  )
  const [recentCoinTick, setRecentCoinTick] = useState<number>(0)
  const [celebrating, setCelebrating] = useState<boolean>(false)
  const [mascotAlert, setMascotAlert] = useState<MascotAlert | null>(() =>
    restored.heldWhileAway
      ? {
          id: Date.now(),
          mood: 'encouragement',
          message: `Welcome back! Your session is held at ${formatClockString(restored.remainingSec)}.`,
          reclaimableSec: restored.awaySec,
        }
      : null
  )
  const [leaveIntent, setLeaveIntent] = useState<LeaveIntent | null>(null)

  // Accurate wall-clock refs
  const lastTickRef = useRef<number>(0)
  const remainderMsRef = useRef<number>(0)
  const coinRemainderRef = useRef<number>(0)
  const resumeFromRef = useRef<number | null>(restored.resumeFrom)
  const statusBeforePromptRef = useRef<TimerStatus>('idle')
  const reclaimSourceRef = useRef<'tab' | 'closed'>(restored.heldWhileAway ? 'closed' : 'tab')
  const sessionCoinsRef = useRef<number>(restored.sessionCoins)
  const tabHiddenAtRef = useRef<number | null>(null)
  const overtimeNudgedRef = useRef<boolean>(restored.overtimeWastedSec > 0)
  const currentPauseRef = useRef<number>(restored.pauseSec)
  const currentDistractionRef = useRef<number>(restored.distractionSec)
  const currentOvertimeWastedRef = useRef<number>(restored.overtimeWastedSec)
  const sessionFocusRef = useRef<number>(restored.sessionFocusSec)
  const focusLogRef = useRef<FocusLog>(restored.focusLog)
  const currentBreakElapsedRef = useRef<number>(restored.breakElapsedSec)
  const celebrateTimeoutRef = useRef<number | null>(null)
  const alertTimeoutRef = useRef<number | null>(null)

  const stateRef = useRef({
    mode,
    status,
    remainingSec,
    phaseTotalSec,
    settings,
    farm,
    cycleIndex,
    currentTask,
    overtimeSec,
  })
  useEffect(() => {
    stateRef.current = {
      mode,
      status,
      remainingSec,
      phaseTotalSec,
      settings,
      farm,
      cycleIndex,
      currentTask,
      overtimeSec,
    }
  }, [
    mode,
    status,
    remainingSec,
    phaseTotalSec,
    settings,
    farm,
    cycleIndex,
    currentTask,
    overtimeSec,
  ])

  // Roll "today" over at midnight, even if the app stays open
  const [todayKey, setTodayKey] = useState<string>(() => getTodayKey())
  useEffect(() => {
    const sync = () => setTodayKey(getTodayKey())
    const intervalId = window.setInterval(sync, 30_000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  const todayStats: DailyStats = useMemo(() => {
    const raw = history[todayKey]
    if (!raw) return createEmptyDayStats(todayKey)
    return { ...createEmptyDayStats(todayKey), ...raw }
  }, [history, todayKey])

  const totalWastedSec = useMemo(
    () => getTotalWastedSec(todayStats.wasted),
    [todayStats.wasted]
  )

  const streakDays = useMemo(() => {
    let streak = 0
    const [y, m, dNum] = todayKey.split('-').map(Number)
    for (let i = 0; i < 365; i++) {
      const d = new Date(y, (m || 1) - 1, (dNum || 1) - i)
      const key = getTodayKey(d)
      const day = history[key]
      const hasFocus = day && (day.completedPomodoros > 0 || day.netFocusSec >= 30)
      if (hasFocus) {
        streak++
      } else if (i === 0) {
        continue
      } else {
        break
      }
    }
    return streak
  }, [history, todayKey])

  const pushAlert = useCallback(
    (
      mood: MascotAlert['mood'],
      message: string,
      reclaimableSec?: number,
      durationMs = 6500
    ) => {
      if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current)
      setMascotAlert({
        id: Date.now(),
        mood,
        message,
        reclaimableSec,
      })
      alertTimeoutRef.current = window.setTimeout(() => {
        setMascotAlert(null)
      }, durationMs)
    },
    []
  )

  /** An alert in the words of whoever keeps the user company. */
  const speak = useCallback(
    (
      mood: MascotAlert['mood'],
      cue: Cue,
      facts?: { coins?: number; time?: string },
      reclaimableSec?: number,
      durationMs?: number
    ) =>
      pushAlert(
        mood,
        say(stateRef.current.settings.activeCompanion, cue, facts),
        reclaimableSec,
        durationMs
      ),
    [pushAlert]
  )

  const dismissAlert = useCallback(() => {
    if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current)
    setMascotAlert(null)
  }, [])

  const armTimer = useCallback((nextMode: TimerMode, withSettings: TimerSettings) => {
    const durationSec = getModeDurationSec(nextMode, withSettings)
    setMode(nextMode)
    setRemainingSec(durationSec)
    setPhaseTotalSec(durationSec)
    // An offer to reclaim time belongs to the session it was made for
    setMascotAlert((prev) => (prev?.reclaimableSec ? null : prev))
  }, [])

  const mutateToday = useCallback((updater: (day: DailyStats) => DailyStats) => {
    const key = getTodayKey()
    setHistory((prev) => {
      const current = prev[key]
        ? { ...createEmptyDayStats(key), ...prev[key] }
        : createEmptyDayStats(key)
      return { ...prev, [key]: updater(current) }
    })
  }, [])

  const grantCoins = useCallback(
    (amount: number, playChime = false) => {
      const whole = Math.floor(amount)
      if (whole <= 0) return
      setFarm((prev) => ({
        ...prev,
        coins: prev.coins + whole,
        lifetimeCoins: prev.lifetimeCoins + whole,
      }))
      mutateToday((day) => ({
        ...day,
        coinsEarned: (day.coinsEarned ?? 0) + whole,
      }))
      setRecentCoinTick((t) => t + 1)
      if (playChime) {
        soundEngine.playCoin()
      }
    },
    [mutateToday]
  )

  const appendTimelineEvent = useCallback(
    (event: Omit<TimelineEvent, 'id' | 'timestamp'>) => {
      if (event.durationSec <= 0) return
      mutateToday((day) => ({
        ...day,
        timeline: [
          {
            ...event,
            id: makeId(),
            timestamp: Date.now(),
          },
          ...day.timeline,
        ].slice(0, MAX_DAY_EVENTS),
      }))
    },
    [mutateToday]
  )

  const clearFocusSession = useCallback(() => {
    sessionFocusRef.current = 0
    sessionCoinsRef.current = 0
    focusLogRef.current = EMPTY_FOCUS_LOG
    setSessionFocusSec(0)
  }, [])

  /** Counts a pause, distraction or tab switch against the current focus session. */
  const countStop = useCallback(() => {
    if (sessionFocusRef.current <= 0) return
    const log = focusLogRef.current
    focusLogRef.current = {
      ...log,
      stops: log.stops + 1,
      firstStopSec: log.firstStopSec ?? sessionFocusRef.current,
    }
  }, [])

  /** What the progress report needs to know about the focus session that is ending. */
  const describeFocusSession = useCallback(() => {
    const s = stateRef.current
    const log = focusLogRef.current
    return {
      task: s.currentTask.trim() || undefined,
      startedAt: log.startedAt ?? undefined,
      plannedSec: s.phaseTotalSec,
      stops: log.stops,
      stoppedSec: log.stoppedSec,
      firstStopSec: log.firstStopSec ?? undefined,
      sound: s.settings.soundEnabled ? s.settings.ambientSound : ('off' as const),
    }
  }, [])

  const flushSubIntervals = useCallback(() => {
    if (currentPauseRef.current >= 2) {
      appendTimelineEvent({
        type: 'pause',
        durationSec: currentPauseRef.current,
        label: 'Paused timer',
      })
    }
    currentPauseRef.current = 0
    setCurrentPauseSec(0)

    if (currentDistractionRef.current >= 2) {
      appendTimelineEvent({
        type: 'distracted',
        durationSec: currentDistractionRef.current,
        label: 'Logged distraction',
      })
    }
    currentDistractionRef.current = 0
    setCurrentDistractionSec(0)

    if (currentOvertimeWastedRef.current >= 1) {
      appendTimelineEvent({
        type: 'overtime',
        durationSec: currentOvertimeWastedRef.current,
        label: 'Break overtime drift',
      })
    }
    currentOvertimeWastedRef.current = 0
    setOvertimeSec(0)
    overtimeNudgedRef.current = false
  }, [appendTimelineEvent])

  // Persist everything cleanly
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings))
    } catch {
      // ignore
    }
  }, [settings])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history))
    } catch {
      // ignore
    }
  }, [history])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.farm, JSON.stringify(farm))
    } catch {
      // ignore
    }
  }, [farm])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.task, currentTask)
    } catch {
      // ignore
    }
  }, [currentTask])

  useEffect(() => {
    saveSession({
      mode,
      status,
      remainingSec,
      phaseTotalSec,
      cycleIndex,
      sessionFocusSec,
      sessionCoins: sessionCoinsRef.current,
      breakElapsedSec: currentBreakElapsedRef.current,
      pauseSec: currentPauseSec,
      distractionSec: currentDistractionSec,
      overtimeSec,
      overtimeWastedSec: currentOvertimeWastedRef.current,
      focusLog: focusLogRef.current,
    })
  }, [
    mode,
    status,
    remainingSec,
    phaseTotalSec,
    cycleIndex,
    sessionFocusSec,
    currentPauseSec,
    currentDistractionSec,
    overtimeSec,
  ])

  useEffect(() => {
    if (!restored.heldWhileAway) return
    alertTimeoutRef.current = window.setTimeout(() => setMascotAlert(null), 20_000)
    return () => {
      if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current)
    }
  }, [restored])

  // Browsers keep audio locked until the first interaction after a page load
  useEffect(() => {
    const unlock = () => soundEngine.unlock()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  // Sync theme & sound engine
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode)
  }, [settings.darkMode])

  useEffect(() => {
    soundEngine.configure(settings.soundEnabled, settings.soundVolume)
  }, [settings.soundEnabled, settings.soundVolume])

  useEffect(() => {
    const shouldPlayAmbient =
      settings.ambientSound !== 'off' &&
      settings.soundEnabled &&
      status === 'running' &&
      mode === 'focus'
    if (shouldPlayAmbient) {
      soundEngine.setAmbient(settings.ambientSound)
    } else {
      soundEngine.stopAmbient()
    }
  }, [settings.ambientSound, settings.soundEnabled, status, mode])

  useEffect(() => {
    return () => {
      soundEngine.stopAmbient()
    }
  }, [])

  // Dynamic browser tab title
  useEffect(() => {
    if (status === 'overtime') {
      document.title = `⚠️ +${formatClockString(overtimeSec)} Wasting Time! • FlockFocus`
    } else if (status === 'distracted') {
      document.title = `😵 +${formatClockString(currentDistractionSec)} Distracted • FlockFocus`
    } else if (status === 'paused') {
      document.title = `⏸ ${formatClockString(remainingSec)} Paused • FlockFocus`
    } else if (status === 'running') {
      const icon = mode === 'focus' ? getCompanion(settings.activeCompanion).emoji : '☕'
      const verb = mode === 'focus' ? 'Focus' : 'Break'
      document.title = `${icon} ${formatClockString(remainingSec)} ${verb} • FlockFocus`
    } else {
      document.title = 'FlockFocus — Sheep Farm Pomodoro'
    }
  }, [status, mode, remainingSec, overtimeSec, currentDistractionSec, settings.activeCompanion])

  const triggerCelebration = useCallback(() => {
    setCelebrating(true)
    if (celebrateTimeoutRef.current) clearTimeout(celebrateTimeoutRef.current)
    celebrateTimeoutRef.current = window.setTimeout(() => {
      setCelebrating(false)
    }, 3600)
    onCelebrate?.()
  }, [onCelebrate])

  const completeCurrentSession = useCallback(
    (isSkipped = false) => {
      const {
        mode: curMode,
        settings: curSettings,
        farm: curFarm,
        cycleIndex: curCycle,
        currentTask: taskLabel,
      } = stateRef.current

      flushSubIntervals()

      if (curMode === 'focus') {
        const focusedSec = sessionFocusRef.current
        const grazedCoins = sessionCoinsRef.current
        const details = describeFocusSession()
        clearFocusSession()

        let harvestBonus = 0
        if (!isSkipped && focusedSec > 0) {
          harvestBonus = calculateSessionHarvestBonus(focusedSec, curFarm)
          grantCoins(harvestBonus, false)
        }
        const totalSessionCoins = grazedCoins + harvestBonus

        if (!isSkipped || focusedSec >= 10) {
          const xpBonus = isSkipped ? Math.max(5, Math.floor(focusedSec / 60) * 2) : 25
          mutateToday((day) => ({
            ...day,
            completedPomodoros: day.completedPomodoros + (isSkipped ? 0 : 1),
            xp: day.xp + xpBonus,
            timeline:
              focusedSec > 0
                ? [
                    {
                      id: makeId(),
                      type: (isSkipped
                        ? 'focus_partial'
                        : 'focus_complete') as TimelineEvent['type'],
                      durationSec: focusedSec,
                      timestamp: Date.now(),
                      label: taskLabel.trim()
                        ? taskLabel.trim()
                        : isSkipped
                          ? 'Finished focus early'
                          : 'Completed focus session',
                      coinsEarned: totalSessionCoins > 0 ? totalSessionCoins : undefined,
                      ...details,
                    },
                    ...day.timeline,
                  ].slice(0, MAX_DAY_EVENTS)
                : day.timeline,
          }))
        }

        const nextCycle = isSkipped ? curCycle : curCycle + 1
        setCycleIndex(nextCycle)
        const nextMode: TimerMode =
          !isSkipped && nextCycle % curSettings.sessionsUntilLongBreak === 0
            ? 'longBreak'
            : 'shortBreak'

        armTimer(nextMode, curSettings)

        if (!isSkipped) {
          soundEngine.playCompleteFocus()
          if (curSettings.notifications === 'on') {
            const breakLength = formatDuration(getModeDurationSec(nextMode, curSettings))
            notifyIfAway(
              'Focus complete',
              nextMode === 'longBreak'
                ? `Time for a ${breakLength} long break.`
                : `Time for a ${breakLength} break.`
            )
          }
          triggerCelebration()
          speak('celebrate', 'done', { coins: totalSessionCoins })
        }

        if (curSettings.autoStartBreak && !isSkipped) {
          setStatus('running')
          lastTickRef.current = Date.now()
          remainderMsRef.current = 0
        } else {
          setStatus('idle')
        }
      } else {
        const breakSec = currentBreakElapsedRef.current
        currentBreakElapsedRef.current = 0

        if (breakSec >= 2) {
          appendTimelineEvent({
            type: 'break_complete',
            durationSec: breakSec,
            label: curMode === 'longBreak' ? 'Long break' : 'Short break',
          })
        }

        if (!isSkipped && curSettings.notifications === 'on') {
          notifyIfAway(
            "Break's over",
            curSettings.autoStartFocus
              ? 'Your next focus session has started.'
              : 'Ready for the next focus session?'
          )
        }

        if (isSkipped) {
          armTimer('focus', curSettings)
          setStatus('idle')
        } else if (curSettings.autoStartFocus) {
          soundEngine.playStartFocus()
          armTimer('focus', curSettings)
          setStatus('running')
          lastTickRef.current = Date.now()
          remainderMsRef.current = 0
          speak('encouragement', 'back')
        } else if (curSettings.trackBreakOvertime) {
          soundEngine.playCompleteBreak()
          setStatus('overtime')
          setRemainingSec(0)
          setOvertimeSec(0)
          overtimeNudgedRef.current = false
          currentOvertimeWastedRef.current = 0
          lastTickRef.current = Date.now()
          remainderMsRef.current = 0
          speak('overtime', 'late')
        } else {
          soundEngine.playCompleteBreak()
          armTimer('focus', curSettings)
          setStatus('idle')
          speak('encouragement', 'hello')
        }
      }
    },
    [
      appendTimelineEvent,
      armTimer,
      clearFocusSession,
      describeFocusSession,
      flushSubIntervals,
      grantCoins,
      mutateToday,
      speak,
      triggerCelebration,
    ]
  )

  // Wall-clock accurate 200ms engine loop + live grazing coin accrual
  useEffect(() => {
    const activeStatuses: TimerStatus[] = ['running', 'paused', 'overtime', 'distracted']
    if (!activeStatuses.includes(status)) return

    lastTickRef.current = resumeFromRef.current ?? Date.now()
    remainderMsRef.current = 0
    if (status === 'running') {
      setEndsAt(lastTickRef.current + stateRef.current.remainingSec * 1000)
    }

    const addStoppedTime = (sec: number) => {
      if (sessionFocusRef.current <= 0) return
      const log = focusLogRef.current
      focusLogRef.current = { ...log, stoppedSec: log.stoppedSec + sec }
    }

    return startTicker(() => {
      resumeFromRef.current = null
      const now = Date.now()
      const elapsedMs = now - lastTickRef.current + remainderMsRef.current
      lastTickRef.current = now

      const deltaSec = Math.floor(elapsedMs / 1000)
      remainderMsRef.current = elapsedMs % 1000
      if (deltaSec <= 0) return
      const tickStartSec = (now - remainderMsRef.current) / 1000 - deltaSec

      const s = stateRef.current

      if (
        document.hidden &&
        s.settings.tabGuardEnabled &&
        s.status === 'running' &&
        s.mode === 'focus'
      ) {
        return
      }

      if (s.status === 'running') {
        const usedSec = Math.min(deltaSec, s.remainingSec)
        const nextRem = Math.max(0, s.remainingSec - deltaSec)
        setRemainingSec(nextRem)

        // Only move the end time when it really shifts, so the minute does not flicker
        const nextEnd = now + nextRem * 1000 - remainderMsRef.current
        setEndsAt((prev) =>
          prev !== null && Math.abs(prev - nextEnd) < 1500 ? prev : nextEnd
        )

        if (usedSec > 0) {
          if (s.mode === 'focus') {
            if (focusLogRef.current.startedAt === null) {
              focusLogRef.current = {
                ...focusLogRef.current,
                startedAt: Math.round(tickStartSec * 1000),
              }
            }
            sessionFocusRef.current += usedSec
            setSessionFocusSec(sessionFocusRef.current)
            mutateToday((day) =>
              addSpan(
                { ...day, netFocusSec: day.netFocusSec + usedSec },
                'focus',
                tickStartSec,
                usedSec
              )
            )

            // Live sheep grazing coin accrual!
            const rates = calculateFarmRates(s.farm)
            coinRemainderRef.current += rates.coinsPerSec * usedSec
            const wholeCoins = Math.floor(coinRemainderRef.current)
            if (wholeCoins >= 1) {
              coinRemainderRef.current -= wholeCoins
              sessionCoinsRef.current += wholeCoins
              grantCoins(wholeCoins, false)
            }
          } else {
            currentBreakElapsedRef.current += usedSec
            mutateToday((day) =>
              addSpan(
                { ...day, netBreakSec: day.netBreakSec + usedSec },
                'break',
                tickStartSec,
                usedSec
              )
            )
          }
        }

        if (nextRem === 0) {
          completeCurrentSession(false)
        }
      } else if (s.status === 'paused') {
        currentPauseRef.current += deltaSec
        setCurrentPauseSec(currentPauseRef.current)
        addStoppedTime(deltaSec)
        mutateToday((day) =>
          addSpan(
            { ...day, pausedSec: day.pausedSec + deltaSec },
            'paused',
            tickStartSec,
            deltaSec
          )
        )
      } else if (s.status === 'distracted') {
        currentDistractionRef.current += deltaSec
        setCurrentDistractionSec(currentDistractionRef.current)
        addStoppedTime(deltaSec)
        mutateToday((day) =>
          addSpan(
            {
              ...day,
              wasted: {
                ...day.wasted,
                manualDistractionSec: day.wasted.manualDistractionSec + deltaSec,
              },
            },
            'wasted',
            tickStartSec,
            deltaSec
          )
        )
      } else if (s.status === 'overtime') {
        const prevOt = s.overtimeSec
        const nextOt = Math.min(MAX_OVERTIME_SEC, prevOt + deltaSec)
        setOvertimeSec(nextOt)

        const grace = s.settings.overtimeGraceSec
        const wastedBefore = Math.max(0, prevOt - grace)
        const wastedAfter = Math.max(0, nextOt - grace)
        const newlyWasted = wastedAfter - wastedBefore

        if (newlyWasted > 0) {
          currentOvertimeWastedRef.current += newlyWasted
          mutateToday((day) =>
            addSpan(
              {
                ...day,
                wasted: {
                  ...day.wasted,
                  breakOvertimeSec: day.wasted.breakOvertimeSec + newlyWasted,
                },
              },
              'wasted',
              tickStartSec + (nextOt - prevOt) - newlyWasted,
              newlyWasted
            )
          )

          if (!overtimeNudgedRef.current) {
            overtimeNudgedRef.current = true
            soundEngine.playOvertimeNudge()
            speak('overtime', 'late')
          }
        }

        if (nextOt >= MAX_OVERTIME_SEC) {
          flushSubIntervals()
          armTimer('focus', s.settings)
          setStatus('idle')
          pushAlert('encouragement', 'Looks like you stepped away. Ready when you are.')
        }
      }
    }, 200)
  }, [
    status,
    armTimer,
    completeCurrentSession,
    flushSubIntervals,
    grantCoins,
    mutateToday,
    pushAlert,
    speak,
  ])

  // Strict Tab-Switch Distraction Guard
  useEffect(() => {
    const handleVisibility = () => {
      const s = stateRef.current
      if (!s.settings.tabGuardEnabled || s.status !== 'running' || s.mode !== 'focus') {
        tabHiddenAtRef.current = null
        return
      }

      if (document.hidden) {
        tabHiddenAtRef.current = Date.now()
      } else if (tabHiddenAtRef.current !== null) {
        const returnedAt = Date.now()
        const awaySec = Math.round((returnedAt - tabHiddenAtRef.current) / 1000)
        tabHiddenAtRef.current = null
        lastTickRef.current = returnedAt
        remainderMsRef.current = 0

        if (awaySec >= s.settings.tabGuardGraceSec) {
          soundEngine.playDistracted()
          countStop()
          mutateToday((day) =>
            addSpan(
              {
                ...day,
                wasted: {
                  ...day.wasted,
                  tabAwaySec: day.wasted.tabAwaySec + awaySec,
                },
                timeline: [
                  {
                    id: makeId(),
                    type: 'tab_away' as const,
                    durationSec: awaySec,
                    timestamp: returnedAt,
                    label: 'Switched tab during focus',
                  },
                  ...day.timeline,
                ].slice(0, MAX_DAY_EVENTS),
              },
              'wasted',
              returnedAt / 1000 - awaySec,
              awaySec
            )
          )
          reclaimSourceRef.current = 'tab'
          speak('tab_caught', 'caught', { time: formatDuration(awaySec) }, awaySec, 9500)
        } else if (awaySec > 0) {
          const usedSec = Math.min(awaySec, s.remainingSec)
          const nextRem = Math.max(0, s.remainingSec - awaySec)
          setRemainingSec(nextRem)
          sessionFocusRef.current += usedSec
          setSessionFocusSec(sessionFocusRef.current)
          mutateToday((day) =>
            addSpan(
              { ...day, netFocusSec: day.netFocusSec + usedSec },
              'focus',
              returnedAt / 1000 - awaySec,
              usedSec
            )
          )
          if (nextRem === 0) {
            completeCurrentSession(false)
          }
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [completeCurrentSession, countStop, mutateToday, speak])

  // ==================== TIMER CONTROLS ====================
  const startTimer = useCallback(() => {
    setLeaveIntent(null)
    if (status === 'overtime') {
      flushSubIntervals()
      armTimer('focus', settings)
      setStatus('running')
      lastTickRef.current = Date.now()
      remainderMsRef.current = 0
      soundEngine.playStartFocus()
      speak('encouragement', 'back')
      return
    }

    if (status === 'paused' || status === 'distracted') {
      const wasDistracted = status === 'distracted'
      flushSubIntervals()
      setStatus('running')
      lastTickRef.current = Date.now()
      remainderMsRef.current = 0
      soundEngine.playResume()
      if (wasDistracted) {
        speak('encouragement', 'back')
      }
      return
    }

    if (status === 'idle') {
      setStatus('running')
      lastTickRef.current = Date.now()
      remainderMsRef.current = 0
      if (mode === 'focus') {
        soundEngine.playStartFocus()
      } else {
        soundEngine.playStartBreak()
      }
    }
  }, [armTimer, flushSubIntervals, mode, settings, speak, status])

  const pauseTimer = useCallback(() => {
    if (status !== 'running') return
    // "Back at it" no longer holds. A question about lost time still does
    setMascotAlert((prev) => (prev?.reclaimableSec ? prev : null))
    soundEngine.playPause()
    countStop()
    currentPauseRef.current = 0
    setCurrentPauseSec(0)
    setStatus('paused')
    lastTickRef.current = Date.now()
    remainderMsRef.current = 0
  }, [countStop, status])

  const toggleStartPause = useCallback(() => {
    if (status === 'running') {
      pauseTimer()
    } else {
      startTimer()
    }
  }, [pauseTimer, startTimer, status])

  const toggleDistracted = useCallback(() => {
    if (status === 'distracted') {
      startTimer()
      return
    }
    if (mode !== 'focus' || (status !== 'running' && status !== 'paused')) return
    flushSubIntervals()
    soundEngine.playDistracted()
    // Coming from a pause, this stop is already counted
    if (status === 'running') countStop()
    currentDistractionRef.current = 0
    setCurrentDistractionSec(0)
    setStatus('distracted')
    lastTickRef.current = Date.now()
    remainderMsRef.current = 0
    speak('overtime', 'distracted')
  }, [countStop, flushSubIntervals, mode, speak, startTimer, status])

  /** Holds an unfinished focus session and asks what to do with it. */
  const confirmLeave = useCallback(
    (intent: LeaveIntent): boolean => {
      if (mode !== 'focus' || sessionFocusRef.current < CONFIRM_LEAVE_AFTER_SEC) return false
      statusBeforePromptRef.current = status
      if (status === 'running') setStatus('paused')
      setLeaveIntent(intent)
      return true
    },
    [mode, status]
  )

  const cancelLeave = useCallback(() => {
    if (statusBeforePromptRef.current === 'running') {
      startTimer()
    } else {
      setLeaveIntent(null)
    }
  }, [startTimer])

  const finishLeaving = useCallback(
    (intent: LeaveIntent | null) => {
      setStatus('idle')
      if (intent?.kind === 'mode') {
        armTimer(intent.mode, settings)
      } else {
        armTimer(intent?.kind === 'skip' ? 'shortBreak' : 'focus', settings)
      }
    },
    [armTimer, settings]
  )

  const requestReset = useCallback(() => {
    soundEngine.playClick()
    if (confirmLeave({ kind: 'reset' })) return
    flushSubIntervals()
    clearFocusSession()
    currentBreakElapsedRef.current = 0
    setStatus('idle')
    armTimer(mode, settings)
  }, [armTimer, clearFocusSession, confirmLeave, flushSubIntervals, mode, settings])

  const abandonFocusSession = useCallback(() => {
    const lostSec = sessionFocusRef.current
    const details = describeFocusSession()
    setLeaveIntent(null)
    flushSubIntervals()
    clearFocusSession()

    if (lostSec > 0) {
      soundEngine.playDistracted()
      mutateToday((day) => ({
        ...(details.startedAt ? wasteFocusSince(day, details.startedAt / 1000) : day),
        netFocusSec: Math.max(0, day.netFocusSec - lostSec),
        wasted: {
          ...day.wasted,
          abandonedSec: day.wasted.abandonedSec + lostSec,
        },
        timeline: [
          {
            id: makeId(),
            type: 'abandoned' as const,
            durationSec: lostSec,
            timestamp: Date.now(),
            label: currentTask.trim()
              ? `Abandoned: ${currentTask.trim()}`
              : 'Abandoned focus session',
            ...details,
          },
          ...day.timeline,
        ].slice(0, MAX_DAY_EVENTS),
      }))
      pushAlert(
        'abandoned',
        `Moved ${formatDuration(lostSec)} to Abandoned. Fresh start — you got the next one! 🌱`
      )
    }

    finishLeaving(leaveIntent)
  }, [
    clearFocusSession,
    currentTask,
    describeFocusSession,
    finishLeaving,
    flushSubIntervals,
    leaveIntent,
    mutateToday,
    pushAlert,
  ])

  const finishEarlyKeepFocus = useCallback(() => {
    const keptSec = sessionFocusRef.current
    const keptCoins = sessionCoinsRef.current
    const keptMessage = `Kept ${formatDuration(keptSec)} in Net Focus ✨`
    setLeaveIntent(null)

    if (leaveIntent?.kind === 'skip') {
      completeCurrentSession(true)
      pushAlert('encouragement', keptMessage)
      return
    }

    const details = describeFocusSession()
    flushSubIntervals()
    clearFocusSession()

    if (keptSec > 0) {
      soundEngine.playResume()
      appendTimelineEvent({
        type: 'focus_partial',
        durationSec: keptSec,
        label: currentTask.trim()
          ? `${currentTask.trim()} (partial)`
          : 'Saved partial focus',
        coinsEarned: keptCoins > 0 ? keptCoins : undefined,
        ...details,
      })
      pushAlert('encouragement', keptMessage)
    }

    finishLeaving(leaveIntent)
  }, [
    appendTimelineEvent,
    clearFocusSession,
    completeCurrentSession,
    currentTask,
    describeFocusSession,
    finishLeaving,
    flushSubIntervals,
    leaveIntent,
    pushAlert,
  ])

  const switchMode = useCallback(
    (nextMode: TimerMode) => {
      if (nextMode === mode && status !== 'overtime') return
      soundEngine.playClick()
      if (confirmLeave({ kind: 'mode', mode: nextMode })) return
      flushSubIntervals()
      if (mode === 'focus' && sessionFocusRef.current >= 5) {
        appendTimelineEvent({
          type: 'focus_partial',
          durationSec: sessionFocusRef.current,
          label: currentTask.trim() || 'Partial focus block',
          coinsEarned: sessionCoinsRef.current > 0 ? sessionCoinsRef.current : undefined,
          ...describeFocusSession(),
        })
      }
      clearFocusSession()
      currentBreakElapsedRef.current = 0
      setStatus('idle')
      armTimer(nextMode, settings)
    },
    [
      appendTimelineEvent,
      armTimer,
      clearFocusSession,
      confirmLeave,
      currentTask,
      describeFocusSession,
      flushSubIntervals,
      mode,
      settings,
      status,
    ]
  )

  const skipSession = useCallback(() => {
    soundEngine.playClick()
    if (status === 'overtime') {
      flushSubIntervals()
      armTimer('focus', settings)
      setStatus('idle')
      return
    }
    if (confirmLeave({ kind: 'skip' })) return
    completeCurrentSession(true)
  }, [armTimer, completeCurrentSession, confirmLeave, flushSubIntervals, settings, status])

  const reclaimTabAwayTime = useCallback(
    (sec: number) => {
      if (sec <= 0) return
      soundEngine.playToggle(true)
      if (reclaimSourceRef.current === 'closed') {
        // Time with the app closed was never logged as wasted, so there is nothing to undo
        const since = restored.awaySince ?? Date.now() - sec * 1000
        mutateToday((day) =>
          addSpan({ ...day, netFocusSec: day.netFocusSec + sec }, 'focus', since / 1000, sec)
        )
        flushSubIntervals()
        setStatus('running')
      } else {
        const log = focusLogRef.current
        const stops = Math.max(0, log.stops - 1)
        focusLogRef.current = {
          ...log,
          stops,
          firstStopSec: stops === 0 ? null : log.firstStopSec,
        }
        mutateToday((day) => ({
          ...reclaimWasted(day, sec),
          netFocusSec: day.netFocusSec + sec,
          wasted: {
            ...day.wasted,
            tabAwaySec: Math.max(0, day.wasted.tabAwaySec - sec),
          },
          timeline: day.timeline.filter(
            (e, idx) => !(idx === 0 && e.type === 'tab_away' && e.durationSec === sec)
          ),
        }))
      }
      sessionFocusRef.current += sec
      setSessionFocusSec(sessionFocusRef.current)
      setRemainingSec((prev) => Math.max(1, prev - sec))
      pushAlert('encouragement', `Gotcha! Reclaimed ${formatDuration(sec)} into Net Focus 💚`)
    },
    [flushSubIntervals, mutateToday, pushAlert, restored]
  )

  const updateSettings = useCallback(
    (patch: Partial<TimerSettings>) => {
      const { settings: prev, status: curStatus, mode: curMode } = stateRef.current
      const next = { ...prev, ...patch }
      if (
        curStatus === 'idle' &&
        getModeDurationSec(curMode, prev) !== getModeDurationSec(curMode, next)
      ) {
        armTimer(curMode, next)
      }
      setSettings((latest) => ({ ...latest, ...patch }))
    },
    [armTimer]
  )

  const applyPreset = useCallback(
    (preset: PresetConfig) => {
      soundEngine.playToggle(true)
      const focusSec = preset.focusSecOverride ?? preset.focusMin * 60
      const shortSec = preset.shortBreakSecOverride ?? preset.shortBreakMin * 60
      const longSec = preset.longBreakSecOverride ?? preset.longBreakMin * 60

      const nextSettings: TimerSettings = {
        ...stateRef.current.settings,
        focusDurationSec: focusSec,
        shortBreakDurationSec: shortSec,
        longBreakDurationSec: longSec,
        sessionsUntilLongBreak: preset.sessionsUntilLongBreak,
      }
      setSettings(nextSettings)

      if (stateRef.current.status === 'idle') {
        armTimer(stateRef.current.mode, nextSettings)
        pushAlert('encouragement', `Switched to ${preset.name} (${preset.tagline})! ${preset.emoji}`)
      } else {
        pushAlert('encouragement', `${preset.name} starts with your next session ${preset.emoji}`)
      }
    },
    [armTimer, pushAlert]
  )

  const resetTodayStats = useCallback(() => {
    soundEngine.playClick()
    const key = getTodayKey()
    setHistory((prev) => ({
      ...prev,
      [key]: createEmptyDayStats(key),
    }))
    clearFocusSession()
    currentPauseRef.current = 0
    setCurrentPauseSec(0)
    currentDistractionRef.current = 0
    setCurrentDistractionSec(0)
    currentOvertimeWastedRef.current = 0
    setOvertimeSec(0)
    setCycleIndex(0)
    pushAlert('encouragement', "Today's stats cleared! Your flock & coins are safe ✨")
  }, [clearFocusSession, pushAlert])

  const wipeProgress = useCallback(
    (withPasture: boolean) => {
      // Winds the timer down first, so whatever it still had to log goes too
      flushSubIntervals()
      clearFocusSession()
      currentBreakElapsedRef.current = 0
      coinRemainderRef.current = 0
      setLeaveIntent(null)
      setStatus('idle')
      setCycleIndex(0)
      armTimer('focus', stateRef.current.settings)

      setHistory({})
      saveOpenedDiscoveries([])
      if (withPasture) {
        const fresh = createInitialFarmState()
        setFarm(fresh)
        // The companion on screen may be one that is locked again
        setSettings((prev) =>
          fresh.unlockedCompanions.includes(prev.activeCompanion)
            ? prev
            : { ...prev, activeCompanion: DEFAULT_SETTINGS.activeCompanion }
        )
      }
    },
    [armTimer, clearFocusSession, flushSubIntervals]
  )

  // Another open tab still holds the old progress and would save it again
  const deleteChannelRef = useRef<BroadcastChannel | null>(null)
  useEffect(() => {
    if (!('BroadcastChannel' in window)) return
    const channel = new BroadcastChannel('flockfocus-delete')
    channel.onmessage = (e: MessageEvent<{ withPasture: boolean }>) =>
      wipeProgress(e.data.withPasture)
    deleteChannelRef.current = channel
    return () => channel.close()
  }, [wipeProgress])

  const deleteAllProgress = useCallback(
    (withPasture: boolean) => {
      soundEngine.playClick()
      wipeProgress(withPasture)
      deleteChannelRef.current?.postMessage({ withPasture })
      pushAlert(
        'encouragement',
        withPasture
          ? 'Progress and pasture deleted. A fresh start 🌱'
          : 'All progress deleted. Your flock & coins are safe 🌱'
      )
    },
    [pushAlert, wipeProgress]
  )

  // ==================== FARM ECONOMY SHOP ACTIONS ====================
  const buySheep = useCallback((breed: SheepBreedId, count = 1): boolean => {
    const qty = Math.max(1, Math.floor(count))
    const curFarm = stateRef.current.farm
    const capacity = getFlockCapacity(curFarm.upgrades.barn ?? 1)
    if (curFarm.sheep.length + qty > capacity) return false
    const cost = getBulkSheepCost(breed, qty, curFarm)
    if (curFarm.coins < cost) return false

    const usedNames = new Set(curFarm.sheep.map((s) => s.name))
    const now = Date.now()
    const newSheep = Array.from({ length: qty }).map((_, i) => {
      const candidate = SHEEP_NAMES.find((n) => !usedNames.has(n))
      const name = candidate ?? `Flock #${curFarm.sheep.length + i + 1}`
      usedNames.add(name)
      return {
        id: makeId(),
        breed,
        name,
        adoptedAt: now + i,
      }
    })

    soundEngine.playBuy()
    window.setTimeout(() => soundEngine.playBaa(), 220)

    setFarm((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      sheep: [...prev.sheep, ...newSheep],
    }))
    return true
  }, [])

  const buySheepdog = useCallback((): boolean => {
    const curFarm = stateRef.current.farm
    const cost = getSheepdogCost(curFarm)
    if (cost === null || curFarm.coins < cost) return false

    soundEngine.playBuy()
    window.setTimeout(() => soundEngine.playBark(), 220)

    setFarm((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      sheepdogs: prev.sheepdogs + 1,
      unlockedCompanions: prev.unlockedCompanions.includes('dog')
        ? prev.unlockedCompanions
        : [...prev.unlockedCompanions, 'dog'],
    }))
    return true
  }, [])

  const upgradeInfra = useCallback((id: InfrastructureId): boolean => {
    const curFarm = stateRef.current.farm
    const cost = getUpgradeCost(id, curFarm)
    if (cost === null || curFarm.coins < cost) return false

    soundEngine.playBuy()
    setFarm((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      upgrades: {
        ...prev.upgrades,
        [id]: (prev.upgrades[id] ?? 0) + 1,
      },
    }))
    return true
  }, [])

  const buyDecor = useCallback((id: FarmDecorId): boolean => {
    const curFarm = stateRef.current.farm
    const item = FARM_DECOR_CATALOG.find((d) => d.id === id)
    if (!item || curFarm.decor.includes(id) || curFarm.coins < item.cost) return false

    soundEngine.playBuy()
    setFarm((prev) => ({
      ...prev,
      coins: prev.coins - item.cost,
      decor: [...prev.decor, id],
    }))
    return true
  }, [])

  const unlockCompanion = useCallback((id: CompanionId): boolean => {
    const curFarm = stateRef.current.farm
    const { cost } = getCompanion(id)
    if (curFarm.unlockedCompanions.includes(id) || curFarm.coins < cost) return false

    soundEngine.playBuy()
    setFarm((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      unlockedCompanions: [...prev.unlockedCompanions, id],
    }))
    setSettings((prev) => ({ ...prev, activeCompanion: id }))
    return true
  }, [])

  const progress =
    status === 'overtime'
      ? 1
      : phaseTotalSec > 0
        ? Math.min(1, Math.max(0, (phaseTotalSec - remainingSec) / phaseTotalSec))
        : 0

  return {
    settings,
    history,
    farm,
    todayStats,
    totalWastedSec,
    streakDays,
    currentTask,
    setCurrentTask,
    mode,
    status,
    remainingSec,
    phaseTotalSec,
    endsAt,
    progress,
    cycleIndex,
    sessionFocusSec,
    currentPauseSec,
    overtimeSec,
    currentDistractionSec,
    recentCoinTick,
    celebrating,
    mascotAlert,
    leaveIntent,
    cancelLeave,

    startTimer,
    pauseTimer,
    toggleStartPause,
    toggleDistracted,
    requestReset,
    abandonFocusSession,
    finishEarlyKeepFocus,
    switchMode,
    skipSession,
    reclaimTabAwayTime,
    updateSettings,
    applyPreset,
    resetTodayStats,
    deleteAllProgress,
    pushAlert,
    dismissAlert,

    // Farm Shop
    buySheep,
    buySheepdog,
    upgradeInfra,
    buyDecor,
    unlockCompanion,
  }
}
