import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Coffee,
  Coins,
  EyeOff,
  Flame,
  History,
  PauseCircle,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import type { DailyStats, FarmState, TimerMode, TimerStatus } from '../types/pomodoro'
import {
  calculateFocusEfficiency,
  formatCompactDuration,
  formatDuration,
  formatTimeOfDay,
  getEfficiencyBadge,
  getLast7DateKeys,
  getShortWeekday,
  getTodayKey,
  getTotalWastedSec,
} from '../utils/formatTime'
import { soundEngine } from '../utils/soundEngine'

interface ProgressPageProps {
  todayStats: DailyStats
  history: Record<string, DailyStats>
  farm: FarmState
  streakDays: number
  mode: TimerMode
  status: TimerStatus
  overtimeSec: number
  overtimeGraceSec: number
  onResetToday: () => void
}

type ProgressView = 'overview' | 'trends' | 'history'

export function ProgressPage({
  todayStats,
  history,
  farm,
  streakDays,
  mode,
  status,
  overtimeSec,
  overtimeGraceSec,
  onResetToday,
}: ProgressPageProps) {
  const [view, setView] = useState<ProgressView>('overview')
  const [confirmClear, setConfirmClear] = useState(false)

  const totalWasted = getTotalWastedSec(todayStats.wasted)
  const totalTracked =
    todayStats.netFocusSec +
    todayStats.netBreakSec +
    todayStats.pausedSec +
    totalWasted

  const efficiency = calculateFocusEfficiency(
    todayStats.netFocusSec,
    todayStats.pausedSec,
    totalWasted
  )
  const badge = getEfficiencyBadge(efficiency, todayStats.netFocusSec)

  const isFocusTicking = status === 'running' && mode === 'focus'
  const isBreakTicking =
    status === 'running' && (mode === 'shortBreak' || mode === 'longBreak')
  const isPauseTicking = status === 'paused'
  const isWastedTicking =
    status === 'distracted' ||
    (status === 'overtime' && overtimeSec > overtimeGraceSec)

  const pct = (val: number) =>
    totalTracked > 0 ? Math.max(val > 0 ? 3 : 0, (val / totalTracked) * 100) : 0

  const weekData = useMemo(() => {
    const keys = getLast7DateKeys()
    const todayKey = getTodayKey()
    const rows = keys.map((key) => {
      const day = history[key]
      const focusSec = day?.netFocusSec ?? 0
      const wastedSec = day ? getTotalWastedSec(day.wasted) : 0
      return {
        key,
        label: key === todayKey ? 'Today' : getShortWeekday(key),
        focusSec,
        wastedSec,
        pomodoros: day?.completedPomodoros ?? 0,
        isToday: key === todayKey,
      }
    })
    const maxSec = Math.max(300, ...rows.map((r) => r.focusSec + r.wastedSec))
    return { rows, maxSec }
  }, [history])

  const cards = [
    {
      id: 'focus',
      label: 'Net focus',
      value: formatCompactDuration(todayStats.netFocusSec),
      sub: `${todayStats.completedPomodoros} completed`,
      color: '#2F8F63',
      bgTint: 'rgba(47, 143, 99, 0.1)',
      active: isFocusTicking,
      icon: Flame,
    },
    {
      id: 'break',
      label: 'Net break',
      value: formatCompactDuration(todayStats.netBreakSec),
      sub: 'Rest & recharge',
      color: '#3B82A6',
      bgTint: 'rgba(59, 130, 166, 0.1)',
      active: isBreakTicking,
      icon: Coffee,
    },
    {
      id: 'paused',
      label: 'Time paused',
      value: formatCompactDuration(todayStats.pausedSec),
      sub: 'Mid-session stops',
      color: '#D98A2B',
      bgTint: 'rgba(217, 138, 43, 0.1)',
      active: isPauseTicking,
      icon: PauseCircle,
    },
    {
      id: 'wasted',
      label: 'Time wasted',
      value: formatCompactDuration(totalWasted),
      sub: 'Drift & distractions',
      color: '#D95D4B',
      bgTint: 'rgba(217, 93, 75, 0.1)',
      active: isWastedTicking,
      icon: AlertTriangle,
    },
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Calm Header + Sub-Menu Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Progress</h1>
          <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Track every focused, rested, paused, and wasted second
          </p>
        </div>

        <div
          className="inline-flex p-1 rounded-full gap-0.5"
          style={{ backgroundColor: 'var(--bg-card-subtle)' }}
        >
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'trends', label: 'Breakdown' },
              { id: 'history', label: 'History' },
            ] as { id: ProgressView; label: string }[]
          ).map((t) => {
            const active = view === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick()
                  setView(t.id)
                }}
                className="relative px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
                style={{
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="progressViewPill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-full"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      boxShadow: '0 1px 4px rgba(34, 32, 29, 0.08)',
                    }}
                  />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ==================== SUB-VIEW 1: OVERVIEW ==================== */}
        {view === 'overview' && (
          <motion.div
            key="pv-overview"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="space-y-5"
          >
            {/* 4 Clean Minimalist KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {cards.map((card) => {
                const Icon = card.icon
                return (
                  <div
                    key={card.id}
                    className="surface-card-sm relative p-5 overflow-hidden"
                    style={{
                      borderColor: card.active ? card.color : 'var(--border-card)',
                    }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className="inline-flex items-center justify-center w-9 h-9 rounded-xl"
                        style={{ backgroundColor: card.bgTint, color: card.color }}
                      >
                        <Icon className="w-4 h-4" />
                      </span>

                      {card.active && (
                        <span
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
                          style={{ color: card.color }}
                        >
                          <motion.span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: card.color }}
                            animate={{ opacity: [1, 0.3, 1] }}
                            transition={{ duration: 1, repeat: Infinity }}
                          />
                          Live
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {card.label}
                    </div>
                    <div
                      className="font-display text-3xl font-bold tabular-nums mt-0.5"
                      style={{ color: card.active ? card.color : 'var(--text-primary)' }}
                    >
                      {card.value}
                    </div>
                    <div className="text-[11px] font-medium mt-1" style={{ color: 'var(--text-muted)' }}>
                      {card.sub}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Time Balance Mix & Daily Summary Card */}
            <div className="surface-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold">Time balance</h2>
                  <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {formatDuration(totalTracked)} tracked today
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-card-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Flame className="w-3.5 h-3.5 text-[#D98A2B]" />
                    <span className="tabular-nums">{streakDays}d streak</span>
                  </div>

                  <div
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-[#B47818] dark:text-[#F0C165]"
                    style={{ backgroundColor: 'rgba(212, 145, 42, 0.12)' }}
                  >
                    <Coins className="w-3.5 h-3.5 text-[#D4912A]" />
                    <span className="tabular-nums">+{todayStats.coinsEarned ?? 0} today</span>
                  </div>

                  <div
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: `${badge.color}18`,
                      color: badge.color,
                    }}
                  >
                    <span>{badge.label}</span>
                    <span className="tabular-nums">· {efficiency}%</span>
                  </div>
                </div>
              </div>

              <div
                className="h-3.5 w-full rounded-full overflow-hidden flex gap-0.5"
                style={{ backgroundColor: 'var(--bg-card-subtle)' }}
              >
                {totalTracked > 0 && (
                  <>
                    {todayStats.netFocusSec > 0 && (
                      <motion.div
                        layout
                        animate={{ width: `${pct(todayStats.netFocusSec)}%` }}
                        className="h-full rounded-full bg-[#2F8F63]"
                      />
                    )}
                    {todayStats.netBreakSec > 0 && (
                      <motion.div
                        layout
                        animate={{ width: `${pct(todayStats.netBreakSec)}%` }}
                        className="h-full rounded-full bg-[#3B82A6]"
                      />
                    )}
                    {todayStats.pausedSec > 0 && (
                      <motion.div
                        layout
                        animate={{ width: `${pct(todayStats.pausedSec)}%` }}
                        className="h-full rounded-full bg-[#D98A2B]"
                      />
                    )}
                    {totalWasted > 0 && (
                      <motion.div
                        layout
                        animate={{ width: `${pct(totalWasted)}%` }}
                        className="h-full rounded-full bg-[#D95D4B]"
                      />
                    )}
                  </>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {[
                  { label: 'Focus', color: '#2F8F63', sec: todayStats.netFocusSec },
                  { label: 'Break', color: '#3B82A6', sec: todayStats.netBreakSec },
                  { label: 'Paused', color: '#D98A2B', sec: todayStats.pausedSec },
                  { label: 'Wasted', color: '#D95D4B', sec: totalWasted },
                ].map((l) => (
                  <div key={l.label} className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: 'var(--text-secondary)' }}>
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: l.color }} />
                      {l.label}
                    </span>
                    <span className="font-display font-bold tabular-nums">
                      {totalTracked > 0 ? Math.round((l.sec / totalTracked) * 100) : 0}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ==================== SUB-VIEW 2: BREAKDOWN & TRENDS ==================== */}
        {view === 'trends' && (
          <motion.div
            key="pv-trends"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            {/* Wasted Breakdown */}
            <div className="lg:col-span-6 surface-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#D95D4B]" />
                  Wasted time breakdown
                </h2>
                <span className="text-xs font-semibold tabular-nums text-[#D95D4B]">
                  {formatDuration(totalWasted)}
                </span>
              </div>

              <div className="divide-y" style={{ borderColor: 'var(--border-card)' }}>
                {[
                  {
                    label: 'Break overtime',
                    sec: todayStats.wasted.breakOvertimeSec,
                    icon: Clock,
                    hint: 'Idle after break ended',
                  },
                  {
                    label: 'Abandoned focus',
                    sec: todayStats.wasted.abandonedSec,
                    icon: RotateCcw,
                    hint: 'Reset mid-session',
                  },
                  {
                    label: 'Tab-away drift',
                    sec: todayStats.wasted.tabAwaySec,
                    icon: EyeOff,
                    hint: 'Caught by Tab Guard',
                  },
                  {
                    label: 'Logged distractions',
                    sec: todayStats.wasted.manualDistractionSec,
                    icon: AlertTriangle,
                    hint: 'Distracted button',
                  },
                ].map((item) => {
                  const Icon = item.icon
                  return (
                    <div
                      key={item.label}
                      className="flex items-center justify-between py-3.5"
                      style={{ borderColor: 'var(--border-card)' }}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="w-4 h-4 text-[#D95D4B] opacity-80" />
                        <div>
                          <div className="text-sm font-semibold">{item.label}</div>
                          <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                            {item.hint}
                          </div>
                        </div>
                      </div>
                      <span
                        className="font-display text-sm font-bold tabular-nums"
                        style={{ color: item.sec > 0 ? '#D95D4B' : 'var(--text-muted)' }}
                      >
                        {formatDuration(item.sec)}
                      </span>
                    </div>
                  )
                })}
              </div>

              <div
                className="pt-2 text-xs font-medium flex items-center justify-between"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>Lifetime farm earnings</span>
                <span className="font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  {Math.floor(farm.lifetimeCoins)} coins
                </span>
              </div>
            </div>

            {/* 7-Day Chart */}
            <div className="lg:col-span-6 surface-card p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#2F8F63]" />
                  Last 7 days
                </h2>
                <div className="flex items-center gap-3 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#2F8F63]" /> Focus
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#D95D4B]" /> Wasted
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2 items-end h-[220px] px-1">
                {weekData.rows.map((day) => {
                  const focusH =
                    day.focusSec > 0 ? Math.max(10, (day.focusSec / weekData.maxSec) * 175) : 0
                  const wasteH =
                    day.wastedSec > 0 ? Math.max(6, (day.wastedSec / weekData.maxSec) * 175) : 0
                  return (
                    <div
                      key={day.key}
                      className="flex flex-col items-center justify-end h-full gap-2"
                      title={`${day.label}: ${formatDuration(day.focusSec)} focus · ${formatDuration(day.wastedSec)} wasted`}
                    >
                      <div className="flex flex-col justify-end items-center w-full h-[185px] gap-1">
                        {wasteH > 0 && (
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: wasteH }}
                            className="w-full max-w-[26px] rounded-t-md bg-[#D95D4B]"
                          />
                        )}
                        {focusH > 0 ? (
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: focusH }}
                            className="w-full max-w-[26px] rounded-md bg-[#2F8F63]"
                          />
                        ) : (
                          wasteH === 0 && (
                            <div
                              className="w-full max-w-[26px] h-1.5 rounded-full opacity-45"
                              style={{ backgroundColor: 'var(--border-card-deep)' }}
                            />
                          )
                        )}
                      </div>
                      <span
                        className="text-[11px] font-semibold"
                        style={{
                          color: day.isToday ? '#2F8F63' : 'var(--text-muted)',
                        }}
                      >
                        {day.label}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* ==================== SUB-VIEW 3: HISTORY ==================== */}
        {view === 'history' && (
          <motion.div
            key="pv-history"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="surface-card p-6"
          >
            <div className="flex items-center justify-between gap-2 mb-5">
              <h2 className="font-display text-base font-bold flex items-center gap-2">
                <History className="w-4 h-4 text-[#3B82A6]" />
                Today’s session log
              </h2>

              {totalTracked > 0 && (
                <div>
                  {confirmClear ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onResetToday()
                          setConfirmClear(false)
                        }}
                        className="rounded-full bg-[#D95D4B] px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                      >
                        Confirm reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold opacity-75 hover:opacity-100 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-card-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Reset today
                    </button>
                  )}
                </div>
              )}
            </div>

            {todayStats.timeline.length === 0 ? (
              <div
                className="py-14 text-center rounded-2xl border border-dashed"
                style={{ borderColor: 'var(--border-card-deep)' }}
              >
                <div className="text-sm font-semibold">No sessions recorded yet</div>
                <p className="text-xs font-medium mt-1" style={{ color: 'var(--text-muted)' }}>
                  Completed focus blocks, breaks, pauses, and coin harvests will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y max-h-[420px] overflow-y-auto pr-1" style={{ borderColor: 'var(--border-card)' }}>
                {todayStats.timeline.map((ev) => {
                  const meta = {
                    focus_complete: { color: '#2F8F63', icon: CheckCircle2, sign: '+' },
                    focus_partial: { color: '#2F8F63', icon: Flame, sign: '+' },
                    break_complete: { color: '#3B82A6', icon: Coffee, sign: '' },
                    pause: { color: '#D98A2B', icon: PauseCircle, sign: '' },
                    overtime: { color: '#D95D4B', icon: Clock, sign: '-' },
                    abandoned: { color: '#D95D4B', icon: RotateCcw, sign: '-' },
                    tab_away: { color: '#D95D4B', icon: EyeOff, sign: '-' },
                    distracted: { color: '#D95D4B', icon: AlertTriangle, sign: '-' },
                  }[ev.type]
                  const Icon = meta.icon
                  return (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-3 py-3"
                      style={{ borderColor: 'var(--border-card)' }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" style={{ color: meta.color }} />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{ev.label}</div>
                          <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                            {formatTimeOfDay(ev.timestamp)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {ev.coinsEarned && ev.coinsEarned > 0 && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#B47818] dark:text-[#F0C165]"
                            style={{ backgroundColor: 'rgba(212, 145, 42, 0.12)' }}
                          >
                            +{ev.coinsEarned} coins
                          </span>
                        )}
                        <span
                          className="font-display text-xs font-bold tabular-nums px-2.5 py-1 rounded-full"
                          style={{
                            color: meta.color,
                            backgroundColor: `${meta.color}16`,
                          }}
                        >
                          {meta.sign}
                          {formatDuration(ev.durationSec)}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
