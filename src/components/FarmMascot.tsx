import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type {
  CompanionSpecies,
  MascotAccessory,
  MascotAlert,
  MascotNeckwear,
  SkinTone,
  TimerMode,
  TimerStatus,
  WoolColor,
} from '../types/pomodoro'
import { formatDuration } from '../utils/formatTime'
import { soundEngine } from '../utils/soundEngine'

export type MascotMood =
  | 'idle'
  | 'focus'
  | 'break'
  | 'paused'
  | 'wasted'
  | 'celebrate'

const WOOL_PALETTES: Record<
  WoolColor,
  { top: string; bottom: string; shadow: string; rim: string }
> = {
  snow: {
    top: '#FFFDF9',
    bottom: '#F4EDE0',
    shadow: '#E4D8C4',
    rim: '#FFFFFF',
  },
  cream: {
    top: '#FFF8E8',
    bottom: '#EFE1C4',
    shadow: '#DDD0B2',
    rim: '#FFFDF6',
  },
  lavender: {
    top: '#F7F0FF',
    bottom: '#E6D6FA',
    shadow: '#D2BBEB',
    rim: '#FCF9FF',
  },
  peach: {
    top: '#FFF1E8',
    bottom: '#FADAC7',
    shadow: '#E8BEA6',
    rim: '#FFF8F4',
  },
  charcoal: {
    top: '#4E4A52',
    bottom: '#39353D',
    shadow: '#2A272E',
    rim: '#65606B',
  },
  golden: {
    top: '#FFF0A8',
    bottom: '#F5CA4C',
    shadow: '#DEA824',
    rim: '#FFF8D1',
  },
}

const SKIN_PALETTES: Record<
  SkinTone,
  { top: string; bottom: string; sheen: string; earInner: string }
> = {
  charcoal: {
    top: '#353138',
    bottom: '#242126',
    sheen: '#4D4752',
    earInner: '#8E6F74',
  },
  midnight: {
    top: '#232127',
    bottom: '#151318',
    sheen: '#393640',
    earInner: '#705A62',
  },
  espresso: {
    top: '#4B3932',
    bottom: '#332520',
    sheen: '#664E45',
    earInner: '#A3786F',
  },
}

const POKE_LINES: Record<CompanionSpecies, Record<MascotMood, string[]>> = {
  sheep: {
    idle: [
      'Baa! Start a session so the flock can graze! 🐑🌿',
      'Hehe, my wool is freshly fluffed! Let’s study! ✨',
      'Boop! Ready to earn some pasture coins? 🪙',
      'Baa-rilliant day to lock in! ☀️',
    ],
    focus: [
      'Baa~ shhh! We’re grazing & earning coins! 🪙📚',
      'Eyes on your study notes, shepherd! ✨',
      'Wool power engaged — keep that streak alive! 💪',
    ],
    break: [
      'Ahhh~ warm milk & cloud naps ☕☁️',
      'Stretch your hooves, you earned this break! 🌿',
      'Baa~ cozy break vibes are immaculate 🎵',
    ],
    paused: [
      'Baa? The flock stopped grazing while paused! 👀',
      'Tap-tap-tap… my hooves are waiting! ⏱️',
    ],
    wasted: [
      'BAAA!! STOP STALLING & HIT START!! 😤🔥',
      'The meadow grass is waiting! Time’s slipping! 👀',
      'My wool is getting frizzy from stress!! 😂',
    ],
    celebrate: [
      'BAAA-VO!! COINS HARVESTED!! 🎉🪙',
      'LEGENDARY SHEPHERD!! Woolly is so proud!! 🏆',
    ],
  },
  sheepdog: {
    idle: [
      'Woof! Ready to herd some serious focus? 🐕⚡',
      '*wags tail happily* Let’s earn coins for the farm! 🪙',
      'Good human! Hit Start and I’ll guard your focus! 🛡️',
    ],
    focus: [
      'Arf! Guarding the flock while you study! 🤓🐕',
      'No distractions allowed on my pasture! 🔥',
    ],
    break: [
      '*happy panting* Fetch break!! 🎾☕',
      'Belly rubs accepted! Enjoy your breather 💛',
    ],
    paused: [
      'Woof? Did we stop herding? Come back soon! 👀',
      '*tilts head* Pause timer is ticking, boss!',
    ],
    wasted: [
      'WOOF WOOF!! BACK TO THE PASTURE NOW!! 🚨🐕',
      'Hey! The sheep are wandering off! Hit Start! 🔥',
    ],
    celebrate: [
      'ARF ARF!! BEST STUDY SESSION EVER!! 🎉🏆',
      'TREATS & COINS FOR EVERYBODY!! 🪙⭐',
    ],
  },
  lamb: {
    idle: [
      'Meeeh! *tiny hop* Can we study now?! 🤍✨',
      'Hehe that tickles my little bell! 🔔',
    ],
    focus: [
      'Shh! Tiny lamb doing big brain work! 📚✨',
      'Look! We’re making shiny coins! 🪙',
    ],
    break: ['*cozy little yawn* Snack break! ☕☁️'],
    paused: ['Meeeh? Come back soon, please! 🥺'],
    wasted: ['MEEEH!! Don’t waste our meadow time!! 👀🔥'],
    celebrate: ['YAYAYAY!! *boing boing boing* 🎉⭐'],
  },
  barnowl: {
    idle: [
      'Hoo-hoo! The barn loft is cozy and ready for study! 🦉',
      'Wisdom & pasture coins await — press Start! ✨',
    ],
    focus: [
      'Hoo! Deep scholarly focus engaged 📖✨',
      'Keeping wise watch over the flock below 🦉🪙',
    ],
    break: ['Hoo~ resting my wings with some warm tea ☕'],
    paused: ['Hoo? A brief intermission… do not linger too long 👀'],
    wasted: ['HOO!! Your break ended — return to your studies!! 🔥🦉'],
    celebrate: ['MAGNIFICENT! True barn-scholar mastery! 🎉👑'],
  },
}

interface BurstDot {
  id: number
  x: number
  y: number
  emoji: string
}

interface FarmMascotProps {
  species: CompanionSpecies
  woolColor: WoolColor
  skinTone: SkinTone
  accessory: MascotAccessory
  neckwear: MascotNeckwear
  mode: TimerMode
  status: TimerStatus
  celebrating: boolean
  overtimeSec?: number
  overtimeGraceSec?: number
  currentPauseSec?: number
  currentDistractionSec?: number
  alert?: MascotAlert | null
  forcedMood?: MascotMood
  hideSpeechBubble?: boolean
  /** Reserve no room for the bubble; show it only for alerts and pokes. */
  compactBubble?: boolean
  size?: number
  onReclaimTabTime?: (sec: number) => void
  onDismissAlert?: () => void
}

// Smooth, symmetrical 8-lobe sculpted plush cloud body path (center ~ 110, 125)
const SHEEP_CLOUD_PATH =
  'M 110 73 C 122 73 131 79 135 85 C 145 81 157 87 159 98 C 169 102 174 114 169 125 C 174 136 168 150 156 154 C 155 166 143 174 131 170 C 125 177 115 178 110 175 C 105 178 95 177 89 170 C 77 174 65 166 64 154 C 52 150 46 136 51 125 C 46 114 51 102 61 98 C 63 87 75 81 85 85 C 89 79 98 73 110 73 Z'

const LAMB_CLOUD_PATH =
  'M 110 77 C 121 77 130 83 134 89 C 144 86 154 92 155 103 C 165 108 168 120 163 130 C 167 141 160 153 149 156 C 146 167 135 173 125 169 C 119 175 113 175 110 173 C 107 175 101 175 95 169 C 85 173 74 167 71 156 C 60 153 53 141 57 130 C 52 120 55 108 65 103 C 66 92 76 86 86 89 C 90 83 99 77 110 77 Z'

export function FarmMascot({
  species,
  woolColor,
  skinTone,
  accessory,
  neckwear,
  mode,
  status,
  celebrating,
  overtimeSec = 0,
  overtimeGraceSec = 5,
  currentPauseSec = 0,
  currentDistractionSec = 0,
  alert = null,
  forcedMood,
  hideSpeechBubble = false,
  compactBubble = false,
  size = 220,
  onReclaimTabTime,
  onDismissAlert,
}: FarmMascotProps) {
  const uid = useId().replace(/:/g, '')
  const containerRef = useRef<HTMLDivElement>(null)
  const wool = WOOL_PALETTES[woolColor]
  const skin = SKIN_PALETTES[skinTone]

  const mood: MascotMood = useMemo(() => {
    if (forcedMood) return forcedMood
    if (celebrating) return 'celebrate'
    if (status === 'overtime' || status === 'distracted') return 'wasted'
    if (status === 'paused') return 'paused'
    if (status === 'running') {
      return mode === 'focus' ? 'focus' : 'break'
    }
    return 'idle'
  }, [celebrating, forcedMood, mode, status])

  const isIntenseOvertime =
    forcedMood === 'wasted' ||
    (status === 'overtime' && overtimeSec > overtimeGraceSec + 12) ||
    (status === 'distracted' && currentDistractionSec > 15)

  const activeAccessory = useMemo(() => {
    if (accessory === 'auto') {
      if (mood === 'focus') return 'glasses'
      if (mood === 'break') return 'headphones'
      if (mood === 'celebrate') return 'crown'
      return 'none'
    }
    return accessory
  }, [accessory, mood])

  // 60fps cursor eye tracking & subtle body tilt
  const rawEyeX = useMotionValue(0)
  const rawEyeY = useMotionValue(0)
  const rawTilt = useMotionValue(0)

  const eyeX = useSpring(rawEyeX, { stiffness: 260, damping: 24, mass: 0.4 })
  const eyeY = useSpring(rawEyeY, { stiffness: 260, damping: 24, mass: 0.4 })
  const bodyTilt = useSpring(rawTilt, { stiffness: 180, damping: 18 })

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const dx = e.clientX - cx
      const dy = e.clientY - cy
      const dist = Math.hypot(dx, dy) || 1
      const maxEye = 2.6
      const factor = Math.min(1, dist / 220)
      rawEyeX.set((dx / dist) * maxEye * factor)
      rawEyeY.set((dy / dist) * maxEye * factor)
      rawTilt.set(Math.max(-5, Math.min(5, dx / 85)))
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', handlePointerMove)
  }, [rawEyeX, rawEyeY, rawTilt])

  // Natural blinking
  const [isBlinking, setIsBlinking] = useState(false)
  useEffect(() => {
    let timeoutId: number
    let blinkEndId: number

    const scheduleBlink = () => {
      const delay = 2300 + Math.random() * 3200
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true)
        blinkEndId = window.setTimeout(() => {
          setIsBlinking(false)
          if (Math.random() < 0.2) {
            setTimeout(() => {
              setIsBlinking(true)
              setTimeout(() => setIsBlinking(false), 100)
            }, 120)
          }
          scheduleBlink()
        }, 110)
      }, delay)
    }

    scheduleBlink()
    return () => {
      clearTimeout(timeoutId)
      clearTimeout(blinkEndId)
    }
  }, [])

  // Interactive Poke / Pet animation
  const [pokeCount, setPokeCount] = useState(0)
  const [isPoked, setIsPoked] = useState(false)
  const [pokeSpeech, setPokeSpeech] = useState<string | null>(null)
  const [burstDots, setBurstDots] = useState<BurstDot[]>([])
  const pokeTimerRef = useRef<number | null>(null)

  const handlePoke = () => {
    if (species === 'sheepdog') {
      soundEngine.playBark()
    } else if (species === 'sheep' || species === 'lamb') {
      soundEngine.playBaa()
    } else {
      soundEngine.playPoke()
    }

    setPokeCount((c) => c + 1)
    setIsPoked(true)

    const lines = POKE_LINES[species][mood]
    const nextLine = lines[Math.floor(Math.random() * lines.length)]
    setPokeSpeech(nextLine)

    const emojis =
      mood === 'wasted'
        ? ['💢', '👀', '⏰', '🔥']
        : species === 'sheepdog'
          ? ['🐾', '💛', '✨', '🦴']
          : ['☁️', '💛', '✨', '🌿']

    const newDots: BurstDot[] = Array.from({ length: 4 }).map((_, i) => ({
      id: Date.now() + i + Math.random(),
      x: (Math.random() - 0.5) * 120,
      y: -38 - Math.random() * 60,
      emoji: emojis[i % emojis.length],
    }))
    setBurstDots((prev) => [...prev.slice(-8), ...newDots])

    if (pokeTimerRef.current) clearTimeout(pokeTimerRef.current)
    pokeTimerRef.current = window.setTimeout(() => {
      setIsPoked(false)
    }, 500)

    window.setTimeout(() => {
      setPokeSpeech((cur) => (cur === nextLine ? null : cur))
    }, 3400)
  }

  // The ring shows live numbers. Text here must stay still, or the bubble pops every second.
  const bubbleText = useMemo(() => {
    if (alert) return alert.message
    if (pokeSpeech) return pokeSpeech

    if (status === 'overtime') {
      const wastedOt = Math.max(0, overtimeSec - overtimeGraceSec)
      if (wastedOt === 0) {
        return 'Break ended! Jump back in 🐑'
      }
      if (wastedOt > 30) {
        return 'BAAA?! The flock needs you!! 🔥👀'
      }
      return "Break's over! Time is slipping into Wasted… 👀"
    }
    if (status === 'distracted') {
      return 'Distraction logged. The sheep stopped grazing!'
    }
    if (status === 'paused') {
      if (currentPauseSec > 20) {
        return 'Still paused… grazing is on hold! ⏱️'
      }
      return 'Quick pause! Tap Resume so the flock keeps grazing.'
    }
    if (celebrating) {
      return 'WOOHOO! Harvest complete! Coins & XP earned! 🎉🪙'
    }
    if (status === 'running') {
      if (mode === 'focus') {
        return species === 'sheepdog'
          ? 'Herding your focus! Flock is grazing coins! 🐕🪙'
          : 'Grazing & earning coins while you focus! 🌿🪙'
      }
      return mode === 'longBreak'
        ? 'Big meadow break! Stretch & recharge 🌿☕'
        : 'Cozy break time — sip water & relax! ☕'
    }
    return mode === 'focus'
      ? 'Tap me to say hi — or hit Start to graze coins! 🐑'
      : 'Ready for a cozy pasture break? ☕'
  }, [
    alert,
    celebrating,
    currentPauseSec,
    mode,
    overtimeGraceSec,
    overtimeSec,
    pokeSpeech,
    species,
    status,
  ])

  // Once a session is under way, let the bubble rest so nothing competes with the work
  const hasMessage = Boolean(alert || pokeSpeech || celebrating)
  const canRest = status === 'running' && !hasMessage
  const [isResting, setIsResting] = useState(false)
  useEffect(() => {
    if (!canRest) return
    const timeoutId = window.setTimeout(() => setIsResting(true), 6000)
    return () => {
      clearTimeout(timeoutId)
      setIsResting(false)
    }
  }, [canRest, mode])
  const showBubble = compactBubble ? hasMessage : !isResting

  const bubbleBorderColor =
    mood === 'wasted'
      ? '#D95D4B'
      : mood === 'celebrate'
        ? '#E5A93B'
        : mood === 'paused'
          ? '#D98A2B'
          : mood === 'break'
            ? '#3B82A6'
            : mood === 'focus'
              ? '#2F8F63'
              : 'var(--border-card-deep)'

  // Smooth spring-like body animations
  const bodyAnim = useMemo(() => {
    if (isPoked) {
      return {
        scaleX: [1, 1.18, 0.9, 1.05, 1],
        scaleY: [1, 0.82, 1.12, 0.96, 1],
        y: [0, 7, -12, 2, 0],
        transition: { duration: 0.46, ease: 'easeOut' as const },
      }
    }
    switch (mood) {
      case 'celebrate':
        return {
          y: [0, -18, 0, -12, 0],
          scaleX: [1, 0.94, 1.09, 0.96, 1],
          scaleY: [1, 1.09, 0.92, 1.07, 1],
          rotate: [0, -4, 4, -2.5, 0],
          transition: { duration: 0.92, repeat: Infinity, ease: 'easeInOut' as const },
        }
      case 'wasted':
        return {
          x: isIntenseOvertime ? [-2.5, 2.5, -2.5, 2.5, 0] : [-1.2, 1.2, -1.2, 1.2, 0],
          y: [0, -4, 0],
          transition: {
            duration: isIntenseOvertime ? 0.36 : 0.72,
            repeat: Infinity,
            ease: 'easeInOut' as const,
          },
        }
      case 'focus':
        return {
          y: [0, -3, 0],
          scaleX: [1, 1.018, 1],
          scaleY: [1, 0.985, 1],
          transition: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' as const },
        }
      case 'break':
        return {
          y: [0, -3.5, 0],
          rotate: [-1.8, 1.8, -1.8],
          scaleX: [1, 1.02, 1],
          scaleY: [1, 0.98, 1],
          transition: { duration: 3.6, repeat: Infinity, ease: 'easeInOut' as const },
        }
      case 'paused':
        return {
          y: [0, -1.5, 0],
          rotate: [0, -2.5, -2.5, 0],
          transition: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' as const },
        }
      default:
        return {
          y: [0, species === 'lamb' ? -7.5 : -5.5, 0],
          scaleX: [1, 0.985, 1.025, 1],
          scaleY: [1, 1.025, 0.975, 1],
          transition: {
            duration: species === 'lamb' ? 1.8 : 2.4,
            repeat: Infinity,
            ease: 'easeInOut' as const,
          },
        }
    }
  }, [isIntenseOvertime, isPoked, mood, species])

  const isSheepLike = species === 'sheep' || species === 'lamb'
  const leftEyeX = species === 'barnowl' ? 92 : 95
  const rightEyeX = species === 'barnowl' ? 128 : 125
  const eyeCenterY = isSheepLike ? 113 : 106

  const woolGradId = `wool-${uid}`
  const skinGradId = `skin-${uid}`
  const owlBodyGradId = `owl-body-${uid}`
  const shadowFilterId = `soft-shadow-${uid}`

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col items-center justify-center select-none"
    >
      {/* Speech Bubble */}
      {!hideSpeechBubble && (
        <div
          role="status"
          className={`flex items-end justify-center px-2 w-full max-w-[320px] ${
            compactBubble ? '' : 'mb-2 min-h-[60px]'
          }`}
        >
          <AnimatePresence mode="wait">
            {showBubble && (
              <motion.div
                key={bubbleText}
                initial={{ opacity: 0, y: 10, scale: 0.88 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: bubbleBorderColor,
                  boxShadow: '0 6px 18px -6px rgba(34, 32, 29, 0.12)',
                }}
                data-snow="bubble"
                className="relative rounded-2xl border px-4 py-2.5 text-center text-[13px] font-semibold leading-snug"
              >
                <span style={{ color: 'var(--text-primary)' }}>{bubbleText}</span>

                {alert?.reclaimableSec && onReclaimTabTime && (
                  <div className="mt-2 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onReclaimTabTime(alert.reclaimableSec!)
                      }}
                      className="rounded-full bg-[#2F8F63] px-3 py-1 text-xs font-semibold text-white whitespace-nowrap hover:brightness-105 cursor-pointer"
                    >
                      I was studying (+{formatDuration(alert.reclaimableSec)})
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismissAlert?.()}
                      className="rounded-full px-2 py-1 text-xs font-semibold opacity-65 hover:opacity-100 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {alert.mood === 'tab_caught' ? 'Fair' : 'No'}
                    </button>
                  </div>
                )}

                <div
                  className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 border-r border-b"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: bubbleBorderColor,
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Floating Poke Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-visible z-20">
        <AnimatePresence>
          {burstDots.map((dot) => (
            <motion.span
              key={dot.id}
              initial={{ opacity: 1, x: '50%', y: 120, scale: 0.4 }}
              animate={{
                opacity: 0,
                x: `calc(50% + ${dot.x}px)`,
                y: 120 + dot.y,
                scale: 1.3,
                rotate: dot.x > 0 ? 22 : -22,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              onAnimationComplete={() => {
                setBurstDots((prev) => prev.filter((d) => d.id !== dot.id))
              }}
              className="absolute left-0 top-0 text-lg"
            >
              {dot.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      {/* Clickable Rigged Minimalist Mascot SVG Stage */}
      <motion.button
        type="button"
        onClick={handlePoke}
        data-snow-target
        aria-label={`Pet ${species} mascot`}
        whileHover={{ scale: 1.035 }}
        whileTap={{ scale: 0.965 }}
        className="relative cursor-pointer focus:outline-none group"
        title="Tap to pet!"
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 220 220"
          className="overflow-visible"
        >
          <defs>
            <linearGradient id={woolGradId} x1="25%" y1="5%" x2="75%" y2="95%">
              <stop offset="0%" stopColor={wool.top} />
              <stop offset="100%" stopColor={wool.bottom} />
            </linearGradient>
            <linearGradient id={skinGradId} x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor={skin.top} />
              <stop offset="100%" stopColor={skin.bottom} />
            </linearGradient>
            <linearGradient id={owlBodyGradId} x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#D7A97C" />
              <stop offset="100%" stopColor="#B68252" />
            </linearGradient>
            <filter id={shadowFilterId} x="-20%" y="-20%" width="140%" height="145%">
              <feDropShadow
                dx="0"
                dy="5"
                stdDeviation="5"
                floodColor="#5C4E3C"
                floodOpacity="0.14"
              />
            </filter>
          </defs>

          {/* Clean Warm Coral Concentric Alert Ring (Overtime / Wasted) */}
          <AnimatePresence>
            {isIntenseOvertime && (
              <motion.g
                key="warm-alert-ring"
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{
                  opacity: [0.35, 0.7, 0.35],
                  scale: [0.95, 1.06, 0.95],
                  transition: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' },
                }}
                exit={{
                  opacity: 0,
                  scale: 0.75,
                  transition: { duration: 0.2, repeat: 0 },
                }}
                style={{ transformOrigin: '110px 124px' }}
              >
                <circle
                  cx="110"
                  cy="124"
                  r="82"
                  fill="#FF6B5B"
                  opacity="0.12"
                />
                <circle
                  cx="110"
                  cy="124"
                  r="74"
                  fill="none"
                  stroke="#FF6B5B"
                  strokeWidth="3"
                  strokeDasharray="10 8"
                  opacity="0.55"
                />
              </motion.g>
            )}
          </AnimatePresence>

          {/* Minimal Geometric Celebration Stars & Dots */}
          <AnimatePresence>
            {mood === 'celebrate' && (
              <motion.g
                key="minimal-celebrate-stars"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{
                  opacity: 1,
                  scale: [0.96, 1.05, 0.96],
                  transition: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' },
                }}
                exit={{
                  opacity: 0,
                  scale: 0.5,
                  transition: { duration: 0.2, repeat: 0 },
                }}
                style={{ transformOrigin: '110px 115px' }}
              >
                {/* Crisp 4-point golden stars */}
                {[
                  { x: 34, y: 74, s: 1.1, c: '#FFC800' },
                  { x: 186, y: 72, s: 1.0, c: '#FFC800' },
                  { x: 46, y: 42, s: 0.7, c: '#58CC02' },
                  { x: 172, y: 44, s: 0.75, c: '#1CB0F6' },
                ].map((st, i) => (
                  <g
                    key={i}
                    transform={`translate(${st.x}, ${st.y}) scale(${st.s})`}
                    fill={st.c}
                  >
                    <path d="M 0 -10 Q 2 -2 10 0 Q 2 2 0 10 Q -2 2 -10 0 Q -2 -2 0 -10 Z" />
                  </g>
                ))}
                <circle cx="24" cy="112" r="4" fill="#F4978E" opacity="0.8" />
                <circle cx="195" cy="110" r="3.5" fill="#FFC800" opacity="0.85" />
                <circle cx="110" cy="24" r="3.5" fill="#58CC02" opacity="0.8" />
              </motion.g>
            )}
          </AnimatePresence>

          {/* Warm Soft Ground Shadow */}
          <motion.ellipse
            cx="110"
            cy="196"
            rx="48"
            ry="9.5"
            fill="#473E35"
            opacity="0.12"
            animate={
              mood === 'celebrate'
                ? { rx: [48, 32, 48, 36, 48], opacity: [0.13, 0.06, 0.13, 0.08, 0.13] }
                : isPoked
                  ? { rx: [48, 58, 40, 48] }
                  : { rx: [48, 43, 48] }
            }
            transition={{
              duration: mood === 'celebrate' ? 0.92 : 2.4,
              repeat: isPoked ? 0 : Infinity,
              ease: 'easeInOut',
            }}
          />

          {/* Main Articulated Character Container */}
          <motion.g
            style={{
              rotate: bodyTilt,
              transformOrigin: '110px 175px',
            }}
          >
            <motion.g
              key={`poke-${pokeCount}-${mood}-${species}`}
              animate={bodyAnim}
              style={{
                transformOrigin: '110px 178px',
                scale: species === 'lamb' ? 0.92 : 1,
              }}
            >
              {/* ==================== SPECIES: SHEEP & LAMB (Sculpted Modern Minimalist) ==================== */}
              {isSheepLike && (
                <g>
                  {/* Subtle Fluffy Tail Puff peeking on right */}
                  <motion.path
                    d="M 157 140 C 170 137 177 148 168 156 C 162 160 154 156 153 149 Z"
                    fill={wool.bottom}
                    style={{ transformOrigin: '156px 148px' }}
                    animate={
                      mood === 'celebrate' || isPoked
                        ? { rotate: [-14, 18, -14] }
                        : { rotate: [-4, 6, -4] }
                    }
                    transition={{
                      duration: mood === 'celebrate' ? 0.35 : 1.9,
                      repeat: Infinity,
                    }}
                  />

                  {/* Clean Pill Legs */}
                  <motion.rect
                    x="85"
                    y="165"
                    width="14"
                    height="27"
                    rx="7"
                    fill={`url(#${skinGradId})`}
                    style={{ transformOrigin: '92px 168px' }}
                    animate={
                      mood === 'celebrate'
                        ? { rotate: [-18, 14, -18], y: [-4, 0, -4] }
                        : mood === 'wasted'
                          ? { y: [0, -3.5, 0] }
                          : { y: 0 }
                    }
                    transition={{ duration: 0.4, repeat: Infinity }}
                  />
                  <motion.rect
                    x="121"
                    y="165"
                    width="14"
                    height="27"
                    rx="7"
                    fill={`url(#${skinGradId})`}
                    style={{ transformOrigin: '128px 168px' }}
                    animate={
                      mood === 'paused'
                        ? { rotate: [0, -14, 0, -14, 0], y: [0, -3, 0, -3, 0] }
                        : mood === 'celebrate'
                          ? { rotate: [18, -14, 18], y: [0, -4, 0] }
                          : mood === 'wasted'
                            ? { y: [-3.5, 0, -3.5] }
                            : { y: 0 }
                    }
                    transition={{
                      duration: mood === 'paused' ? 1.1 : 0.4,
                      repeat: Infinity,
                    }}
                  />

                  {/* Single Sculpted Plush Cloud Silhouette */}
                  <g filter={`url(#${shadowFilterId})`}>
                    <path
                      d={species === 'lamb' ? LAMB_CLOUD_PATH : SHEEP_CLOUD_PATH}
                      fill={`url(#${woolGradId})`}
                    />
                    {/* Soft warm inner rim glow on top lobes */}
                    <path
                      d="M 76 92 Q 110 74 144 92"
                      fill="none"
                      stroke={wool.rim}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      opacity="0.7"
                    />
                    {/* Gentle warm bottom cel-shadow crescent */}
                    <path
                      d="M 67 153 C 81 171 139 171 153 153 C 141 163 79 163 67 153 Z"
                      fill={wool.shadow}
                      opacity="0.75"
                    />
                  </g>

                  {/* Soft shadow cast by head onto chest wool */}
                  <ellipse
                    cx="110"
                    cy="132"
                    rx="28"
                    ry="16"
                    fill={wool.shadow}
                    opacity="0.55"
                  />

                  {/* Neckwear (streamlined, flat-modern) */}
                  {neckwear === 'cowbell' && (
                    <g>
                      <path
                        d="M 86 142 Q 110 153 134 142"
                        fill="none"
                        stroke="#E76F51"
                        strokeWidth="5.5"
                        strokeLinecap="round"
                      />
                      <motion.g
                        style={{ transformOrigin: '110px 148px' }}
                        animate={{ rotate: [-8, 8, -8] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        <path
                          d="M 104 149 L 116 149 L 119 162 Q 110 164 101 162 Z"
                          fill="#F6C445"
                        />
                        <circle cx="110" cy="164" r="2.6" fill="#C98A1A" />
                      </motion.g>
                    </g>
                  )}

                  {neckwear === 'bandana' && (
                    <path
                      d="M 85 141 Q 110 150 135 141 L 110 165 Z"
                      fill="#E76F51"
                    />
                  )}

                  {neckwear === 'scarf' && (
                    <g>
                      <path
                        d="M 83 141 Q 110 154 137 141"
                        fill="none"
                        stroke="#38B6FF"
                        strokeWidth="9"
                        strokeLinecap="round"
                      />
                      <rect
                        x="120"
                        y="144"
                        width="11"
                        height="21"
                        rx="5"
                        fill="#229CE6"
                        transform="rotate(-8 125 154)"
                      />
                    </g>
                  )}

                  {neckwear === 'bowtie' && (
                    <g transform="translate(110, 148)">
                      <path d="M -14 -7 L 0 -1 L 0 1 L -14 7 Q -16 0 -14 -7 Z" fill="#B57EDC" />
                      <path d="M 14 -7 L 0 -1 L 0 1 L 14 7 Q 16 0 14 -7 Z" fill="#B57EDC" />
                      <circle cx="0" cy="0" r="4" fill="#9A5EC4" />
                    </g>
                  )}

                  {/* Sleek Leaf-Drop Articulated Ears */}
                  {/* Left Ear */}
                  <motion.g
                    style={{ transformOrigin: '80px 104px' }}
                    animate={
                      mood === 'celebrate' || isPoked
                        ? { rotate: [-12, 20, -12] }
                        : mood === 'break' || mood === 'paused'
                          ? { rotate: [-16, -20, -16] }
                          : mood === 'wasted'
                            ? { rotate: [10, 24, 10] }
                            : { rotate: [-4, 5, -4] }
                    }
                    transition={{
                      duration: mood === 'wasted' ? 0.35 : 2.3,
                      repeat: Infinity,
                    }}
                  >
                    <path
                      d="M 80 100 C 66 95 52 103 55 113 C 58 121 71 118 81 110 Z"
                      fill={`url(#${skinGradId})`}
                    />
                    <path
                      d="M 75 104 C 66 102 60 106 61 111 C 63 114 70 113 76 108 Z"
                      fill={skin.earInner}
                      opacity="0.7"
                    />
                  </motion.g>

                  {/* Right Ear */}
                  <motion.g
                    style={{ transformOrigin: '140px 104px' }}
                    animate={
                      mood === 'celebrate' || isPoked
                        ? { rotate: [12, -20, 12] }
                        : mood === 'break' || mood === 'paused'
                          ? { rotate: [16, 20, 16] }
                          : mood === 'wasted'
                            ? { rotate: [-10, -24, -10] }
                            : { rotate: [4, -5, 4] }
                    }
                    transition={{
                      duration: mood === 'wasted' ? 0.35 : 2.3,
                      repeat: Infinity,
                    }}
                  >
                    <path
                      d="M 140 100 C 154 95 168 103 165 113 C 162 121 149 118 139 110 Z"
                      fill={`url(#${skinGradId})`}
                    />
                    <path
                      d="M 145 104 C 154 102 160 106 159 111 C 157 114 150 113 144 108 Z"
                      fill={skin.earInner}
                      opacity="0.7"
                    />
                  </motion.g>

                  {/* Smooth Rounded-Squircle Charcoal Head */}
                  <path
                    d="M 110 85 C 133 85 144 96 144 114 C 144 132 132 143 110 143 C 88 143 76 132 76 114 C 76 96 87 85 110 85 Z"
                    fill={`url(#${skinGradId})`}
                  />
                  {/* Soft Matte Forehead Sheen */}
                  <ellipse
                    cx="98"
                    cy="98"
                    rx="10"
                    ry="4.5"
                    fill={skin.sheen}
                    opacity="0.35"
                    transform="rotate(-14 98 98)"
                  />

                  {/* Sculpted Swoopy Forehead Wool Tuft (Single Clean Bezier Cloud) */}
                  <motion.path
                    d="M 86 92 C 84 82 95 77 104 80 C 109 73 121 74 125 81 C 133 80 138 87 133 93 C 127 96 121 92 115 93 C 108 97 100 94 94 94 C 89 96 86 94 86 92 Z"
                    fill={`url(#${woolGradId})`}
                    style={{ transformOrigin: '110px 88px' }}
                    animate={
                      isPoked
                        ? { rotate: [-12, 10, -5, 0], scaleY: [1, 1.14, 0.94, 1] }
                        : mood === 'celebrate'
                          ? { rotate: [-6, 6, -6], y: [0, -2, 0] }
                          : { rotate: [-2, 2, -2] }
                    }
                    transition={{
                      duration: isPoked ? 0.45 : 2.6,
                      repeat: isPoked ? 0 : Infinity,
                    }}
                  />

                  {/* Soft Coral-Peach Cheek Blush Pills */}
                  <motion.ellipse
                    cx="86"
                    cy="123"
                    rx="6"
                    ry="3.5"
                    fill="#F4978E"
                    animate={{ opacity: isPoked || mood === 'celebrate' ? 0.85 : 0.48 }}
                  />
                  <motion.ellipse
                    cx="134"
                    cy="123"
                    rx="6"
                    ry="3.5"
                    fill="#F4978E"
                    animate={{ opacity: isPoked || mood === 'celebrate' ? 0.85 : 0.48 }}
                  />
                </g>
              )}

              {/* ==================== SPECIES: BISCUIT THE SHEEPDOG (Modern Minimalist Border Collie) ==================== */}
              {species === 'sheepdog' && (
                <g filter={`url(#${shadowFilterId})`}>
                  {/* Sleek Curved Wagging Tail with Ivory Tip */}
                  <motion.g
                    style={{ transformOrigin: '148px 156px' }}
                    animate={
                      mood === 'celebrate' || isPoked
                        ? { rotate: [-20, 24, -20] }
                        : { rotate: [-10, 14, -10] }
                    }
                    transition={{
                      duration: mood === 'celebrate' ? 0.28 : 0.85,
                      repeat: Infinity,
                    }}
                  >
                    <path
                      d="M 146 156 C 168 152 178 134 170 124 C 164 118 153 128 148 143 Z"
                      fill={`url(#${skinGradId})`}
                    />
                    <path
                      d="M 164 134 C 170 128 173 125 170 124 C 165 121 159 127 160 133 Z"
                      fill="#FFFDF8"
                    />
                  </motion.g>

                  {/* Neat Ivory Pill Paws */}
                  <motion.g
                    animate={
                      mood === 'celebrate'
                        ? { y: [-5, 0, -5] }
                        : mood === 'wasted'
                          ? { y: [0, -4, 0] }
                          : { y: 0 }
                    }
                    transition={{ duration: 0.38, repeat: Infinity }}
                  >
                    <rect x="82" y="172" width="16" height="19" rx="8" fill="#FFFDF8" />
                    <rect x="122" y="172" width="16" height="19" rx="8" fill="#FFFDF8" />
                  </motion.g>

                  {/* Smooth Rounded Teardrop Body */}
                  <path
                    d="M 110 100 C 142 100 156 125 154 155 C 152 176 138 182 110 182 C 82 182 68 176 66 155 C 64 125 78 100 110 100 Z"
                    fill={`url(#${skinGradId})`}
                  />

                  {/* Crisp Warm-Ivory Chest Bib */}
                  <path
                    d="M 88 134 C 88 158 98 174 110 174 C 122 174 132 158 132 134 C 122 141 98 141 88 134 Z"
                    fill="#FFFDF8"
                  />

                  {/* Streamlined Neckwear */}
                  {neckwear !== 'none' && (
                    <path
                      d="M 84 136 Q 110 147 136 136 L 110 160 Z"
                      fill={
                        neckwear === 'scarf'
                          ? '#38B6FF'
                          : neckwear === 'bowtie'
                            ? '#B57EDC'
                            : neckwear === 'cowbell'
                              ? '#F6C445'
                              : '#E76F51'
                      }
                    />
                  )}

                  {/* Soft Folded Collie Ears */}
                  <motion.path
                    d="M 76 86 C 58 78 52 98 61 112 C 69 113 76 102 79 92 Z"
                    fill={skin.bottom}
                    style={{ transformOrigin: '77px 90px' }}
                    animate={
                      mood === 'celebrate' || isPoked
                        ? { rotate: [-12, 18, -12] }
                        : { rotate: [-3, 5, -3] }
                    }
                    transition={{ duration: 1.7, repeat: Infinity }}
                  />
                  <motion.path
                    d="M 144 86 C 162 78 168 98 159 112 C 151 113 144 102 141 92 Z"
                    fill={skin.bottom}
                    style={{ transformOrigin: '143px 90px' }}
                    animate={
                      mood === 'celebrate' || isPoked
                        ? { rotate: [12, -18, 12] }
                        : { rotate: [3, -5, 3] }
                    }
                    transition={{ duration: 1.7, repeat: Infinity }}
                  />

                  {/* Smooth Minimalist Collie Head */}
                  <path
                    d="M 110 73 C 136 73 149 87 149 107 C 149 128 134 140 110 140 C 86 140 71 128 71 107 C 71 87 84 73 110 73 Z"
                    fill={`url(#${skinGradId})`}
                  />

                  {/* Symmetrical Warm-Ivory Forehead Blaze & Muzzle */}
                  <path
                    d="M 110 74 C 106 87 104 99 98 109 C 86 112 83 129 97 136 C 104 139 116 139 123 136 C 137 129 134 112 122 109 C 116 99 114 87 110 74 Z"
                    fill="#FFFDF8"
                  />

                  {/* Sleek Minimalist Oval Nose */}
                  <ellipse cx="110" cy="117" rx="7.5" ry="5" fill="#242126" />
                  <ellipse cx="108" cy="115.5" rx="2.2" ry="1.1" fill="#FFFFFF" opacity="0.55" />

                  {/* Warm Coral-Peach Cheeks */}
                  <ellipse cx="86" cy="120" rx="6" ry="3.3" fill="#F4978E" opacity="0.55" />
                  <ellipse cx="134" cy="120" rx="6" ry="3.3" fill="#F4978E" opacity="0.55" />

                  {/* Cute Minimal Pink Tongue Pill */}
                  {(mood === 'idle' || mood === 'break' || mood === 'celebrate' || isPoked) && (
                    <motion.path
                      d="M 105 127 L 115 127 L 114.5 135 C 114.5 138.5 105.5 138.5 105.5 135 Z"
                      fill="#F4978E"
                      animate={{ scaleY: [0.9, 1.12, 0.9] }}
                      transition={{ duration: 0.8, repeat: Infinity }}
                      style={{ transformOrigin: '110px 127px' }}
                    />
                  )}
                </g>
              )}

              {/* ==================== SPECIES: CLOVER THE BARN OWL (Scandinavian Minimalist) ==================== */}
              {species === 'barnowl' && (
                <g filter={`url(#${shadowFilterId})`}>
                  {/* Warm Amber Pill Talons */}
                  <rect x="88" y="176" width="14" height="13" rx="6.5" fill="#F59E0B" />
                  <rect x="118" y="176" width="14" height="13" rx="6.5" fill="#F59E0B" />

                  {/* Sleek Teardrop Side Wings */}
                  <motion.path
                    d="M 67 112 C 48 122 46 152 62 162 C 70 158 73 138 71 118 Z"
                    fill="#B07D4F"
                    style={{ transformOrigin: '68px 118px' }}
                    animate={
                      mood === 'celebrate'
                        ? { rotate: [35, 68, 35] }
                        : mood === 'wasted'
                          ? { rotate: [30, 68, 30] }
                          : { rotate: [0, 9, 0] }
                    }
                    transition={{ duration: mood === 'wasted' ? 0.35 : 2.2, repeat: Infinity }}
                  />
                  <motion.path
                    d="M 153 112 C 172 122 174 152 158 162 C 150 158 147 138 149 118 Z"
                    fill="#B07D4F"
                    style={{ transformOrigin: '152px 118px' }}
                    animate={
                      mood === 'celebrate'
                        ? { rotate: [-35, -68, -35] }
                        : mood === 'wasted'
                          ? { rotate: [-30, -68, -30] }
                          : { rotate: [0, -9, 0] }
                    }
                    transition={{ duration: mood === 'wasted' ? 0.35 : 2.2, repeat: Infinity }}
                  />

                  {/* Smooth Minimalist Acorn/Egg Owl Body */}
                  <path
                    d="M 110 74 C 144 74 158 102 156 138 C 154 168 136 180 110 180 C 84 180 66 168 64 138 C 62 102 76 74 110 74 Z"
                    fill={`url(#${owlBodyGradId})`}
                  />

                  {/* Warm Oat Belly Oval */}
                  <ellipse cx="110" cy="146" rx="31" ry="29" fill="#FFF9EE" />
                  {/* 3 Clean Minimal Feather Chevrons */}
                  <g
                    fill="none"
                    stroke="#D6B48C"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.7"
                  >
                    <path d="M 97 146 Q 100 150 103 146" />
                    <path d="M 117 146 Q 120 150 123 146" />
                    <path d="M 107 156 Q 110 160 113 156" />
                  </g>

                  {/* Sculpted Heart-Shaped Facial Disc */}
                  <path
                    d="M 110 88 C 96 76 73 85 77 109 C 80 125 100 132 110 135 C 120 132 140 125 143 109 C 147 85 124 76 110 88 Z"
                    fill="#FFFDF8"
                  />

                  {/* Soft Peach Cheeks */}
                  <ellipse cx="86" cy="117" rx="5.5" ry="3.2" fill="#F4978E" opacity="0.5" />
                  <ellipse cx="134" cy="117" rx="5.5" ry="3.2" fill="#F4978E" opacity="0.5" />

                  {/* Sleek Rounded-Triangle Warm-Gold Beak */}
                  <path
                    d="M 106 112 L 114 112 Q 112 120 110 121 Q 108 120 106 112 Z"
                    fill="#F59E0B"
                  />
                </g>
              )}

              {/* ==================== SHARED MINIMALIST EXPRESSIVE EYES & MOUTH ==================== */}
              <g>
                {isPoked ? (
                  <g
                    stroke={isSheepLike ? '#FFFDF8' : '#242126'}
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  >
                    <path d={`M ${leftEyeX - 5} ${eyeCenterY - 4} L ${leftEyeX + 3} ${eyeCenterY} L ${leftEyeX - 5} ${eyeCenterY + 4}`} />
                    <path d={`M ${rightEyeX + 5} ${eyeCenterY - 4} L ${rightEyeX - 3} ${eyeCenterY} L ${rightEyeX + 5} ${eyeCenterY + 4}`} />
                  </g>
                ) : mood === 'celebrate' ? (
                  <g
                    stroke={isSheepLike ? '#FFFDF8' : '#242126'}
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    fill="none"
                  >
                    <path d={`M ${leftEyeX - 7} ${eyeCenterY + 3} Q ${leftEyeX} ${eyeCenterY - 7} ${leftEyeX + 7} ${eyeCenterY + 3}`} />
                    <path d={`M ${rightEyeX - 7} ${eyeCenterY + 3} Q ${rightEyeX} ${eyeCenterY - 7} ${rightEyeX + 7} ${eyeCenterY + 3}`} />
                  </g>
                ) : mood === 'break' ? (
                  <g
                    stroke={isSheepLike ? '#FFFDF8' : '#242126'}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    fill="none"
                  >
                    <path d={`M ${leftEyeX - 6.5} ${eyeCenterY} Q ${leftEyeX} ${eyeCenterY + 6} ${leftEyeX + 6.5} ${eyeCenterY}`} />
                    <path d={`M ${rightEyeX - 6.5} ${eyeCenterY} Q ${rightEyeX} ${eyeCenterY + 6} ${rightEyeX + 6.5} ${eyeCenterY}`} />
                  </g>
                ) : (
                  /* Minimalist Wide-Set Capsule Eyes with Smooth Cursor Tracking */
                  <motion.g
                    animate={{ scaleY: isBlinking ? 0.08 : 1 }}
                    transition={{ duration: 0.09 }}
                    style={{ transformOrigin: `110px ${eyeCenterY}px` }}
                  >
                    {isSheepLike ? (
                      <>
                        {/* Warm-Ivory Capsule Eyes + Dark Charcoal Pupil + Single Pinpoint Catchlight */}
                        <ellipse
                          cx={leftEyeX}
                          cy={eyeCenterY}
                          rx={mood === 'wasted' ? 7.2 : species === 'lamb' ? 6.8 : 6.2}
                          ry={mood === 'wasted' ? 9 : species === 'lamb' ? 8.4 : 7.8}
                          fill="#FFFDF8"
                        />
                        <ellipse
                          cx={rightEyeX}
                          cy={eyeCenterY}
                          rx={mood === 'wasted' ? 7.2 : species === 'lamb' ? 6.8 : 6.2}
                          ry={mood === 'wasted' ? 9 : species === 'lamb' ? 8.4 : 7.8}
                          fill="#FFFDF8"
                        />
                        <motion.g style={{ x: eyeX, y: eyeY }}>
                          <circle
                            cx={leftEyeX}
                            cy={eyeCenterY}
                            r={mood === 'wasted' ? 4.4 : 4}
                            fill="#1D1B1F"
                          />
                          <circle cx={leftEyeX - 1.5} cy={eyeCenterY - 2} r="1.5" fill="#FFFFFF" />

                          <circle
                            cx={rightEyeX}
                            cy={eyeCenterY}
                            r={mood === 'wasted' ? 4.4 : 4}
                            fill="#1D1B1F"
                          />
                          <circle cx={rightEyeX - 1.5} cy={eyeCenterY - 2} r="1.5" fill="#FFFFFF" />
                        </motion.g>
                      </>
                    ) : (
                      /* Dark Glossy Minimalist Capsule Eyes for Sheepdog & Barn Owl */
                      <>
                        <ellipse
                          cx={leftEyeX}
                          cy={eyeCenterY}
                          rx={mood === 'wasted' ? 6 : 5.2}
                          ry={mood === 'wasted' ? 8 : 6.8}
                          fill="#242126"
                        />
                        <ellipse
                          cx={rightEyeX}
                          cy={eyeCenterY}
                          rx={mood === 'wasted' ? 6 : 5.2}
                          ry={mood === 'wasted' ? 8 : 6.8}
                          fill="#242126"
                        />
                        <motion.g style={{ x: eyeX, y: eyeY }}>
                          <circle cx={leftEyeX - 1.5} cy={eyeCenterY - 2.3} r="1.8" fill="#FFFFFF" />
                          <circle cx={rightEyeX - 1.5} cy={eyeCenterY - 2.3} r="1.8" fill="#FFFFFF" />
                        </motion.g>
                      </>
                    )}
                  </motion.g>
                )}

                {/* SUBTLE MINIMALIST EYEBROWS */}
                {!isPoked && mood === 'focus' && (
                  <g
                    stroke={isSheepLike ? '#E2DBD0' : '#353138'}
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  >
                    <line x1={leftEyeX - 7} y1={eyeCenterY - 13} x2={leftEyeX + 5} y2={eyeCenterY - 10} />
                    <line x1={rightEyeX + 7} y1={eyeCenterY - 13} x2={rightEyeX - 5} y2={eyeCenterY - 10} />
                  </g>
                )}
                {!isPoked && mood === 'paused' && (
                  <g
                    stroke={isSheepLike ? '#E2DBD0' : '#353138'}
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    fill="none"
                  >
                    <path d={`M ${leftEyeX - 6} ${eyeCenterY - 12} Q ${leftEyeX} ${eyeCenterY - 14} ${leftEyeX + 6} ${eyeCenterY - 12}`} />
                    <path d={`M ${rightEyeX - 6} ${eyeCenterY - 14} Q ${rightEyeX} ${eyeCenterY - 19} ${rightEyeX + 6} ${eyeCenterY - 15}`} />
                  </g>
                )}
                {!isPoked && mood === 'wasted' && (
                  <g
                    stroke={isSheepLike ? '#F6C445' : '#242126'}
                    strokeWidth="3"
                    strokeLinecap="round"
                  >
                    <line x1={leftEyeX - 7} y1={eyeCenterY - 14} x2={leftEyeX + 6} y2={eyeCenterY - 10} />
                    <line x1={rightEyeX + 7} y1={eyeCenterY - 14} x2={rightEyeX - 6} y2={eyeCenterY - 10} />
                  </g>
                )}

                {/* ULTRA-CLEAN MINIMALIST SHEEP SMILE */}
                {isSheepLike && (
                  <g>
                    {isPoked || mood === 'celebrate' ? (
                      <path
                        d="M 103 125 Q 110 137 117 125 Z"
                        fill="#F4978E"
                        stroke="#FFFDF8"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                    ) : mood === 'wasted' ? (
                      <motion.ellipse
                        cx="110"
                        cy="129"
                        rx="4.8"
                        ry="5.5"
                        fill="#F4978E"
                        stroke="#FFFDF8"
                        strokeWidth="1.5"
                        animate={{ ry: [4.5, 6.5, 4.5] }}
                        transition={{ duration: 0.45, repeat: Infinity }}
                      />
                    ) : mood === 'paused' ? (
                      <path
                        d="M 104 128 Q 110 126 116 129"
                        stroke="#FFFDF8"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        fill="none"
                      />
                    ) : (
                      <path
                        d="M 103 126 Q 110 132.5 117 126"
                        stroke="#FFFDF8"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        fill="none"
                      />
                    )}
                  </g>
                )}

                {/* SHEEPDOG MINIMAL MOUTH */}
                {species === 'sheepdog' && (
                  <path
                    d={
                      mood === 'wasted'
                        ? 'M 103 129 Q 110 123 117 129'
                        : 'M 103 125 Q 110 131 117 125'
                    }
                    stroke="#242126"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                )}
              </g>

              {/* ==================== MODERN MINIMALIST HEAD GEAR ==================== */}
              <AnimatePresence>
                {activeAccessory === 'glasses' && (
                  <motion.g
                    key="acc-glasses"
                    initial={{ y: -18, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -14, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  >
                    <circle
                      cx={leftEyeX}
                      cy={eyeCenterY}
                      r="11.5"
                      fill="#FFFDF8"
                      fillOpacity="0.12"
                      stroke="#F6C445"
                      strokeWidth="2.6"
                    />
                    <circle
                      cx={rightEyeX}
                      cy={eyeCenterY}
                      r="11.5"
                      fill="#FFFDF8"
                      fillOpacity="0.12"
                      stroke="#F6C445"
                      strokeWidth="2.6"
                    />
                    <path
                      d={`M ${leftEyeX + 11.5} ${eyeCenterY - 1} Q 110 ${eyeCenterY - 4} ${rightEyeX - 11.5} ${eyeCenterY - 1}`}
                      stroke="#F6C445"
                      strokeWidth="2.5"
                      fill="none"
                    />
                  </motion.g>
                )}

                {activeAccessory === 'headphones' && (
                  <motion.g
                    key="acc-headphones"
                    initial={{ y: -22, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -16, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                  >
                    <path
                      d="M 67 104 C 66 59 88 50 110 50 C 132 50 154 59 153 104"
                      fill="none"
                      stroke="#2D2A32"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 67 104 C 66 59 88 50 110 50 C 132 50 154 59 153 104"
                      fill="none"
                      stroke="#38B6FF"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <rect x="59" y="94" width="13" height="24" rx="6.5" fill="#2D2A32" />
                    <rect x="61.5" y="98" width="5.5" height="16" rx="2.75" fill="#38B6FF" />
                    <rect x="148" y="94" width="13" height="24" rx="6.5" fill="#2D2A32" />
                    <rect x="153" y="98" width="5.5" height="16" rx="2.75" fill="#38B6FF" />
                  </motion.g>
                )}

                {activeAccessory === 'strawhat' && (
                  <motion.g
                    key="acc-strawhat"
                    initial={{ y: -26, opacity: 0, rotate: -10 }}
                    animate={{ y: 0, opacity: 1, rotate: -3 }}
                    exit={{ y: -20, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 340, damping: 22 }}
                    style={{ transformOrigin: '110px 72px' }}
                  >
                    <ellipse cx="110" cy="76" rx="44" ry="9" fill="#F2C864" />
                    <path d="M 83 75 C 85 52 135 52 137 75 Z" fill="#FFE38E" />
                    <path
                      d="M 84 71 Q 110 76 136 71"
                      fill="none"
                      stroke="#2F8F63"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </motion.g>
                )}

                {activeAccessory === 'gradcap' && (
                  <motion.g
                    key="acc-gradcap"
                    initial={{ y: -24, opacity: 0, rotate: -12 }}
                    animate={{ y: 0, opacity: 1, rotate: -4 }}
                    exit={{ y: -18, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 340, damping: 22 }}
                    style={{ transformOrigin: '110px 68px' }}
                  >
                    <polygon points="110,44 150,59 110,73 70,59" fill="#2D2A32" />
                    <rect x="89" y="63" width="42" height="12" rx="4" fill="#3D3944" />
                    <circle cx="110" cy="58" r="3.2" fill="#F6C445" />
                    <path d="M 110 58 Q 134 60 140 76" stroke="#F6C445" strokeWidth="2.5" fill="none" />
                    <circle cx="140" cy="78" r="3.6" fill="#F6C445" />
                  </motion.g>
                )}

                {activeAccessory === 'crown' && (
                  <motion.g
                    key="acc-crown"
                    initial={{ y: -22, opacity: 0, scale: 0.7 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{ y: -16, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 20 }}
                    style={{ transformOrigin: '110px 66px' }}
                  >
                    <path
                      d="M 89 74 L 92 52 L 103 61 L 110 47 L 117 61 L 128 52 L 131 74 Z"
                      fill="#F6C445"
                    />
                    <path
                      d="M 89 74 L 131 74 L 130 70 L 90 70 Z"
                      fill="#DDA320"
                    />
                  </motion.g>
                )}
              </AnimatePresence>

              {/* ==================== PURE VECTOR MINIMALIST MOOD PROPS ==================== */}
              {/* Focus: Floating Minimal Study Note Card + 4-Point Sparkle */}
              <AnimatePresence>
                {mood === 'focus' && (
                  <motion.g
                    key="prop-focus-minimal"
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                  >
                    {/* Tiny floating golden study card */}
                    <motion.g
                      animate={{ y: [0, -5, 0], rotate: [-4, 2, -4] }}
                      transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                      style={{ transformOrigin: '180px 145px' }}
                    >
                      <rect
                        x="167"
                        y="132"
                        width="24"
                        height="28"
                        rx="6"
                        fill="#FFFDF8"
                        stroke="#E4D8C4"
                        strokeWidth="2"
                      />
                      <line x1="173" y1="141" x2="185" y2="141" stroke="#2F8F63" strokeWidth="2.5" strokeLinecap="round" />
                      <line x1="173" y1="147" x2="183" y2="147" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
                      <line x1="173" y1="153" x2="180" y2="153" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
                    </motion.g>

                    {/* Minimal 4-point coin/sparkle accent */}
                    <motion.path
                      d="M 32 76 Q 34 83 41 85 Q 34 87 32 94 Q 30 87 23 85 Q 30 83 32 76 Z"
                      fill="#F6C445"
                      animate={{ y: [0, -6, 0], opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 2.3, repeat: Infinity }}
                    />
                    <motion.circle
                      cx="184"
                      cy="80"
                      r="6"
                      fill="#F6C445"
                      stroke="#DDA320"
                      strokeWidth="1.5"
                      animate={{ y: [0, -5, 0], opacity: [0.55, 1, 0.55] }}
                      transition={{ duration: 2.1, repeat: Infinity, delay: 0.6 }}
                    />
                  </motion.g>
                )}
              </AnimatePresence>

              {/* Break: Warm Terracotta Minimalist Mug & Delicate Steam */}
              <AnimatePresence>
                {mood === 'break' && (
                  <motion.g
                    key="prop-mug-minimal"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                    style={{ transformOrigin: '176px 156px' }}
                  >
                    {[0, 1].map((i) => (
                      <motion.path
                        key={i}
                        d={`M ${171 + i * 8} 139 Q ${167 + i * 8} 131 ${172 + i * 8} 123`}
                        stroke="#B8B0A4"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        fill="none"
                        animate={{ y: [2, -9, -15], opacity: [0, 0.8, 0] }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          delay: i * 0.65,
                          ease: 'easeOut',
                        }}
                      />
                    ))}
                    <rect x="163" y="143" width="24" height="22" rx="6" fill="#E76F51" />
                    <path
                      d="M 187 148 C 194 148 194 160 187 160"
                      fill="none"
                      stroke="#E76F51"
                      strokeWidth="3"
                    />
                    <ellipse cx="175" cy="145" rx="9" ry="2.5" fill="#F4EDE0" />
                  </motion.g>
                )}
              </AnimatePresence>

              {/* Paused: Clean Floating Amber Pause Pill */}
              <AnimatePresence>
                {mood === 'paused' && (
                  <motion.g
                    key="prop-pause-pill"
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                      y: [0, -4, 0],
                      transition: { y: { duration: 2, repeat: Infinity, ease: 'easeInOut' } },
                    }}
                    exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.2, repeat: 0 } }}
                  >
                    <circle cx="174" cy="78" r="13" fill="#FF9600" />
                    <rect x="169" y="72" width="3.5" height="12" rx="1.75" fill="#FFFFFF" />
                    <rect x="175.5" y="72" width="3.5" height="12" rx="1.75" fill="#FFFFFF" />
                  </motion.g>
                )}
              </AnimatePresence>

              {/* Wasted / Overtime: Crisp Coral Alert Pill */}
              <AnimatePresence>
                {mood === 'wasted' && (
                  <motion.g
                    key="prop-alert-pill"
                    initial={{ scale: 0 }}
                    animate={{
                      scale: 1,
                      rotate: [-8, 8, -8],
                      transition: { rotate: { duration: 0.36, repeat: Infinity } },
                    }}
                    exit={{ scale: 0, transition: { duration: 0.2, repeat: 0 } }}
                    style={{ transformOrigin: '174px 76px' }}
                  >
                    <circle cx="174" cy="76" r="14" fill="#FF5A4E" />
                    <rect x="172.2" y="68" width="3.6" height="9" rx="1.8" fill="#FFFFFF" />
                    <circle cx="174" cy="82" r="2" fill="#FFFFFF" />
                  </motion.g>
                )}
              </AnimatePresence>
            </motion.g>
          </motion.g>
        </svg>

        {!hideSpeechBubble && (
          <span
            className="block -mt-3 text-[11px] font-bold opacity-0 group-hover:opacity-75 transition-opacity"
            style={{ color: 'var(--text-muted)' }}
          >
            Tap to pet!
          </span>
        )}
      </motion.button>
    </div>
  )
}
