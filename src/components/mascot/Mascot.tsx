import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import type { MotionStyle } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import type {
  CompanionId,
  MascotAccessory,
  MascotAlert,
  MascotMood,
  MascotNeckwear,
  TimerMode,
  TimerStatus,
} from '../../types/pomodoro'
import { getCoat, getCompanion } from '../../utils/companions'
import { formatDuration } from '../../utils/formatTime'
import { say, type Cue } from '../../utils/phrases'
import { soundEngine } from '../../utils/soundEngine'
import { CompanionArt } from './CompanionArt'
import { Move } from './parts'

interface MascotProps {
  who: CompanionId
  coatId?: string
  hat: MascotAccessory
  neck: MascotNeckwear
  mode: TimerMode
  status: TimerStatus
  celebrating?: boolean
  overtimeSec?: number
  overtimeGraceSec?: number
  alert?: MascotAlert | null
  /** Shows this pose whatever the timer does. */
  forcedMood?: MascotMood
  /** Speaks only when there is news, and takes no room otherwise. */
  compactBubble?: boolean
  size?: number
  onReclaimTabTime?: (sec: number) => void
  onDismissAlert?: () => void
}

/** Petting it this often in quick succession tickles. */
const TICKLE_AFTER = 5
const TICKLE_WINDOW_MS = 2600

const BUBBLE_BORDERS: Record<MascotMood, string> = {
  idle: 'var(--border-card-deep)',
  focus: '#2F8F63',
  break: '#3B82A6',
  paused: '#D98A2B',
  wasted: '#D95D4B',
  celebrate: '#E5A93B',
}

const MOOD_CUES: Record<MascotMood, Cue> = {
  idle: 'hello',
  focus: 'focus',
  break: 'break',
  paused: 'paused',
  wasted: 'late',
  celebrate: 'poke',
}

const CONFETTI = [
  [22, 34, '#E8765A', 0], [48, 12, '#F2B93B', -0.9], [78, 26, '#5FA88A', -1.7], [104, 4, '#8A7FC4', -0.5],
  [134, 22, '#E8765A', -1.3], [162, 6, '#6DB2CC', -0.2], [186, 30, '#F2B93B', -1.1], [204, 14, '#5FA88A', -2],
] as const

function getMood(status: TimerStatus, mode: TimerMode, celebrating: boolean): MascotMood {
  if (celebrating) return 'celebrate'
  if (status === 'overtime' || status === 'distracted') return 'wasted'
  if (status === 'paused') return 'paused'
  if (status === 'running') return mode === 'focus' ? 'focus' : 'break'
  return 'idle'
}

/** Pulls the eyes and the head towards the pointer. Without one, it looks around by itself. */
function useGaze(calm: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const lean = useMotionValue(0)
  const spring = { stiffness: 210, damping: 24, mass: 0.5 }
  const ex = useSpring(x, spring)
  const ey = useSpring(y, spring)
  const tilt = useSpring(lean, { stiffness: 170, damping: 18 })

  useEffect(() => {
    const strength = calm ? 0.35 : 1
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let wanderId = 0

    const wander = () => {
      const rest = Math.random() < 0.45
      x.set(rest ? 0 : (Math.random() * 1.6 - 0.8) * strength)
      y.set(rest ? 0 : (Math.random() - 0.5) * strength)
      lean.set(0)
      wanderId = window.setTimeout(wander, 1600 + Math.random() * 2600)
    }

    const follow = (e: PointerEvent) => {
      const box = ref.current?.getBoundingClientRect()
      if (!box) return
      const dx = e.clientX - (box.left + box.width / 2)
      const dy = e.clientY - (box.top + box.height * 0.55)
      const distance = Math.hypot(dx, dy) || 1
      const pull = Math.min(1, distance / 200) * strength
      x.set((dx / distance) * pull)
      y.set((dy / distance) * pull)
      lean.set(Math.max(-4, Math.min(4, dx / 100)) * strength)
      window.clearTimeout(wanderId)
      if (!still) wanderId = window.setTimeout(wander, 5000)
    }

    if (!still) wanderId = window.setTimeout(wander, 2500)
    window.addEventListener('pointermove', follow, { passive: true })
    return () => {
      window.clearTimeout(wanderId)
      window.removeEventListener('pointermove', follow)
    }
  }, [calm, lean, x, y])

  return { ref, style: { '--ex': ex, '--ey': ey, '--tilt': tilt } as MotionStyle }
}

export function Mascot({
  who,
  coatId,
  hat,
  neck,
  mode,
  status,
  celebrating = false,
  overtimeSec = 0,
  overtimeGraceSec = 5,
  alert = null,
  forcedMood,
  compactBubble = false,
  size = 220,
  onReclaimTabTime,
  onDismissAlert,
}: MascotProps) {
  const companion = getCompanion(who)
  const coat = getCoat(who, coatId)
  const mood = forcedMood ?? getMood(status, mode, celebrating)
  const { ref, style: gaze } = useGaze(mood === 'focus')

  /* ---------- Petting ---------- */
  const [pets, setPets] = useState({ count: 0, tickled: false })
  const [petted, setPetted] = useState(false)
  const [reply, setReply] = useState<{ moment: string; text: string } | null>(null)
  const recentPets = useRef<number[]>([])
  const timers = useRef({ petted: 0, reply: 0 })

  useEffect(() => {
    const running = timers.current
    return () => {
      window.clearTimeout(running.petted)
      window.clearTimeout(running.reply)
    }
  }, [])

  /* ---------- Talking ---------- */
  // The clock shows live numbers. What is said must stay still, or the bubble pops every second
  let cue = MOOD_CUES[mood]
  if (!forcedMood) {
    if (mood === 'idle' && mode !== 'focus') cue = 'breakReady'
    if (status === 'distracted') cue = 'distracted'
    if (status === 'overtime' && overtimeSec > overtimeGraceSec + 30) cue = 'veryLate'
  }
  const moment = `${who} ${cue}`
  const [line, setLine] = useState(() => ({ moment, text: say(who, cue) }))
  if (line.moment !== moment) setLine({ moment, text: say(who, cue, {}, line.text) })

  // An answer belongs to the moment it was given in
  const answer = reply?.moment === moment ? reply.text : null
  // Petting gets an answer right away, unless a question is waiting for one
  const speech = (alert?.reclaimableSec ? null : answer) ?? alert?.message ?? line.text

  const pet = () => {
    soundEngine.playVoice(who)
    const now = Date.now()
    recentPets.current = [...recentPets.current.filter((t) => now - t < TICKLE_WINDOW_MS), now]
    const tickled = recentPets.current.length >= TICKLE_AFTER

    setPets((prev) => ({ count: prev.count + 1, tickled }))
    setPetted(true)
    window.clearTimeout(timers.current.petted)
    timers.current.petted = window.setTimeout(() => setPetted(false), tickled ? 1600 : 900)

    const answer: Cue = tickled ? 'tickled' : mood === 'focus' ? 'pokeFocus' : 'poke'
    setReply((prev) => ({ moment, text: say(who, answer, {}, prev?.text) }))
    window.clearTimeout(timers.current.reply)
    timers.current.reply = window.setTimeout(() => setReply(null), 3400)
  }

  // Once a session is under way, let the bubble rest so nothing competes with the work
  const hasNews = Boolean(alert || answer || celebrating)
  const canRest = status === 'running' && !hasNews && !forcedMood
  const [isResting, setIsResting] = useState(false)
  useEffect(() => {
    if (!canRest) return
    const timeoutId = window.setTimeout(() => setIsResting(true), 6000)
    return () => {
      clearTimeout(timeoutId)
      setIsResting(false)
    }
  }, [canRest, mode])
  const showBubble = compactBubble ? hasNews : !isResting

  // A light character leaves the ground, a heavy one hardly bothers
  const hop = companion.energy ** 2 * 15
  const hopSec = 0.66 + 0.14 / companion.energy
  const body = (
    <CompanionArt who={who} coat={coat} mood={mood} petted={petted} hat={hat} neck={neck} />
  )

  return (
    <div ref={ref} className="relative flex flex-col items-center justify-center select-none">
      <div
        role="status"
        className={`flex items-end justify-center px-2 w-full max-w-[320px] ${
          compactBubble ? '' : 'mb-2 min-h-[60px]'
        }`}
      >
        <AnimatePresence mode="wait">
          {showBubble && (
            <motion.div
              key={speech}
              initial={{ opacity: 0, y: 10, scale: 0.88 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: BUBBLE_BORDERS[mood],
                boxShadow: '0 6px 18px -6px rgba(34, 32, 29, 0.12)',
              }}
              data-snow="bubble"
              className="relative rounded-2xl border px-4 py-2.5 text-center text-[13px] font-semibold leading-snug"
            >
              <span className="block text-balance" style={{ color: 'var(--text-primary)' }}>
                {speech}
              </span>

              {alert?.reclaimableSec && onReclaimTabTime && (
                <div className="mt-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onReclaimTabTime(alert.reclaimableSec!)}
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
                style={{ backgroundColor: 'var(--bg-card)', borderColor: BUBBLE_BORDERS[mood] }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <motion.button
        type="button"
        onClick={pet}
        data-snow-target
        aria-label={`Pet ${companion.name} the ${companion.role.toLowerCase()}`}
        title="Tap to pet"
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.965 }}
        className="relative cursor-pointer rounded-3xl"
      >
        <motion.svg
          width={size}
          height={size}
          viewBox="0 0 220 220"
          style={gaze}
          className="overflow-visible"
          aria-hidden
        >
          <Move
            by="shadow"
            at={[110, 197]}
            d={mood === 'celebrate' ? hopSec : 3}
            a={mood === 'celebrate' ? 1 - Math.min(0.45, hop / 60) : 0.97}
          >
            <ellipse cx="110" cy="197" rx={who === 'snail' ? 76 : 54} ry="6.5" fill="#3A2E35" opacity="0.11" />
          </Move>

          {mood === 'celebrate' &&
            CONFETTI.map(([x, y, color, delay], i) => (
              <Move key={x} by="fall" d={2.6} a={150} delay={delay}>
                <Move by="spin" at={[x, y]} d={1.5} a={i % 2 ? 360 : -360}>
                  {i % 3 === 0 ? (
                    <circle cx={x} cy={y} r="4" fill={color} />
                  ) : (
                    <rect x={x - 4} y={y - 2.5} width="8" height="5" rx="1.6" fill={color} />
                  )}
                </Move>
              </Move>
            ))}

          <g style={{ transformOrigin: '110px 194px', transform: 'rotate(calc(var(--tilt, 0) * 1deg))' }}>
            <g key={`${who} ${mood}`} className="mascot-pop" style={{ transformOrigin: '110px 194px' }}>
              <g
                key={pets.count}
                className={pets.count === 0 ? undefined : pets.tickled ? 'mascot-tickled' : 'mascot-boing'}
                style={{ transformOrigin: '110px 194px' }}
              >
                {mood === 'celebrate' ? (
                  <Move by="hop" d={hopSec} a={hop}>
                    {body}
                  </Move>
                ) : (
                  body
                )}
              </g>
            </g>
          </g>
        </motion.svg>

        {pets.count > 0 && (
          <span
            key={pets.count}
            aria-hidden
            className="mascot-noise font-display absolute left-1/2 top-[8%] text-sm font-extrabold whitespace-nowrap pointer-events-none"
            style={{ color: 'var(--text-secondary)', rotate: `${(pets.count % 3) * 8 - 8}deg` }}
          >
            {companion.noise}
          </span>
        )}
      </motion.button>
    </div>
  )
}
