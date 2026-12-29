import confetti from 'canvas-confetti'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BarChart3,
  Coins,
  Moon,
  Settings,
  Sprout,
  Sun,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'
import { AbandonModal } from './components/AbandonModal'
import { AlertToast } from './components/AlertToast'
import { MascotAvatar } from './components/mascot/MascotAvatar'
import { useFullScreen } from './hooks/useFullScreen'
import { useHashPage } from './hooks/useHashPage'
import { usePomodoroEngine } from './hooks/usePomodoroEngine'
import { useQuietMode } from './hooks/useQuietMode'
import { CustomizePage } from './pages/CustomizePage'
import { FocusPage } from './pages/FocusPage'
import { PasturePage } from './pages/PasturePage'
import { ProgressPage } from './pages/ProgressPage'
import type { AppPage } from './types/pomodoro'
import { formatClockString } from './utils/formatTime'
import { soundEngine } from './utils/soundEngine'

const NAV_ITEMS: { id: AppPage; label: string; icon: typeof Timer }[] = [
  { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'pasture', label: 'Pasture', icon: Sprout },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'customize', label: 'Settings', icon: Settings },
]

export function App() {
  const [page, setPage] = useHashPage()
  const { isFull, toggleFull } = useFullScreen(page === 'focus')

  const fireConfetti = useCallback(() => {
    const colors = ['#2F8F63', '#E5A93B', '#3B82A6', '#FFFDF8', '#7E6BC4']
    confetti({
      particleCount: 65,
      spread: 68,
      origin: { y: 0.62 },
      colors,
      disableForReducedMotion: true,
    })
  }, [])

  const engine = usePomodoroEngine(fireConfetti)
  const {
    settings,
    history,
    farm,
    todayStats,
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
    dismissAlert,
    buySheep,
    buySheepdog,
    upgradeInfra,
    buyDecor,
    unlockCompanion,
  } = engine

  // Space should press the focused button only when the user got there with Tab
  const isTabbingRef = useRef(false)
  useEffect(() => {
    const onPointerDown = () => {
      isTabbingRef.current = false
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') isTabbingRef.current = true
      if (leaveIntent || document.querySelector('[aria-modal="true"]')) return
      // Leave browser shortcuts such as Ctrl+R and Ctrl+D alone
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.code === 'Space') {
        if (target?.tagName === 'BUTTON') {
          if (isTabbingRef.current) return
          target.blur()
        }
        e.preventDefault()
        if (!e.repeat) toggleStartPause()
        return
      }
      if (e.repeat) return
      if (e.key.toLowerCase() === 'r') {
        requestReset()
      } else if (e.key.toLowerCase() === 's') {
        skipSession()
      } else if (e.key.toLowerCase() === 'd') {
        toggleDistracted()
      } else if (e.key.toLowerCase() === 'f') {
        toggleFull()
      } else if (e.key.toLowerCase() === 'm') {
        updateSettings({ soundEnabled: !settings.soundEnabled })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    leaveIntent,
    requestReset,
    settings.soundEnabled,
    skipSession,
    toggleDistracted,
    toggleFull,
    toggleStartPause,
    updateSettings,
  ])

  const navigate = (next: AppPage) => {
    if (next === page) return
    soundEngine.playClick()
    setPage(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const showFloatingClockPill = page !== 'focus' && status !== 'idle'
  const isQuiet = useQuietMode(
    settings.quietMode && page === 'focus' && status === 'running' && mode === 'focus'
  )

  return (
    <div
      data-quiet={isQuiet}
      className="min-h-screen bg-ambient-linen flex flex-col pb-20 md:pb-10"
    >
      {/* Calm Minimalist Translucent Header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 82%, transparent)',
          borderColor: 'var(--border-card)',
        }}
      >
        <div className="quiet-fade max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand Wordmark: on small phones only the logo stays when space runs out */}
          <button
            type="button"
            aria-label="FlockFocus"
            onClick={() => navigate('focus')}
            className="flex items-center gap-2.5 cursor-pointer text-left shrink-0 group"
          >
            <motion.div
              whileHover={{ rotate: [-5, 6, 0], scale: 1.05 }}
              transition={{ duration: 0.4 }}
              className="w-9 h-9 rounded-xl bg-[#2F8F63] flex items-center justify-center shadow-xs select-none"
            >
              <MascotAvatar who="sheep" size={30} />
            </motion.div>
            <span
              className={`font-display text-lg font-bold tracking-tight ${
                showFloatingClockPill ? 'max-[480px]:hidden' : 'max-[340px]:hidden'
              }`}
            >
              Flock<span className="text-[#2F8F63]">Focus</span>
            </span>
          </button>

          {/* Calm Segmented Top Navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden md:inline-flex items-center p-1 rounded-full gap-0.5 shrink-0"
            style={{ backgroundColor: 'var(--bg-card-subtle)' }}
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = page === item.id
              const showLiveClockInline = item.id === 'focus' && showFloatingClockPill

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className="relative px-3.5 py-1.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                  style={{
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="navActivePill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 rounded-full"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        boxShadow: '0 1px 4px rgba(34, 32, 29, 0.08)',
                      }}
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5" style={{ color: active ? '#2F8F63' : undefined }} />
                    <span>{item.label}</span>
                    {showLiveClockInline && (
                      <span
                        className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-display font-bold tabular-nums text-white"
                        style={{
                          backgroundColor:
                            status === 'overtime' || status === 'distracted'
                              ? '#D95D4B'
                              : status === 'paused'
                                ? '#D98A2B'
                                : '#2F8F63',
                        }}
                      >
                        {status === 'overtime'
                          ? `+${formatClockString(overtimeSec)}`
                          : status === 'distracted'
                            ? `+${formatClockString(currentDistractionSec)}`
                            : formatClockString(remainingSec)}
                      </span>
                    )}
                  </span>
                </button>
              )
            })}
          </nav>

          {/* Compact Right Utility Cluster */}
          <div className="flex items-center gap-1.5 shrink-0">
            {showFloatingClockPill && (
              <button
                type="button"
                onClick={() => navigate('focus')}
                className="md:hidden inline-flex items-center gap-1 rounded-full px-2.5 py-1 border text-xs font-display font-bold tabular-nums cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor:
                    status === 'overtime' || status === 'distracted'
                      ? '#D95D4B'
                      : status === 'paused'
                        ? '#D98A2B'
                        : '#2F8F63',
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                {status === 'overtime'
                  ? `+${formatClockString(overtimeSec)}`
                  : status === 'distracted'
                    ? `+${formatClockString(currentDistractionSec)}`
                    : formatClockString(remainingSec)}
              </button>
            )}

            {/* Farm Coins Pill */}
            <button
              type="button"
              onClick={() => navigate('pasture')}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 border text-xs font-bold cursor-pointer tabular-nums text-[#B47818] dark:text-[#F0C165] transition-colors hover:brightness-95"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-card)',
              }}
              title="Open pasture & market"
            >
              <Coins className="w-3.5 h-3.5 text-[#D4912A]" />
              <span>{Math.floor(farm.coins)}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !settings.soundEnabled
                updateSettings({ soundEnabled: next })
                if (next) soundEngine.playToggle(true)
              }}
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              title={settings.soundEnabled ? 'Mute (M)' : 'Unmute (M)'}
              className="p-2 rounded-full border cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-card)',
                color: settings.soundEnabled ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick()
                updateSettings({ darkMode: !settings.darkMode })
              }}
              aria-label={settings.darkMode ? 'Use light theme' : 'Use dark theme'}
              title={settings.darkMode ? 'Light theme' : 'Dark theme'}
              className="p-2 rounded-full border cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-card)',
              }}
            >
              {settings.darkMode ? (
                <Sun className="w-4 h-4 text-[#E5A93B]" />
              ) : (
                <Moon className="w-4 h-4 text-[#6E685F]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-10">
        <AnimatePresence mode="wait">
          {page === 'focus' && (
            <motion.div
              key="page-focus"
              // Slides with `top`, as a transform would drag the fixed snow layer along
              className="relative"
              initial={{ opacity: 0, top: 6 }}
              animate={{ opacity: 1, top: 0 }}
              exit={{ opacity: 0, top: -4 }}
              transition={{ duration: 0.12 }}
            >
              <FocusPage
                settings={settings}
                farm={farm}
                todayStats={todayStats}
                currentTask={currentTask}
                setCurrentTask={setCurrentTask}
                mode={mode}
                status={status}
                remainingSec={remainingSec}
                phaseTotalSec={phaseTotalSec}
                progress={progress}
                endsAt={endsAt}
                cycleIndex={cycleIndex}
                streakDays={streakDays}
                currentPauseSec={currentPauseSec}
                overtimeSec={overtimeSec}
                currentDistractionSec={currentDistractionSec}
                celebrating={celebrating}
                mascotAlert={mascotAlert}
                isFullScreen={isFull}
                isQuiet={isQuiet}
                onToggleFullScreen={toggleFull}
                onToggleStartPause={toggleStartPause}
                onToggleDistracted={toggleDistracted}
                onRequestReset={requestReset}
                onSkipSession={skipSession}
                onSwitchMode={switchMode}
                onReclaimTabTime={reclaimTabAwayTime}
                onDismissAlert={dismissAlert}
                onUpdateSettings={updateSettings}
                onApplyPreset={applyPreset}
                onNavigate={navigate}
              />
            </motion.div>
          )}

          {page === 'pasture' && (
            <motion.div
              key="page-pasture"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
            >
              <PasturePage
                farm={farm}
                mode={mode}
                status={status}
                darkMode={settings.darkMode}
                recentCoinTick={recentCoinTick}
                onBuySheep={buySheep}
                onBuySheepdog={buySheepdog}
                onUpgradeInfra={upgradeInfra}
                onBuyDecor={buyDecor}
                onGoToFocus={() => navigate('focus')}
              />
            </motion.div>
          )}

          {page === 'progress' && (
            <motion.div
              key="page-progress"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
            >
              <ProgressPage
                history={history}
                todayKey={todayStats.dateKey}
                farm={farm}
                streakDays={streakDays}
                mode={mode}
                status={status}
                sessionFocusSec={sessionFocusSec}
                currentTask={currentTask}
                overtimeSec={overtimeSec}
                overtimeGraceSec={settings.overtimeGraceSec}
                onResetToday={resetTodayStats}
                onStartFocusing={() => navigate('focus')}
              />
            </motion.div>
          )}

          {page === 'customize' && (
            <motion.div
              key="page-customize"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
            >
              <CustomizePage
                settings={settings}
                farm={farm}
                history={history}
                isTimerActive={status !== 'idle'}
                onUpdateSettings={updateSettings}
                onApplyPreset={applyPreset}
                onUnlockCompanion={unlockCompanion}
                onDeleteProgress={deleteAllProgress}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        data-snow="nav"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t px-3 py-2 backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 94%, transparent)',
          borderColor: 'var(--border-card)',
        }}
      >
        <div className="quiet-fade grid grid-cols-4 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = page === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: active ? 'rgba(47, 143, 99, 0.12)' : 'transparent',
                  color: active ? '#2F8F63' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      <AlertToast
        alert={page === 'focus' ? null : mascotAlert}
        who={settings.activeCompanion}
        coatId={settings.coats[settings.activeCompanion]}
        onReclaim={reclaimTabAwayTime}
        onDismiss={dismissAlert}
      />

      <AbandonModal
        intent={leaveIntent}
        elapsedSec={sessionFocusSec}
        onAbandon={abandonFocusSession}
        onKeep={finishEarlyKeepFocus}
        onKeepGoing={startTimer}
        onCancel={cancelLeave}
      />
    </div>
  )
}

export default App
