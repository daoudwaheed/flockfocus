import { AnimatePresence, motion } from 'framer-motion'
import {
  AlarmClock,
  Clock,
  Database,
  Lock,
  Minus,
  Moon,
  Palette,
  Plus,
  Shield,
  Sun,
  Trash2,
  Volume2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { ClockFace } from '../components/ClockFace'
import { DeleteProgressDialog } from '../components/DeleteProgressDialog'
import { FarmMascot, type MascotMood } from '../components/FarmMascot'
import { MascotAvatar } from '../components/MascotAvatar'
import { useNotificationSetting } from '../hooks/useNotificationSetting'
import {
  CLOCK_FACES,
  DEFAULT_PRESETS,
  type AmbientSoundType,
  type ClockFaceId,
  type CompanionSpecies,
  type FarmState,
  type MascotAccessory,
  type MascotNeckwear,
  type PresetConfig,
  type SkinTone,
  type TimerSettings,
  type WoolColor,
} from '../types/pomodoro'
import { COMPANION_CATALOG } from '../utils/farmEconomy'
import { formatDuration } from '../utils/formatTime'
import {
  formatDay,
  formatMinutes,
  getRecordedKeys,
  plural,
  sumDays,
  type History,
} from '../utils/progressStats'
import { soundEngine } from '../utils/soundEngine'

interface CustomizePageProps {
  settings: TimerSettings
  farm: FarmState
  history: History
  isTimerActive: boolean
  onUpdateSettings: (patch: Partial<TimerSettings>) => void
  onApplyPreset: (preset: PresetConfig) => void
  onUnlockCompanion: (species: CompanionSpecies) => boolean
  onDeleteProgress: (withPasture: boolean) => void
}

type SettingsSection = 'timer' | 'clock' | 'companion' | 'rules' | 'audio' | 'data'
type CompanionSubTab = 'species' | 'colors' | 'wardrobe' | 'moods'

const SIDEBAR_ITEMS: {
  id: SettingsSection
  label: string
  hint: string
  icon: typeof Clock
}[] = [
  { id: 'timer', label: 'Timer', hint: 'Presets & lengths', icon: Clock },
  { id: 'clock', label: 'Clock face', hint: 'Ring, flip, hands', icon: AlarmClock },
  { id: 'companion', label: 'Companion', hint: 'Mascot wardrobe', icon: Palette },
  { id: 'rules', label: 'Focus rules', hint: 'Guards & flow', icon: Shield },
  { id: 'audio', label: 'Audio & theme', hint: 'Sound & appearance', icon: Volume2 },
  { id: 'data', label: 'Your data', hint: 'Delete progress', icon: Database },
]

/** Lets you clear and retype a number; the value is applied on Enter or when you leave. */
function MinutesInput({
  label,
  value,
  min,
  max,
  color,
  onCommit,
}: {
  label: string
  value: number
  min: number
  max: number
  color: string
  onCommit: (next: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)

  const commit = () => {
    if (draft === null) return
    const n = Number(draft)
    if (draft.trim() !== '' && Number.isFinite(n) && n !== value) onCommit(n)
    setDraft(null)
  }

  return (
    <input
      type="number"
      inputMode="numeric"
      aria-label={`${label} minutes`}
      min={min}
      max={max}
      value={draft ?? value}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
      className="no-spinner w-10 text-center font-display text-base font-bold bg-transparent border-b border-transparent focus:outline-none focus:border-current tabular-nums"
      style={{ color }}
    />
  )
}

function CalmToggle({
  label,
  checked,
  onChange,
  accent = '#2F8F63',
}: {
  label: string
  checked: boolean
  onChange: (next: boolean) => void
  accent?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={() => {
        soundEngine.playToggle(!checked)
        onChange(!checked)
      }}
      className="relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 p-0.5"
      style={{
        backgroundColor: checked ? accent : 'var(--border-card-deep)',
      }}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 30 }}
        className="block w-5 h-5 rounded-full bg-white shadow-xs"
        style={{ marginLeft: checked ? 'auto' : 0 }}
      />
    </button>
  )
}

/** The real clock, shrunk and stopped a third of the way into a 25-minute session. */
function ClockThumbnail({ face }: { face: ClockFaceId }) {
  return (
    <span className="block w-[108px] h-[108px]">
      <span className="block w-[270px] h-[270px] origin-top-left scale-[0.4]">
        <ClockFace
          bare
          face={face}
          seconds={1000}
          totalSec={1500}
          progress={1 / 3}
          accentColor="#2F8F63"
          accentColorEnd="#52B483"
          size={270}
        />
      </span>
    </span>
  )
}

export function CustomizePage({
  settings,
  farm,
  history,
  isTimerActive,
  onUpdateSettings,
  onApplyPreset,
  onUnlockCompanion,
  onDeleteProgress,
}: CustomizePageProps) {
  const [section, setSection] = useState<SettingsSection>('timer')
  const [compTab, setCompTab] = useState<CompanionSubTab>('species')
  const [previewMood, setPreviewMood] = useState<MascotMood>('idle')
  const [isDeleting, setIsDeleting] = useState(false)
  const notifications = useNotificationSetting(settings, onUpdateSettings)
  const recorded = useMemo(() => {
    const keys = getRecordedKeys(history)
    return { days: keys.length, since: keys[0], focusSec: sumDays(history, keys).focus }
  }, [history])

  const focusMin = Math.max(1, Math.round(settings.focusDurationSec / 60))
  const shortBreakMin = Math.max(1, Math.round(settings.shortBreakDurationSec / 60))
  const longBreakMin = Math.max(1, Math.round(settings.longBreakDurationSec / 60))
  const isDemoMode =
    settings.focusDurationSec < 60 || settings.shortBreakDurationSec < 60
  const isSheepLike =
    settings.activeCompanion === 'sheep' || settings.activeCompanion === 'lamb'

  const setMinutes = (
    key: 'focusDurationSec' | 'shortBreakDurationSec' | 'longBreakDurationSec',
    min: number,
    max: number,
    value: number
  ) => {
    const clamped = Math.max(min, Math.min(max, Math.round(value)))
    onUpdateSettings({ [key]: clamped * 60 })
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          Tune your timer, style your companion, and organize focus preferences
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sub-Menu Sidebar */}
        <aside className="lg:col-span-3">
          <div className="surface-card-sm p-2 flex lg:flex-col gap-1 overflow-x-auto">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon
              const active = section === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick()
                    setSection(item.id)
                  }}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left cursor-pointer shrink-0 transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--bg-card-subtle)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  <span
                    className="w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0 transition-colors"
                    style={{
                      backgroundColor: active ? 'rgba(47, 143, 99, 0.14)' : 'transparent',
                      color: active ? '#2F8F63' : 'var(--text-muted)',
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="leading-tight">
                    <div className="text-sm font-semibold whitespace-nowrap">{item.label}</div>
                    <div
                      className="text-[11px] font-medium hidden lg:block"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {item.hint}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </aside>

        {/* Right Single Focused Content Panel */}
        <section className="lg:col-span-9 surface-card p-6 sm:p-7 min-h-[380px]">
          <AnimatePresence mode="wait">
            {/* ==================== SECTION 1: TIMER ==================== */}
            {section === 'timer' && (
              <motion.div
                key="set-timer"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="font-display text-lg font-bold">Timer durations</h2>
                  <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Pick a preset or fine-tune each interval
                  </p>
                </div>

                {/* Preset Pills */}
                <div className="flex flex-wrap gap-2">
                  {DEFAULT_PRESETS.map((preset) => {
                    const targetFocus = preset.focusSecOverride ?? preset.focusMin * 60
                    const targetBreak =
                      preset.shortBreakSecOverride ?? preset.shortBreakMin * 60
                    const isSelected =
                      settings.focusDurationSec === targetFocus &&
                      settings.shortBreakDurationSec === targetBreak

                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onApplyPreset(preset)}
                        className="rounded-full border px-4 py-2 text-xs font-semibold cursor-pointer transition-colors"
                        style={{
                          backgroundColor: isSelected
                            ? '#2F8F63'
                            : 'var(--bg-canvas)',
                          borderColor: isSelected
                            ? '#2F8F63'
                            : 'var(--border-card)',
                          color: isSelected
                            ? '#FFFFFF'
                            : 'var(--text-primary)',
                        }}
                      >
                        {preset.name}
                        <span className="ml-1.5 opacity-75">{preset.tagline}</span>
                      </button>
                    )
                  })}
                </div>

                {isDemoMode && (
                  <div
                    className="rounded-2xl px-4 py-2.5 text-xs font-semibold"
                    style={{ backgroundColor: 'rgba(212, 145, 42, 0.12)', color: '#B47818' }}
                  >
                    Turbo Demo active ({formatDuration(settings.focusDurationSec)} focus /{' '}
                    {formatDuration(settings.shortBreakDurationSec)} break) — move any slider to return to minutes.
                  </div>
                )}

                <div className="space-y-4">
                  {[
                    {
                      key: 'focusDurationSec' as const,
                      label: 'Focus session',
                      value: focusMin,
                      min: 1,
                      max: 120,
                      color: '#2F8F63',
                    },
                    {
                      key: 'shortBreakDurationSec' as const,
                      label: 'Short break',
                      value: shortBreakMin,
                      min: 1,
                      max: 45,
                      color: '#3B82A6',
                    },
                    {
                      key: 'longBreakDurationSec' as const,
                      label: 'Long break',
                      value: longBreakMin,
                      min: 5,
                      max: 60,
                      color: '#7E6BC4',
                    },
                  ].map((ctrl) => (
                    <div
                      key={ctrl.key}
                      className="rounded-2xl border p-4 space-y-3"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-card)',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{ctrl.label}</span>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`${ctrl.label}: one minute less`}
                            onClick={() => {
                              soundEngine.playClick()
                              setMinutes(ctrl.key, ctrl.min, ctrl.max, ctrl.value - 1)
                            }}
                            className="w-7 h-7 rounded-full inline-flex items-center justify-center cursor-pointer border"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--border-card)',
                            }}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <div className="inline-flex items-baseline gap-1 min-w-[60px] justify-center">
                            <MinutesInput
                              label={ctrl.label}
                              value={ctrl.value}
                              min={ctrl.min}
                              max={ctrl.max}
                              color={ctrl.color}
                              onCommit={(n) => setMinutes(ctrl.key, ctrl.min, ctrl.max, n)}
                            />
                            <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                              min
                            </span>
                          </div>
                          <button
                            type="button"
                            aria-label={`${ctrl.label}: one minute more`}
                            onClick={() => {
                              soundEngine.playClick()
                              setMinutes(ctrl.key, ctrl.min, ctrl.max, ctrl.value + 1)
                            }}
                            className="w-7 h-7 rounded-full inline-flex items-center justify-center cursor-pointer border"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--border-card)',
                            }}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <input
                        type="range"
                        aria-label={ctrl.label}
                        min={ctrl.min}
                        max={ctrl.max}
                        value={ctrl.value}
                        onChange={(e) =>
                          setMinutes(ctrl.key, ctrl.min, ctrl.max, Number(e.target.value))
                        }
                        className="duo-slider"
                        style={{ '--slider-color': ctrl.color } as React.CSSProperties}
                      />
                    </div>
                  ))}

                  <div
                    className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-card)',
                    }}
                  >
                    <div>
                      <div className="text-sm font-semibold">Long break every</div>
                      <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                        Completed focus sessions per cycle
                      </div>
                    </div>
                    <div className="inline-flex gap-1.5">
                      {[2, 3, 4, 5, 6].map((n) => {
                        const active = settings.sessionsUntilLongBreak === n
                        return (
                          <button
                            key={n}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick()
                              onUpdateSettings({ sessionsUntilLongBreak: n })
                            }}
                            className="w-8 h-8 rounded-full font-display font-bold text-xs cursor-pointer transition-colors"
                            style={{
                              backgroundColor: active ? '#2F8F63' : 'var(--bg-card)',
                              color: active ? '#FFFFFF' : 'var(--text-secondary)',
                              border: `1px solid ${active ? '#2F8F63' : 'var(--border-card)'}`,
                            }}
                          >
                            {n}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ==================== SECTION: CLOCK FACE ==================== */}
            {section === 'clock' && (
              <motion.div
                key="set-clock"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-display text-lg font-bold">Clock face</h2>
                  <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Choose how the timer looks on the Focus screen
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {CLOCK_FACES.map((face) => {
                    const active = settings.clockFace === face.id
                    return (
                      <button
                        key={face.id}
                        type="button"
                        aria-pressed={active}
                        aria-label={`${face.name}: ${face.description}`}
                        onClick={() => {
                          soundEngine.playClick()
                          onUpdateSettings({ clockFace: face.id })
                        }}
                        className="rounded-2xl border p-3.5 text-left cursor-pointer transition-colors"
                        style={{
                          borderColor: active ? '#2F8F63' : 'var(--border-card)',
                          backgroundColor: active ? 'rgba(47, 143, 99, 0.08)' : 'var(--bg-canvas)',
                        }}
                      >
                        <span
                          aria-hidden
                          className="mb-3 flex items-center justify-center rounded-xl py-3"
                          style={{ backgroundColor: 'var(--bg-card)' }}
                        >
                          <ClockThumbnail face={face.id} />
                        </span>
                        <span className="block text-sm font-semibold">{face.name}</span>
                        <span
                          className="block text-[11px] font-medium leading-snug"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {face.description}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {/* ==================== SECTION 2: COMPANION STUDIO (With 4 Sub-Option Tabs!) ==================== */}
            {section === 'companion' && (
              <motion.div
                key="set-companion"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">Companion studio</h2>
                    <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Wallet: {Math.floor(farm.coins)} coins
                    </p>
                  </div>

                  {/* Clean Sub-Option Tabs inside Companion */}
                  <div
                    className="inline-flex p-1 rounded-full gap-0.5"
                    style={{ backgroundColor: 'var(--bg-card-subtle)' }}
                  >
                    {(
                      [
                        { id: 'species', label: 'Species' },
                        { id: 'colors', label: 'Colors' },
                        { id: 'wardrobe', label: 'Wardrobe' },
                        { id: 'moods', label: 'Moods' },
                      ] as { id: CompanionSubTab; label: string }[]
                    ).map((t) => {
                      const active = compTab === t.id
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick()
                            setCompTab(t.id)
                          }}
                          className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors"
                          style={{
                            backgroundColor: active ? 'var(--bg-card)' : 'transparent',
                            color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                            boxShadow: active ? '0 1px 3px rgba(34,32,29,0.08)' : 'none',
                          }}
                        >
                          {t.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Live Preview Stage */}
                <div
                  className="rounded-3xl border py-5 flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-card)',
                  }}
                >
                  <FarmMascot
                    species={settings.activeCompanion}
                    woolColor={settings.woolColor}
                    skinTone={settings.skinTone}
                    accessory={settings.mascotAccessory}
                    neckwear={settings.mascotNeckwear}
                    mode="focus"
                    status="idle"
                    celebrating={false}
                    forcedMood={previewMood}
                    hideSpeechBubble
                    size={190}
                  />
                </div>

                {/* Sub-Tab Content (One Clean Group at a Time!) */}
                <AnimatePresence mode="wait">
                  {compTab === 'species' && (
                    <motion.div
                      key="ct-species"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.1 }}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                    >
                      {COMPANION_CATALOG.map((comp) => {
                        const unlocked = farm.unlockedCompanions.includes(comp.id)
                        const active = settings.activeCompanion === comp.id
                        const canAfford = farm.coins >= comp.unlockCost

                        return (
                          <button
                            key={comp.id}
                            type="button"
                            onClick={() => {
                              if (unlocked) {
                                if (comp.id === 'sheepdog') soundEngine.playBark()
                                else soundEngine.playBaa()
                                onUpdateSettings({ activeCompanion: comp.id })
                              } else if (canAfford) {
                                onUnlockCompanion(comp.id)
                              }
                            }}
                            className="rounded-2xl border p-3.5 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors"
                            style={{
                              borderColor: active ? '#2F8F63' : 'var(--border-card)',
                              backgroundColor: active
                                ? 'rgba(47, 143, 99, 0.08)'
                                : 'var(--bg-canvas)',
                              opacity: unlocked || canAfford ? 1 : 0.6,
                            }}
                          >
                            <div className="flex items-center gap-3">
                              <MascotAvatar species={comp.id} size={38} />
                              <div>
                                <div className="font-display text-sm font-bold">{comp.name}</div>
                                <div className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                                  {comp.role}
                                </div>
                              </div>
                            </div>
                            {unlocked ? (
                              active && (
                                <span className="rounded-full bg-[#2F8F63] px-2 py-0.5 text-[10px] font-semibold text-white">
                                  Active
                                </span>
                              )
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#B47818] dark:text-[#F0C165]"
                                style={{ backgroundColor: 'rgba(212, 145, 42, 0.14)' }}
                              >
                                <Lock className="w-2.5 h-2.5" />
                                {comp.unlockCost}
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </motion.div>
                  )}

                  {compTab === 'colors' && (
                    <motion.div
                      key="ct-colors"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.1 }}
                      className="space-y-4"
                    >
                      {!isSheepLike ? (
                        <div className="text-xs font-medium py-4 text-center" style={{ color: 'var(--text-secondary)' }}>
                          Wool & skin tone customization is available for Woolly and Pippin.
                        </div>
                      ) : (
                        <>
                          <div>
                            <div className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                              Wool color
                            </div>
                            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                              {(
                                [
                                  { id: 'snow', label: 'White', swatch: '#FFFDF9' },
                                  { id: 'cream', label: 'Cream', swatch: '#FFF8E8' },
                                  { id: 'lavender', label: 'Lilac', swatch: '#E6D6FA' },
                                  { id: 'peach', label: 'Peach', swatch: '#FADAC7' },
                                  { id: 'charcoal', label: 'Smoky', swatch: '#4E4A52' },
                                  { id: 'golden', label: 'Gold', swatch: '#F5CA4C' },
                                ] as { id: WoolColor; label: string; swatch: string }[]
                              ).map((w) => {
                                const active = settings.woolColor === w.id
                                return (
                                  <button
                                    key={w.id}
                                    type="button"
                                    onClick={() => {
                                      soundEngine.playClick()
                                      onUpdateSettings({ woolColor: w.id })
                                    }}
                                    className="rounded-xl border p-2.5 flex flex-col items-center gap-1.5 cursor-pointer"
                                    style={{
                                      borderColor: active ? '#2F8F63' : 'var(--border-card)',
                                      backgroundColor: active
                                        ? 'rgba(47, 143, 99, 0.08)'
                                        : 'var(--bg-canvas)',
                                    }}
                                  >
                                    <span
                                      className="w-6 h-6 rounded-full border border-black/10"
                                      style={{ backgroundColor: w.swatch }}
                                    />
                                    <span className="text-[11px] font-semibold">{w.label}</span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>

                          <div>
                            <div className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                              Face & hoof tone
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              {(
                                [
                                  { id: 'charcoal', label: 'Dark grey', swatch: '#353138' },
                                  { id: 'midnight', label: 'Jet black', swatch: '#232127' },
                                  { id: 'espresso', label: 'Warm cocoa', swatch: '#4B3932' },
                                ] as { id: SkinTone; label: string; swatch: string }[]
                              ).map((sk) => {
                                const active = settings.skinTone === sk.id
                                return (
                                  <button
                                    key={sk.id}
                                    type="button"
                                    onClick={() => {
                                      soundEngine.playClick()
                                      onUpdateSettings({ skinTone: sk.id })
                                    }}
                                    className="rounded-xl border px-3 py-2.5 flex items-center gap-2.5 cursor-pointer"
                                    style={{
                                      borderColor: active ? '#2F8F63' : 'var(--border-card)',
                                      backgroundColor: active
                                        ? 'rgba(47, 143, 99, 0.08)'
                                        : 'var(--bg-canvas)',
                                    }}
                                  >
                                    <span
                                      className="w-5 h-5 rounded-full shrink-0 border border-white/25"
                                      style={{ backgroundColor: sk.swatch }}
                                    />
                                    <span className="text-xs font-semibold">{sk.label}</span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        </>
                      )}
                    </motion.div>
                  )}

                  {compTab === 'wardrobe' && (
                    <motion.div
                      key="ct-wardrobe"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.1 }}
                      className="space-y-4"
                    >
                      <div>
                        <div className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                          Neckwear
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(
                            [
                              { id: 'cowbell', label: 'Cowbell' },
                              { id: 'bandana', label: 'Bandana' },
                              { id: 'scarf', label: 'Scarf' },
                              { id: 'bowtie', label: 'Bowtie' },
                              { id: 'none', label: 'None' },
                            ] as { id: MascotNeckwear; label: string }[]
                          ).map((n) => {
                            const active = settings.mascotNeckwear === n.id
                            return (
                              <button
                                key={n.id}
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick()
                                  onUpdateSettings({ mascotNeckwear: n.id })
                                }}
                                className="rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
                                style={{
                                  borderColor: active ? '#2F8F63' : 'var(--border-card)',
                                  backgroundColor: active ? '#2F8F63' : 'var(--bg-canvas)',
                                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                                }}
                              >
                                {n.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                          Head gear
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(
                            [
                              { id: 'auto', label: 'Auto-switch' },
                              { id: 'glasses', label: 'Glasses' },
                              { id: 'headphones', label: 'Headphones' },
                              { id: 'strawhat', label: 'Straw hat' },
                              { id: 'gradcap', label: 'Grad cap' },
                              { id: 'crown', label: 'Crown' },
                              { id: 'none', label: 'None' },
                            ] as { id: MascotAccessory; label: string }[]
                          ).map((acc) => {
                            const active = settings.mascotAccessory === acc.id
                            return (
                              <button
                                key={acc.id}
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick()
                                  onUpdateSettings({ mascotAccessory: acc.id })
                                }}
                                className="rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
                                style={{
                                  borderColor: active ? '#3B82A6' : 'var(--border-card)',
                                  backgroundColor: active ? '#3B82A6' : 'var(--bg-canvas)',
                                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                                }}
                              >
                                {acc.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {compTab === 'moods' && (
                    <motion.div
                      key="ct-moods"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.1 }}
                      className="flex flex-wrap justify-center gap-2 py-2"
                    >
                      {(
                        [
                          { id: 'idle', label: 'Idle' },
                          { id: 'focus', label: 'Focusing' },
                          { id: 'break', label: 'Break' },
                          { id: 'paused', label: 'Paused' },
                          { id: 'wasted', label: 'Overtime' },
                          { id: 'celebrate', label: 'Celebrate' },
                        ] as { id: MascotMood; label: string }[]
                      ).map((m) => {
                        const active = previewMood === m.id
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick()
                              setPreviewMood(m.id)
                            }}
                            className="px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-colors border"
                            style={{
                              borderColor: active ? '#2F8F63' : 'var(--border-card)',
                              backgroundColor: active ? '#2F8F63' : 'var(--bg-canvas)',
                              color: active ? '#FFFFFF' : 'var(--text-secondary)',
                            }}
                          >
                            {m.label}
                          </button>
                        )
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {/* ==================== SECTION 3: FOCUS RULES ==================== */}
            {section === 'rules' && (
              <motion.div
                key="set-rules"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="space-y-4"
              >
                <div>
                  <h2 className="font-display text-lg font-bold">Focus rules</h2>
                  <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Control wasted-time detection and automatic phase transitions
                  </p>
                </div>

                <div
                  className="rounded-2xl border divide-y"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-card)' }}
                >
                  {/* Break Overtime */}
                  <div className="p-4 space-y-3" style={{ borderColor: 'var(--border-card)' }}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold">Break overtime tracking</div>
                        <div className="text-xs font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                          Stalling past break end logs extra seconds as wasted
                        </div>
                      </div>
                      <CalmToggle
                        label="Break overtime tracking"
                        checked={settings.trackBreakOvertime}
                        onChange={(v) => onUpdateSettings({ trackBreakOvertime: v })}
                        accent="#D95D4B"
                      />
                    </div>
                    {settings.trackBreakOvertime && (
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                          Grace period
                        </span>
                        <div className="inline-flex gap-1.5">
                          {[0, 5, 15, 30].map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => {
                                soundEngine.playClick()
                                onUpdateSettings({ overtimeGraceSec: sec })
                              }}
                              className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
                              style={{
                                backgroundColor:
                                  settings.overtimeGraceSec === sec ? '#D95D4B' : 'var(--bg-card)',
                                color:
                                  settings.overtimeGraceSec === sec ? '#FFFFFF' : 'var(--text-secondary)',
                              }}
                            >
                              {sec}s
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Tab Guard */}
                  <div className="p-4 space-y-3" style={{ borderColor: 'var(--border-card)' }}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold">Strict tab-switch guard</div>
                        <div className="text-xs font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                          Logs off-tab time during focus as wasted (with 1-click undo)
                        </div>
                      </div>
                      <CalmToggle
                        label="Strict tab-switch guard"
                        checked={settings.tabGuardEnabled}
                        onChange={(v) => onUpdateSettings({ tabGuardEnabled: v })}
                        accent="#D98A2B"
                      />
                    </div>
                    {settings.tabGuardEnabled && (
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                          Quick-peek forgiveness
                        </span>
                        <div className="inline-flex gap-1.5">
                          {[3, 5, 10, 20].map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => {
                                soundEngine.playClick()
                                onUpdateSettings({ tabGuardGraceSec: sec })
                              }}
                              className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
                              style={{
                                backgroundColor:
                                  settings.tabGuardGraceSec === sec ? '#D98A2B' : 'var(--bg-card)',
                                color:
                                  settings.tabGuardGraceSec === sec ? '#FFFFFF' : 'var(--text-secondary)',
                              }}
                            >
                              {sec}s
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Auto starts */}
                  <div className="p-4 flex items-center justify-between gap-4" style={{ borderColor: 'var(--border-card)' }}>
                    <div>
                      <div className="text-sm font-semibold">Auto-start breaks</div>
                      <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                        Begin breaks immediately after completing focus
                      </div>
                    </div>
                    <CalmToggle
                      label="Auto-start breaks"
                      checked={settings.autoStartBreak}
                      onChange={(v) => onUpdateSettings({ autoStartBreak: v })}
                      accent="#3B82A6"
                    />
                  </div>

                  <div className="p-4 flex items-center justify-between gap-4" style={{ borderColor: 'var(--border-card)' }}>
                    <div>
                      <div className="text-sm font-semibold">Auto-start next focus</div>
                      <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                        Jump right back in when a break finishes
                      </div>
                    </div>
                    <CalmToggle
                      label="Auto-start next focus"
                      checked={settings.autoStartFocus}
                      onChange={(v) => onUpdateSettings({ autoStartFocus: v })}
                    />
                  </div>

                  <div className="p-4 flex items-center justify-between gap-4" style={{ borderColor: 'var(--border-card)' }}>
                    <div>
                      <div className="text-sm font-semibold">Quiet screen</div>
                      <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                        Fade everything but the timer while you focus. Move the mouse to bring it back
                      </div>
                    </div>
                    <CalmToggle
                      label="Quiet screen"
                      checked={settings.quietMode}
                      onChange={(v) => onUpdateSettings({ quietMode: v })}
                    />
                  </div>
                </div>

                {/* Tidy Keyboard Shortcuts Reference */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  {[
                    { k: 'Space', label: 'Start / Pause' },
                    { k: 'D', label: 'Distracted' },
                    { k: 'S', label: 'Skip' },
                    { k: 'R', label: 'Reset' },
                    { k: 'F', label: 'Full screen' },
                    { k: 'M', label: 'Mute' },
                  ].map((s) => (
                    <span key={s.k}>
                      <kbd
                        className="px-1.5 py-0.5 rounded-md border mr-1.5 text-[11px]"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-card)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {s.k}
                      </kbd>
                      {s.label}
                    </span>
                  ))}
                </div>
              </motion.div>
            )}

            {/* ==================== SECTION 4: AUDIO & THEME ==================== */}
            {section === 'audio' && (
              <motion.div
                key="set-audio"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-display text-lg font-bold">Audio & appearance</h2>
                  <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Choose your ambient soundscape and light or warm-dark workspace
                  </p>
                </div>

                {/* Sound effects */}
                <div
                  className="rounded-2xl border p-4 space-y-4"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-card)' }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold">Sound</div>
                      <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                        Chimes, sheep baas, and the ambient soundscape
                      </div>
                    </div>
                    <CalmToggle
                      label="Sound"
                      checked={settings.soundEnabled}
                      onChange={(v) => onUpdateSettings({ soundEnabled: v })}
                    />
                  </div>

                  {settings.soundEnabled && (
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        aria-label="Volume"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={settings.soundVolume}
                        onChange={(e) =>
                          onUpdateSettings({ soundVolume: Number(e.target.value) })
                        }
                        className="duo-slider flex-1"
                        style={{ '--slider-color': '#2F8F63' } as React.CSSProperties}
                      />
                      <button
                        type="button"
                        onClick={() => soundEngine.playBuy()}
                        className="px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer border"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-card)',
                        }}
                      >
                        Test chime
                      </button>
                    </div>
                  )}

                  <div className="pt-3 border-t" style={{ borderColor: 'var(--border-card)' }}>
                    <div className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Ambient soundscape, plays while you focus
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'off', label: 'Off' },
                          { id: 'rain', label: 'Soft rain' },
                          { id: 'brown', label: 'Deep hum' },
                          { id: 'lofi', label: 'Zen chimes' },
                        ] as { id: AmbientSoundType; label: string }[]
                      ).map((amb) => {
                        const active = settings.ambientSound === amb.id
                        return (
                          <button
                            key={amb.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick()
                              onUpdateSettings({
                                ambientSound: amb.id,
                                // Choosing a soundscape means wanting to hear it
                                ...(amb.id !== 'off' && { soundEnabled: true }),
                              })
                            }}
                            className="rounded-full border px-4 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
                            style={{
                              borderColor: active ? '#3B82A6' : 'var(--border-card)',
                              backgroundColor: active ? '#3B82A6' : 'var(--bg-card)',
                              color: active ? '#FFFFFF' : 'var(--text-secondary)',
                            }}
                          >
                            {amb.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {/* Notifications */}
                {notifications.supported && (
                  <div
                    className="rounded-2xl border p-4 flex items-center justify-between gap-4"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-card)' }}
                  >
                    <div>
                      <div className="text-sm font-semibold">Notifications</div>
                      <div
                        className="text-xs font-medium"
                        style={{ color: notifications.blocked ? '#C27419' : 'var(--text-secondary)' }}
                      >
                        {notifications.blocked
                          ? "Blocked. Allow them in your browser's site settings"
                          : "Tells you when time's up while you are in another tab or app"}
                      </div>
                    </div>
                    <CalmToggle
                      label="Notifications"
                      checked={notifications.enabled}
                      onChange={(v) => void notifications.setEnabled(v)}
                    />
                  </div>
                )}

                {/* Snowfall */}
                <div
                  className="rounded-2xl border p-4 flex items-center justify-between gap-4"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-card)' }}
                >
                  <div>
                    <div className="text-sm font-semibold">Snowfall</div>
                    <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Snow settles on the Focus screen. Brush it off, or hold the mouse on an empty
                      spot to roll a snowball
                    </div>
                  </div>
                  <CalmToggle
                    label="Snowfall"
                    checked={settings.snowfall}
                    onChange={(v) => onUpdateSettings({ snowfall: v })}
                    accent="#3B82A6"
                  />
                </div>

                {/* Appearance */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { dark: false, label: 'Warm Linen', desc: 'Bright daytime focus', icon: Sun },
                    { dark: true, label: 'Obsidian', desc: 'Cozy low-light study', icon: Moon },
                  ].map((opt) => {
                    const Icon = opt.icon
                    const active = settings.darkMode === opt.dark
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick()
                          onUpdateSettings({ darkMode: opt.dark })
                        }}
                        className="rounded-2xl border p-4 text-left flex items-center gap-3 cursor-pointer transition-colors"
                        style={{
                          borderColor: active ? '#2F8F63' : 'var(--border-card)',
                          backgroundColor: active
                            ? 'rgba(47, 143, 99, 0.08)'
                            : 'var(--bg-canvas)',
                        }}
                      >
                        <span
                          className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: opt.dark ? '#282622' : '#FFFFFF',
                            color: opt.dark ? '#F0C165' : '#D98A2B',
                            border: '1px solid var(--border-card)',
                          }}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div>
                          <div className="text-sm font-semibold">{opt.label}</div>
                          <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                            {opt.desc}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {/* ==================== SECTION 5: YOUR DATA ==================== */}
            {section === 'data' && (
              <motion.div
                key="set-data"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-display text-lg font-bold">Your data</h2>
                  <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Everything is saved in this browser only
                  </p>
                </div>

                <div
                  className="rounded-2xl border divide-y"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-card)' }}
                >
                  <div className="p-4" style={{ borderColor: 'var(--border-card)' }}>
                    <div className="text-sm font-semibold">Recorded so far</div>
                    <div className="text-xs font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {recorded.days === 0
                        ? 'Nothing yet'
                        : `${formatMinutes(recorded.focusSec)} of focus over ${plural(recorded.days, 'day')}, since ${formatDay(recorded.since, true)}`}
                    </div>
                  </div>

                  <div
                    className="p-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3"
                    style={{ borderColor: 'var(--border-card)' }}
                  >
                    <div className="flex-1 min-w-[180px]">
                      <div className="text-sm font-semibold">Delete all progress</div>
                      <div className="text-xs font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        Reports, streak, discoveries and personal bests. Your settings stay
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick()
                        setIsDeleting(true)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold cursor-pointer text-[#C24B3A] dark:text-[#E88565]"
                      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-card)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete…
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>

      <DeleteProgressDialog
        open={isDeleting}
        recordedDays={recorded.days}
        focusSec={recorded.focusSec}
        farm={farm}
        isTimerActive={isTimerActive}
        onDelete={(withPasture) => {
          setIsDeleting(false)
          onDeleteProgress(withPasture)
        }}
        onCancel={() => setIsDeleting(false)}
      />
    </div>
  )
}
