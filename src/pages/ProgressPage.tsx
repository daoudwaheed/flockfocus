import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { DiscoveriesView } from '../components/progress/DiscoveriesView'
import { PillTabs } from '../components/progress/PillTabs'
import { ReportView, type LiveTimer } from '../components/progress/ReportView'
import { TactileButton } from '../components/TactileButton'
import type { FarmState, TimerMode, TimerStatus } from '../types/pomodoro'
import {
  getDiscoveries,
  getPersonalBests,
  loadOpenedDiscoveries,
  saveOpenedDiscoveries,
} from '../utils/discoveries'
import {
  getOffsetOf,
  getPeriod,
  getRecordedKeys,
  type History,
  type ProgressRange,
} from '../utils/progressStats'
import { soundEngine } from '../utils/soundEngine'

interface ProgressPageProps {
  history: History
  todayKey: string
  farm: FarmState
  streakDays: number
  mode: TimerMode
  status: TimerStatus
  sessionFocusSec: number
  currentTask: string
  overtimeSec: number
  overtimeGraceSec: number
  onResetToday: () => void
  onStartFocusing: () => void
}

const RANGES: { id: ProgressRange; label: string }[] = [
  { id: 'day', label: 'Day' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
]

const CURRENT_NAME: Record<ProgressRange, string> = {
  day: 'Today',
  week: 'This week',
  month: 'This month',
  year: 'This year',
}

/** The time, refreshed often enough for "this time last week" and the current hour. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 20_000)
    return () => clearInterval(id)
  }, [])
  return now
}

export function ProgressPage({
  history,
  todayKey,
  farm,
  streakDays,
  mode,
  status,
  sessionFocusSec,
  currentTask,
  overtimeSec,
  overtimeGraceSec,
  onResetToday,
  onStartFocusing,
}: ProgressPageProps) {
  const [view, setView] = useState<'report' | 'discoveries'>('report')
  const [range, setRange] = useState<ProgressRange>('week')
  const [offset, setOffset] = useState(0)
  const [opened, setOpened] = useState<string[]>(loadOpenedDiscoveries)
  const now = useNow()

  const recorded = useMemo(() => getRecordedKeys(history), [history])
  // Deleting all progress seals the answers again
  if (recorded.length === 0 && opened.length > 0) setOpened([])

  const period = useMemo(() => getPeriod(range, offset, todayKey), [range, offset, todayKey])
  const discoveries = useMemo(() => getDiscoveries(history, todayKey), [history, todayKey])
  const bests = useMemo(
    () => (view === 'discoveries' ? getPersonalBests(history, todayKey) : []),
    [history, todayKey, view]
  )
  const unopened = discoveries.filter((d) => !d.missing && !opened.includes(d.id)).length

  const live = useMemo((): LiveTimer | null => {
    const kind =
      status === 'running'
        ? mode === 'focus'
          ? 'focus'
          : 'break'
        : status === 'paused'
          ? 'paused'
          : status === 'distracted' || (status === 'overtime' && overtimeSec > overtimeGraceSec)
            ? 'wasted'
            : null
    return kind && { kind, focusSec: sessionFocusSec, task: currentTask }
  }, [status, mode, overtimeSec, overtimeGraceSec, sessionFocusSec, currentTask])

  const open = useCallback(
    (nextRange: ProgressRange, key: string) => {
      soundEngine.playClick()
      setView('report')
      setRange(nextRange)
      setOffset(Math.min(0, getOffsetOf(nextRange, key, todayKey)))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [todayKey]
  )

  /** Stays on the same dates: a day opens into its own week, not this week. */
  const changeRange = (next: ProgressRange) => {
    const lastWithData = recorded.filter((k) => period.keys.includes(k)).pop()
    const key = period.isCurrent ? todayKey : (lastWithData ?? period.keys[period.keys.length - 1])
    setRange(next)
    setOffset(Math.min(0, getOffsetOf(next, key, todayKey)))
  }

  useEffect(() => saveOpenedDiscoveries(opened), [opened])

  const canGoBack = recorded.length > 0 && recorded[0] < period.keys[0]

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-bold tracking-tight">Progress</h1>
          {streakDays > 0 && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
              style={{ backgroundColor: 'var(--bg-card-subtle)' }}
            >
              <Flame className="w-3.5 h-3.5 text-[#D98A2B]" />
              {streakDays}-day streak
            </span>
          )}
        </div>
        <PillTabs
          name="progressViewPill"
          label="Progress view"
          options={[
            { id: 'report', label: 'Report' },
            { id: 'discoveries', label: 'Discoveries', badge: unopened },
          ]}
          value={view}
          onChange={setView}
        />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.12 }}
        >
          {view === 'discoveries' ? (
            <DiscoveriesView
              discoveries={discoveries}
              bests={bests}
              opened={opened}
              lifetimeCoins={farm.lifetimeCoins}
              onReveal={(id) => setOpened((prev) => [...prev, id])}
              onOpen={open}
            />
          ) : recorded.length === 0 ? (
            <div className="surface-card px-6 py-14 text-center">
              <h2 className="font-display text-xl font-bold">Your report starts with one session</h2>
              <p
                className="text-sm font-medium mt-2 mb-6 max-w-sm mx-auto"
                style={{ color: 'var(--text-secondary)' }}
              >
                Focus once and you will see when you worked, on what, and where the time went. Your
                flock takes notes too.
              </p>
              <div className="flex justify-center">
                <TactileButton color="green" onClick={onStartFocusing}>
                  Go to the timer
                </TactileButton>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <PillTabs
                  name="progressRangePill"
                  label="Time range"
                  options={RANGES}
                  value={range}
                  onChange={changeRange}
                />
                <div className="flex items-center gap-1 w-full sm:w-auto">
                  {!period.isCurrent && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick()
                        setOffset(0)
                      }}
                      className="rounded-full px-3 h-8 mr-1 text-xs font-semibold cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-card-subtle)' }}
                    >
                      {CURRENT_NAME[range]}
                    </button>
                  )}
                  <StepButton
                    label={`Previous ${range}`}
                    disabled={!canGoBack}
                    onClick={() => setOffset((o) => o - 1)}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </StepButton>
                  <div className="flex-1 min-w-[128px] text-center leading-tight" aria-live="polite">
                    <div className="text-sm font-bold">{period.title}</div>
                    {period.subtitle && (
                      <div
                        className="text-xs font-medium"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {period.subtitle}
                      </div>
                    )}
                  </div>
                  <StepButton
                    label={`Next ${range}`}
                    disabled={period.isCurrent}
                    onClick={() => setOffset((o) => o + 1)}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </StepButton>
                </div>
              </div>

              <ReportView
                history={history}
                period={period}
                now={now}
                live={live}
                onOpen={open}
                onResetToday={onResetToday}
              />
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => {
        soundEngine.playClick()
        onClick()
      }}
      className="w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-default"
      style={{ backgroundColor: 'var(--bg-card-subtle)' }}
    >
      {children}
    </button>
  )
}
