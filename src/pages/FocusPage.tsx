import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  Coffee,
  Eye,
  Flame,
  Headphones,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SkipForward,
  Snowflake,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ClockFace } from '../components/ClockFace'
import { FarmMascot } from '../components/FarmMascot'
import { SnowLayer } from '../components/SnowLayer'
import { TactileButton, type ButtonColor } from '../components/TactileButton'
import { useFitScale } from '../hooks/useFitScale'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useNotificationSetting } from '../hooks/useNotificationSetting'
import {
  DEFAULT_PRESETS,
  type AmbientSoundType,
  type AppPage,
  type DailyStats,
  type FarmState,
  type MascotAlert,
  type PresetConfig,
  type TimerMode,
  type TimerSettings,
  type TimerStatus,
} from '../types/pomodoro'
import { calculateFarmRates } from '../utils/farmEconomy'
import { formatClockParts, formatDuration, formatEndTime } from '../utils/formatTime'
import { soundEngine } from '../utils/soundEngine'

const AMBIENT_OPTIONS: { id: AmbientSoundType; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: 'rain', label: 'Soft Rain' },
  { id: 'brown', label: 'Deep Hum' },
  { id: 'lofi', label: 'Zen Chimes' },
]

const QUICK_PRESETS = DEFAULT_PRESETS.filter((p) => p.id !== 'demo')

const SHORTCUTS = [
  { key: 'Space', label: 'start / pause' },
  { key: 'S', label: 'skip' },
  { key: 'R', label: 'reset' },
  { key: 'F', label: 'full screen' },
]

/** Small On / Off pill used inside the popovers. */
function OnOffPill({
  on,
  label,
  icon,
  onClick,
}: {
  on: boolean
  label: string
  icon?: ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold cursor-pointer shrink-0"
      style={{
        backgroundColor: on ? 'rgba(47, 143, 99, 0.14)' : 'var(--bg-card-subtle)',
        color: on ? '#2F8F63' : 'var(--text-secondary)',
      }}
    >
      {icon}
      {on ? 'On' : 'Off'}
    </button>
  )
}

function FullScreenButton({
  isFull,
  onToggle,
  className,
}: {
  isFull: boolean
  onToggle: () => void
  className: string
}) {
  const Icon = isFull ? Minimize2 : Maximize2
  return (
    <button
      type="button"
      onClick={() => {
        soundEngine.playClick()
        onToggle()
      }}
      aria-label={isFull ? 'Leave full screen' : 'Full screen'}
      title={isFull ? 'Leave full screen (F)' : 'Full screen (F)'}
      className={`items-center rounded-full cursor-pointer transition-colors ${className}`}
      style={{ color: 'var(--text-secondary)' }}
    >
      <Icon className="w-4 h-4" />
    </button>
  )
}

interface FocusPageProps {
  settings: TimerSettings
  farm: FarmState
  todayStats: DailyStats
  currentTask: string
  setCurrentTask: (val: string) => void
  mode: TimerMode
  status: TimerStatus
  remainingSec: number
  phaseTotalSec: number
  progress: number
  endsAt: number | null
  cycleIndex: number
  streakDays: number
  currentPauseSec: number
  overtimeSec: number
  currentDistractionSec: number
  celebrating: boolean
  mascotAlert: MascotAlert | null
  isFullScreen: boolean
  isQuiet: boolean
  onToggleFullScreen: () => void
  onToggleStartPause: () => void
  onToggleDistracted: () => void
  onRequestReset: () => void
  onSkipSession: () => void
  onSwitchMode: (mode: TimerMode) => void
  onReclaimTabTime: (sec: number) => void
  onDismissAlert: () => void
  onUpdateSettings: (patch: Partial<TimerSettings>) => void
  onApplyPreset: (preset: PresetConfig) => void
  onNavigate: (page: AppPage) => void
}

export function FocusPage({
  settings,
  farm,
  todayStats,
  currentTask,
  setCurrentTask,
  mode,
  status,
  remainingSec,
  phaseTotalSec,
  progress,
  endsAt,
  cycleIndex,
  streakDays,
  currentPauseSec,
  overtimeSec,
  currentDistractionSec,
  celebrating,
  mascotAlert,
  isFullScreen,
  isQuiet,
  onToggleFullScreen,
  onToggleStartPause,
  onToggleDistracted,
  onRequestReset,
  onSkipSession,
  onSwitchMode,
  onReclaimTabTime,
  onDismissAlert,
  onUpdateSettings,
  onApplyPreset,
  onNavigate,
}: FocusPageProps) {
  const [openMenu, setOpenMenu] = useState<'audio' | 'guard' | 'presets' | null>(null)
  const menuWrapRef = useRef<HTMLDivElement>(null)
  const presetWrapRef = useRef<HTMLDivElement>(null)
  const pageRef = useRef<HTMLDivElement>(null)
  // The card with its line of hints, plus a little air
  const scale = useFitScale(isFullScreen, 740, 750)
  const notifications = useNotificationSetting(settings, onUpdateSettings)

  // Keep the clock and the Start button on one phone screen
  const isPhone = useMediaQuery('(max-width: 767px)')
  const isShortPhone = useMediaQuery('(max-width: 767px) and (max-height: 740px)')

  useEffect(() => {
    if (!openMenu) return
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node
      const inside = [menuWrapRef, presetWrapRef].some((r) => r.current?.contains(target))
      if (!inside) setOpenMenu(null)
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [openMenu])

  const isOvertime = status === 'overtime'
  const isDistracted = status === 'distracted'
  const isPaused = status === 'paused'
  const isGrazing = status === 'running' && mode === 'focus'

  const farmRates = calculateFarmRates(farm)

  const ringColors =
    isOvertime || isDistracted
      ? { start: '#D95D4B', end: '#E88565' }
      : isPaused
        ? { start: '#D98A2B', end: '#EAB05E' }
        : mode === 'focus'
          ? { start: '#2F8F63', end: '#52B483' }
          : mode === 'shortBreak'
            ? { start: '#3B82A6', end: '#68AAC9' }
            : { start: '#7E6BC4', end: '#A394DA' }

  const displaySec = isOvertime
    ? overtimeSec
    : isDistracted
      ? currentDistractionSec
      : remainingSec

  const primaryBtnConfig: {
    label: string
    color: ButtonColor
    icon: typeof Play
    pulse?: boolean
  } = isOvertime
    ? { label: 'Back to focus', color: 'green', icon: Flame, pulse: true }
    : isDistracted
      ? { label: 'Resume focus', color: 'green', icon: Play, pulse: true }
      : status === 'running'
        ? { label: 'Pause', color: 'orange', icon: Pause }
        : isPaused
          ? { label: 'Resume', color: 'green', icon: Play }
          : mode === 'focus'
            ? { label: 'Start focus', color: 'green', icon: Play }
            : {
                label: mode === 'longBreak' ? 'Start long break' : 'Start break',
                color: mode === 'longBreak' ? 'purple' : 'blue',
                icon: Coffee,
              }

  const PrimaryIcon = primaryBtnConfig.icon
  const cycleDotsTotal = settings.sessionsUntilLongBreak
  // The cycle is only cleared once the long break it earned is over
  const cycleComplete =
    mode === 'longBreak' && cycleIndex > 0 && cycleIndex % cycleDotsTotal === 0
  const filledDots = cycleComplete ? cycleDotsTotal : cycleIndex % cycleDotsTotal

  return (
    <div
      ref={pageRef}
      className={
        isFullScreen
          ? 'full-focus bg-ambient-linen fixed inset-0 z-40 flex overflow-x-hidden overflow-y-auto'
          : ''
      }
    >
      <AnimatePresence>
        {settings.snowfall && (
          <SnowLayer
            scopeRef={pageRef}
            fullScreen={isFullScreen}
            dark={settings.darkMode}
            calm={isQuiet}
            scale={scale}
          />
        )}
      </AnimatePresence>

      <div
        className={`w-full max-w-2xl ${isFullScreen ? 'm-auto pb-4' : 'mx-auto'}`}
        style={{ zoom: scale }}
      >
        <motion.div
          layout={!isFullScreen}
          data-snow={isFullScreen ? undefined : 'card'}
          className={`p-5 sm:p-10 relative ${isFullScreen ? '' : 'surface-card'}`}
          style={{
            borderColor:
              isOvertime || isDistracted
                ? 'rgba(217, 93, 75, 0.45)'
                : isPaused
                  ? 'rgba(217, 138, 43, 0.45)'
                  : 'var(--border-card)',
          }}
        >
          {/* Top Row: Calm Mode Switcher & Subtle Cycle Dots */}
          <div className="quiet-fade flex flex-wrap items-center justify-between gap-3 mb-4 sm:mb-7">
            <div
              data-snow="pill"
              className="inline-flex p-1 rounded-full gap-0.5"
              style={{ backgroundColor: 'var(--bg-card-subtle)' }}
            >
              {(
                [
                  { id: 'focus', label: 'Focus' },
                  { id: 'shortBreak', label: 'Short break' },
                  { id: 'longBreak', label: 'Long break' },
                ] as { id: TimerMode; label: string }[]
              ).map((item) => {
                const active = mode === item.id && !isOvertime
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSwitchMode(item.id)}
                    aria-pressed={active}
                    className="relative px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold cursor-pointer transition-colors"
                    style={{
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="activeModePill"
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        className="absolute inset-0 rounded-full"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          boxShadow: '0 1px 4px rgba(34, 32, 29, 0.08)',
                        }}
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="inline-flex items-center gap-2 sm:gap-3">
              {/* Understated Cycle Dots */}
              <div
                className="inline-flex items-center gap-1.5"
                role="img"
                aria-label={`${filledDots} of ${cycleDotsTotal} focus sessions until a long break`}
                title={`Long break after ${cycleDotsTotal} focus sessions`}
              >
                {Array.from({ length: cycleDotsTotal }).map((_, i) => {
                  const done = i < filledDots
                  const isCurrent = i === filledDots && mode === 'focus'
                  return (
                    <motion.span
                      key={i}
                      animate={{
                        scale: isCurrent && status === 'running' ? [1, 1.25, 1] : 1,
                      }}
                      transition={{ duration: 1.6, repeat: Infinity }}
                      className="w-2 h-2 rounded-full transition-colors"
                      style={{
                        backgroundColor: done
                          ? '#2F8F63'
                          : isCurrent
                            ? '#D4912A'
                            : 'var(--border-card-deep)',
                      }}
                    />
                  )
                })}
              </div>
              <FullScreenButton
                isFull={isFullScreen}
                onToggle={onToggleFullScreen}
                className="hidden sm:inline-flex p-1.5 -mr-1.5 hover:bg-[var(--bg-card-subtle)]"
              />
            </div>
          </div>

          {/* Center Stage: Companion + Minimal Timer Ring */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-center md:my-2">
            <div className="md:col-span-5 flex justify-center">
              <FarmMascot
                species={settings.activeCompanion}
                woolColor={settings.woolColor}
                skinTone={settings.skinTone}
                accessory={settings.mascotAccessory}
                neckwear={settings.mascotNeckwear}
                mode={mode}
                status={status}
                celebrating={celebrating}
                overtimeSec={overtimeSec}
                overtimeGraceSec={settings.overtimeGraceSec}
                currentPauseSec={currentPauseSec}
                currentDistractionSec={currentDistractionSec}
                alert={mascotAlert}
                onReclaimTabTime={onReclaimTabTime}
                onDismissAlert={onDismissAlert}
                compactBubble={isShortPhone}
                size={isShortPhone ? 84 : isPhone ? 104 : 205}
              />
            </div>

            <div className="md:col-span-7 flex flex-col items-center justify-center">
              <ClockFace
                face={settings.clockFace}
                seconds={displaySec}
                countingUp={isOvertime || isDistracted}
                totalSec={phaseTotalSec}
                progress={progress}
                accentColor={ringColors.start}
                accentColorEnd={ringColors.end}
                isRunning={status === 'running'}
                size={isShortPhone ? 212 : isPhone ? 232 : 268}
                strokeWidth={isPhone ? 10 : 11}
                label={
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${status}-${mode}`}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      className="text-[11px] font-semibold tracking-wide"
                      style={{ color: ringColors.start }}
                    >
                      {isOvertime
                        ? 'Break overtime'
                        : isDistracted
                          ? 'Distracted'
                          : isPaused
                            ? 'Paused'
                            : status === 'running'
                              ? mode === 'focus'
                                ? 'Focusing & grazing'
                                : 'Recharging'
                              : mode === 'focus'
                                ? 'Ready to focus'
                                : 'Break ready'}
                    </motion.div>
                  </AnimatePresence>
                }
                footer={
                  <div
                    className="min-h-[18px] text-xs font-medium tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {isOvertime ? (
                      overtimeSec <= settings.overtimeGraceSec ? (
                        <span className="text-[#D98A2B]">
                          Grace left: {settings.overtimeGraceSec - overtimeSec}s
                        </span>
                      ) : (
                        <span className="text-[#D95D4B]">
                          Wasted +{formatDuration(overtimeSec - settings.overtimeGraceSec)}
                        </span>
                      )
                    ) : isDistracted ? (
                      <span className="text-[#D95D4B]">
                        Held at {formatClockParts(remainingSec).minutes}:
                        {formatClockParts(remainingSec).seconds}
                      </span>
                    ) : isPaused ? (
                      <span className="text-[#D98A2B]">
                        Paused {formatDuration(currentPauseSec)}
                      </span>
                    ) : status === 'running' ? (
                      <span>{endsAt ? `Ends at ${formatEndTime(endsAt)}` : ''}</span>
                    ) : (
                      <div ref={presetWrapRef} className="relative">
                        <button
                          type="button"
                          aria-label="Change session length"
                          aria-expanded={openMenu === 'presets'}
                          onClick={() => {
                            soundEngine.playClick()
                            setOpenMenu((m) => (m === 'presets' ? null : 'presets'))
                          }}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 -my-1 cursor-pointer transition-colors hover:bg-[var(--bg-card-subtle)]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {formatDuration(settings.focusDurationSec)} focus ·{' '}
                          {formatDuration(settings.shortBreakDurationSec)} break
                          <ChevronDown className="w-3 h-3 opacity-70" />
                        </button>

                        <AnimatePresence>
                          {openMenu === 'presets' && (
                            <motion.div
                              data-popover
                              initial={{ opacity: 0, y: -6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.14 }}
                              className="absolute top-full inset-x-0 mt-2.5 z-30 flex justify-center"
                            >
                              <div className="surface-card-sm w-52 shrink-0 p-1.5">
                                {QUICK_PRESETS.map((preset) => {
                                  const active =
                                    settings.focusDurationSec === preset.focusMin * 60 &&
                                    settings.shortBreakDurationSec === preset.shortBreakMin * 60
                                  return (
                                    <button
                                      key={preset.id}
                                      type="button"
                                      onClick={() => {
                                        onApplyPreset(preset)
                                        setOpenMenu(null)
                                      }}
                                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer transition-colors hover:bg-[var(--bg-card-subtle)]"
                                      style={{
                                        color: active ? '#2F8F63' : 'var(--text-primary)',
                                      }}
                                    >
                                      <span className="inline-flex items-center gap-1.5">
                                        {preset.name}
                                        {active && <Check className="w-3.5 h-3.5" />}
                                      </span>
                                      <span style={{ color: 'var(--text-secondary)' }}>
                                        {preset.focusMin} / {preset.shortBreakMin}
                                      </span>
                                    </button>
                                  )
                                })}
                                <button
                                  type="button"
                                  onClick={() => onNavigate('customize')}
                                  className="w-full text-left rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer transition-colors hover:bg-[var(--bg-card-subtle)]"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  Custom lengths…
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                }
              />
            </div>
          </div>

          {/* Calm Single-Line Ghost Task Input */}
          <div className="mt-3 mb-4 sm:mt-6 sm:mb-5 max-w-sm mx-auto">
            <input
              type="text"
              value={currentTask}
              onChange={(e) => setCurrentTask(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                e.currentTarget.blur()
                if (status === 'idle' && mode === 'focus') onToggleStartPause()
              }}
              maxLength={80}
              aria-label="What are you focusing on?"
              placeholder="What are you focusing on?"
              className="w-full text-center bg-transparent border-b pb-2 text-sm font-medium focus:outline-none transition-colors placeholder:opacity-55 focus:border-[#2F8F63]"
              style={{
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Primary Playful Minimal Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <TactileButton
              size="lg"
              color={primaryBtnConfig.color}
              pulse={primaryBtnConfig.pulse}
              onClick={onToggleStartPause}
              className="min-w-[178px]"
            >
              <PrimaryIcon className="w-4 h-4 fill-current" />
              {primaryBtnConfig.label}
            </TactileButton>

            <AnimatePresence>
              {mode === 'focus' &&
                (status === 'running' ||
                  status === 'paused' ||
                  status === 'distracted') && (
                  <motion.div
                    className="quiet-fade order-last sm:order-none basis-full sm:basis-auto flex justify-center"
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0.9 }}
                    transition={{ duration: 0.14 }}
                  >
                    <TactileButton
                      size="md"
                      color="neutral"
                      onClick={onToggleDistracted}
                      title={isDistracted ? 'End distraction (D)' : 'Log distraction (D)'}
                    >
                      <AlertCircle className="w-4 h-4 text-[#D95D4B]" />
                      {isDistracted ? 'End' : 'Distracted'}
                    </TactileButton>
                  </motion.div>
                )}
            </AnimatePresence>

            <TactileButton
              size="icon"
              color="neutral"
              className="quiet-fade"
              onClick={onRequestReset}
              title="Reset (R)"
              ariaLabel="Reset timer"
            >
              <RotateCcw className="w-4 h-4" />
            </TactileButton>

            <TactileButton
              size="icon"
              color="neutral"
              className="quiet-fade"
              onClick={onSkipSession}
              title={mode === 'focus' ? 'Skip to break (S)' : 'Skip to focus (S)'}
              ariaLabel={mode === 'focus' ? 'Skip to break' : 'Skip to focus'}
            >
              <SkipForward className="w-4 h-4" />
            </TactileButton>
          </div>

          {/* One-time offer, made when it is useful: a session is running */}
          {notifications.shouldOffer && status === 'running' && (
            <div
              className="quiet-fade mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5" />
                Get notified when time's up?
              </span>
              <span className="inline-flex gap-3">
                <button
                  type="button"
                  onClick={() => notifications.setEnabled(true)}
                  className="font-semibold text-[#2F8F63] cursor-pointer py-1"
                >
                  Turn on
                </button>
                <button
                  type="button"
                  onClick={() => notifications.setEnabled(false)}
                  className="font-semibold cursor-pointer py-1"
                >
                  No thanks
                </button>
              </span>
            </div>
          )}

          {/* Calm Bottom Utility Strip with Expandable Sub-Menus */}
          <div
            ref={menuWrapRef}
            className="quiet-fade relative mt-6 sm:mt-8 pt-5 border-t flex flex-wrap items-center justify-between gap-2"
            style={{ borderColor: 'var(--border-card)' }}
          >
            <div className="flex items-center gap-1.5">
              {/* Audio Popover Sub-Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick()
                    setOpenMenu((m) => (m === 'audio' ? null : 'audio'))
                  }}
                  aria-expanded={openMenu === 'audio'}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor:
                      openMenu === 'audio' ||
                      (settings.ambientSound !== 'off' && settings.soundEnabled)
                        ? 'rgba(59, 130, 166, 0.12)'
                        : 'var(--bg-card-subtle)',
                    color:
                      settings.ambientSound !== 'off' && settings.soundEnabled
                        ? '#3B82A6'
                        : 'var(--text-secondary)',
                  }}
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>
                    {settings.ambientSound === 'off' || !settings.soundEnabled
                      ? 'Audio'
                      : AMBIENT_OPTIONS.find((a) => a.id === settings.ambientSound)?.label}
                  </span>
                </button>

                <AnimatePresence>
                  {openMenu === 'audio' && (
                    <motion.div
                      data-popover
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.96 }}
                      transition={{ duration: 0.14 }}
                      className="surface-card-sm absolute bottom-full left-0 mb-2.5 w-60 p-3 z-30 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                          Sound
                        </span>
                        <OnOffPill
                          on={settings.soundEnabled}
                          label="Sound"
                          icon={
                            settings.soundEnabled ? (
                              <Volume2 className="w-3 h-3" />
                            ) : (
                              <VolumeX className="w-3 h-3" />
                            )
                          }
                          onClick={() => {
                            const next = !settings.soundEnabled
                            onUpdateSettings({ soundEnabled: next })
                            if (next) soundEngine.playToggle(true)
                          }}
                        />
                      </div>
                      {notifications.supported && (
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                              Notify when time's up
                            </span>
                            <OnOffPill
                              on={notifications.enabled}
                              label="Notify when time's up"
                              onClick={() => notifications.setEnabled(!notifications.enabled)}
                            />
                          </div>
                          {notifications.blocked && (
                            <p className="text-[11px] font-medium mt-1 text-[#C27419]">
                              Blocked in your browser's site settings
                            </p>
                          )}
                        </div>
                      )}
                      <div className="pt-2 border-t space-y-1" style={{ borderColor: 'var(--border-card)' }}>
                        <div className="text-[11px] font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                          Ambient, plays while you focus
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {AMBIENT_OPTIONS.map((opt) => {
                            const active = settings.ambientSound === opt.id
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick()
                                  onUpdateSettings({
                                    ambientSound: opt.id,
                                    // Choosing a soundscape means wanting to hear it
                                    ...(opt.id !== 'off' && { soundEnabled: true }),
                                  })
                                }}
                                className="rounded-xl px-2 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors"
                                style={{
                                  backgroundColor: active ? '#3B82A6' : 'var(--bg-card-subtle)',
                                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                                }}
                              >
                                {opt.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Focus Guard Popover Sub-Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick()
                    setOpenMenu((m) => (m === 'guard' ? null : 'guard'))
                  }}
                  aria-expanded={openMenu === 'guard'}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor:
                      openMenu === 'guard' || settings.tabGuardEnabled
                        ? 'rgba(217, 138, 43, 0.14)'
                        : 'var(--bg-card-subtle)',
                    color: settings.tabGuardEnabled ? '#C27419' : 'var(--text-secondary)',
                  }}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Guard{settings.tabGuardEnabled ? ': On' : ''}</span>
                </button>

                <AnimatePresence>
                  {openMenu === 'guard' && (
                    <motion.div
                      data-popover
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.96 }}
                      transition={{ duration: 0.14 }}
                      className="surface-card-sm absolute bottom-full left-0 mb-2.5 w-64 p-3.5 z-30 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-bold flex items-center gap-1.5">
                            <Eye className="w-3.5 h-3.5 text-[#D98A2B]" />
                            Tab-switch guard
                          </div>
                          <p className="text-[11px] font-medium mt-0.5 leading-snug" style={{ color: 'var(--text-secondary)' }}>
                            Logs away time during focus as wasted, with a 1-click study undo.
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-label="Tab-switch guard"
                          aria-checked={settings.tabGuardEnabled}
                          onClick={() => {
                            const next = !settings.tabGuardEnabled
                            soundEngine.playToggle(next)
                            onUpdateSettings({ tabGuardEnabled: next })
                          }}
                          className="w-10 h-5.5 rounded-full p-0.5 shrink-0 cursor-pointer transition-colors"
                          style={{
                            backgroundColor: settings.tabGuardEnabled ? '#D98A2B' : 'var(--border-card-deep)',
                          }}
                        >
                          <motion.span
                            layout
                            className="block w-4.5 h-4.5 rounded-full bg-white shadow-xs"
                            style={{ marginLeft: settings.tabGuardEnabled ? 'auto' : 0 }}
                          />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.snowfall}
                aria-label="Snowfall"
                title={
                  settings.snowfall
                    ? 'Turn the snow off. Tip: brush it away, or hold the mouse on an empty spot to roll a snowball'
                    : 'Let it snow'
                }
                onClick={() => {
                  soundEngine.playToggle(!settings.snowfall)
                  onUpdateSettings({ snowfall: !settings.snowfall })
                }}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor: settings.snowfall
                    ? 'rgba(59, 130, 166, 0.12)'
                    : 'var(--bg-card-subtle)',
                  color: settings.snowfall ? '#3B82A6' : 'var(--text-secondary)',
                }}
              >
                <Snowflake className="w-3.5 h-3.5 my-px" />
                <span className="hidden sm:inline">Snow{settings.snowfall ? ': On' : ''}</span>
              </button>

              {/* On phones the top row has no room for it */}
              <FullScreenButton
                isFull={isFullScreen}
                onToggle={onToggleFullScreen}
                className="inline-flex sm:hidden px-2.5 py-1.5 bg-[var(--bg-card-subtle)]"
              />
            </div>

            {/* Pasture Quick Link */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick()
                onNavigate('pasture')
              }}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors hover:brightness-95"
              style={{
                backgroundColor: isGrazing ? 'rgba(47, 143, 99, 0.12)' : 'var(--bg-card-subtle)',
                color: isGrazing ? '#2F8F63' : 'var(--text-secondary)',
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: isGrazing ? '#2F8F63' : '#9C958B' }}
              />
              <span>
                {farm.sheep.length} sheep · +{farmRates.effectiveCoinsPerMin}/min
              </span>
              <ArrowRight className="w-3 h-3 opacity-70" />
            </button>
          </div>
        </motion.div>

        {/* Today at a glance, and the keys worth knowing */}
        <div
          className="quiet-fade mt-4 px-2 flex items-center justify-center md:justify-between gap-4 text-xs font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          <button
            type="button"
            onClick={() => onNavigate('progress')}
            className="cursor-pointer tabular-nums hover:underline underline-offset-4"
          >
            {todayStats.netFocusSec >= 60
              ? [
                  `Today: ${formatDuration(Math.floor(todayStats.netFocusSec / 60) * 60)} focused`,
                  todayStats.completedPomodoros > 0 &&
                    `${todayStats.completedPomodoros} ${todayStats.completedPomodoros === 1 ? 'session' : 'sessions'}`,
                  streakDays > 1 && `${streakDays}-day streak`,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : streakDays > 0
                ? `${streakDays}-day streak. Keep it going today.`
                : 'Your first session today starts here'}
          </button>
          <div className="hidden md:flex items-center gap-4">
            {SHORTCUTS.map((s) => (
              <span key={s.key}>
                <kbd
                  className="px-1.5 py-0.5 rounded-md border mr-1.5 text-[11px] font-sans"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-card)',
                  }}
                >
                  {s.key}
                </kbd>
                {s.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
