export type AppPage = 'focus' | 'pasture' | 'progress' | 'customize'

export type TimerMode = 'focus' | 'shortBreak' | 'longBreak'

export type TimerStatus =
  | 'idle'
  | 'running'
  | 'paused'
  | 'overtime'
  | 'distracted'

export type CompanionId =
  | 'sheep'
  | 'dog'
  | 'owl'
  | 'cat'
  | 'frog'
  | 'capybara'
  | 'goose'
  | 'snail'

export type MascotMood = 'idle' | 'focus' | 'break' | 'paused' | 'wasted' | 'celebrate'

export type MascotAccessory =
  | 'none'
  | 'glasses'
  | 'headphones'
  | 'strawhat'
  | 'gradcap'
  | 'crown'
  | 'beanie'

export type MascotNeckwear = 'none' | 'bandana' | 'cowbell' | 'scarf' | 'bowtie'

export type AmbientSoundType = 'off' | 'rain' | 'brown' | 'lofi'

export type ClockFaceId = 'ring' | 'flip' | 'hands' | 'disc' | 'dots' | 'digits'

/** 'ask' means the user has not been offered notifications yet. */
export type NotificationPreference = 'ask' | 'on' | 'off'

/** What the user was trying to do when we asked about their unfinished session. */
export type LeaveIntent =
  | { kind: 'reset' }
  | { kind: 'skip' }
  | { kind: 'mode'; mode: TimerMode }

export interface TimerSettings {
  focusDurationSec: number
  shortBreakDurationSec: number
  longBreakDurationSec: number
  sessionsUntilLongBreak: number
  autoStartBreak: boolean
  autoStartFocus: boolean
  trackBreakOvertime: boolean
  overtimeGraceSec: number
  tabGuardEnabled: boolean
  tabGuardGraceSec: number
  soundEnabled: boolean
  soundVolume: number
  ambientSound: AmbientSoundType
  notifications: NotificationPreference
  quietMode: boolean
  clockFace: ClockFaceId
  snowfall: boolean
  darkMode: boolean
  activeCompanion: CompanionId
  /** The colours picked for each companion. Missing means its own. */
  coats: Partial<Record<CompanionId, string>>
  mascotAccessory: MascotAccessory
  mascotNeckwear: MascotNeckwear
}

export interface WastedBreakdown {
  breakOvertimeSec: number
  abandonedSec: number
  tabAwaySec: number
  manualDistractionSec: number
}

export type TimelineEventType =
  | 'focus_complete'
  | 'focus_partial'
  | 'break_complete'
  | 'pause'
  | 'overtime'
  | 'abandoned'
  | 'tab_away'
  | 'distracted'

export interface TimelineEvent {
  id: string
  type: TimelineEventType
  durationSec: number
  /** When it ended. */
  timestamp: number
  label: string
  coinsEarned?: number

  /* Focus sessions only, and missing on sessions logged before these were recorded */
  task?: string
  startedAt?: number
  /** How long the session was meant to be. */
  plannedSec?: number
  /** Times it was paused, distracted, or caught on another tab. */
  stops?: number
  stoppedSec?: number
  /** Focus time before the first stop. */
  firstStopSec?: number
  sound?: AmbientSoundType
}

export type SpanKind = 'focus' | 'break' | 'paused' | 'wasted'

/** A stretch of the day. Times are in seconds, the start counted from 1970. */
export type DaySpan = [kind: SpanKind, startSec: number, durationSec: number]

export interface DailyStats {
  dateKey: string
  netFocusSec: number
  netBreakSec: number
  pausedSec: number
  wasted: WastedBreakdown
  completedPomodoros: number
  xp: number
  coinsEarned: number
  timeline: TimelineEvent[]
  /** What happened when. Missing on days logged before this was recorded. */
  spans?: DaySpan[]
}

export interface MascotAlert {
  id: number
  mood: 'celebrate' | 'tab_caught' | 'overtime' | 'abandoned' | 'encouragement' | 'poke'
  message: string
  reclaimableSec?: number
}

export interface PresetConfig {
  id: string
  name: string
  tagline: string
  emoji: string
  focusMin: number
  shortBreakMin: number
  longBreakMin: number
  sessionsUntilLongBreak: number
  focusSecOverride?: number
  shortBreakSecOverride?: number
  longBreakSecOverride?: number
}

/* ==================== FARM ECONOMY TYPES ==================== */

export type SheepBreedId = 'woolly' | 'lamb' | 'merino' | 'golden'

export interface FarmSheep {
  id: string
  breed: SheepBreedId
  name: string
  adoptedAt: number
}

export type InfrastructureId = 'barn' | 'windmill' | 'pond' | 'haystack'

export type FarmDecorId =
  | 'orchard'
  | 'beehives'
  | 'well'
  | 'campfire'
  | 'flowerbed'

export interface FarmState {
  coins: number
  lifetimeCoins: number
  sheep: FarmSheep[]
  sheepdogs: number // 0 to 2 herding border collies
  upgrades: Record<InfrastructureId, number>
  decor: FarmDecorId[]
  unlockedCompanions: CompanionId[]
}

export const DEFAULT_PRESETS: PresetConfig[] = [
  {
    id: 'classic',
    name: 'Classic',
    tagline: '25m study · 5m break',
    emoji: '🐑',
    focusMin: 25,
    shortBreakMin: 5,
    longBreakMin: 15,
    sessionsUntilLongBreak: 4,
  },
  {
    id: 'deep',
    name: 'Deep Work',
    tagline: '50m study · 10m break',
    emoji: '🧠',
    focusMin: 50,
    shortBreakMin: 10,
    longBreakMin: 25,
    sessionsUntilLongBreak: 3,
  },
  {
    id: 'sprint',
    name: 'Sprint',
    tagline: '15m study · 3m break',
    emoji: '⚡',
    focusMin: 15,
    shortBreakMin: 3,
    longBreakMin: 10,
    sessionsUntilLongBreak: 4,
  },
  {
    id: 'exam',
    name: 'Exam Flow',
    tagline: '45m study · 15m break',
    emoji: '📚',
    focusMin: 45,
    shortBreakMin: 15,
    longBreakMin: 30,
    sessionsUntilLongBreak: 3,
  },
  {
    id: 'demo',
    name: 'Turbo Demo',
    tagline: '15s focus · 8s break',
    emoji: '🚀',
    focusMin: 1,
    shortBreakMin: 1,
    longBreakMin: 1,
    sessionsUntilLongBreak: 2,
    focusSecOverride: 15,
    shortBreakSecOverride: 8,
    longBreakSecOverride: 12,
  },
]

export const CLOCK_FACES: { id: ClockFaceId; name: string; description: string }[] = [
  { id: 'ring', name: 'Ring', description: 'A ring that fills as you go' },
  { id: 'flip', name: 'Flip clock', description: 'Cards that flip over every second' },
  { id: 'hands', name: 'Hands', description: 'Minute and second hands' },
  { id: 'disc', name: 'Disc', description: 'A solid disc that shrinks away' },
  { id: 'dots', name: 'Dots', description: 'One dot for every minute left' },
  { id: 'digits', name: 'Digits', description: 'Just the numbers' },
]

export const DEFAULT_SETTINGS: TimerSettings = {
  focusDurationSec: 25 * 60,
  shortBreakDurationSec: 5 * 60,
  longBreakDurationSec: 15 * 60,
  sessionsUntilLongBreak: 4,
  autoStartBreak: false,
  autoStartFocus: false,
  trackBreakOvertime: true,
  overtimeGraceSec: 5,
  tabGuardEnabled: false,
  tabGuardGraceSec: 5,
  soundEnabled: true,
  soundVolume: 0.75,
  ambientSound: 'off',
  notifications: 'ask',
  quietMode: true,
  clockFace: 'ring',
  snowfall: true,
  darkMode: false,
  activeCompanion: 'sheep',
  coats: {},
  mascotAccessory: 'none',
  mascotNeckwear: 'none',
}
