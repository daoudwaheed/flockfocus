import { motion } from 'framer-motion'
import { ArrowRight, Coins } from 'lucide-react'
import { useEffect, useId, useMemo, useRef } from 'react'
import type { FarmState, SheepBreedId, TimerMode, TimerStatus } from '../types/pomodoro'
import {
  calculateFarmRates,
  getFlockCapacity,
  SHEEP_BREEDS,
} from '../utils/farmEconomy'
import { soundEngine } from '../utils/soundEngine'

interface PastureSceneProps {
  farm: FarmState
  mode: TimerMode
  status: TimerStatus
  darkMode: boolean
  recentCoinTick: number
  onGoToFocus: () => void
}

const LOGICAL_W = 960
const LOGICAL_H = 540
const FIELD_LEFT = 24
const FIELD_WIDTH = 912
const HORIZON_Y = 205
const FIELD_HEIGHT = 315

function fieldToScreen(u: number, v: number): { x: number; y: number } {
  return {
    x: FIELD_LEFT + u * FIELD_WIDTH,
    y: HORIZON_Y + v * FIELD_HEIGHT,
  }
}

function screenToField(x: number, y: number): { u: number; v: number } {
  return {
    u: (x - FIELD_LEFT) / FIELD_WIDTH,
    v: (y - HORIZON_Y) / FIELD_HEIGHT,
  }
}

function depthScale(v: number): number {
  return 0.68 + v * 0.44
}

/** Gentle continuous hill crest across x ∈ [0, 960] */
function ridgeY(x: number): number {
  const t = x / LOGICAL_W
  return (
    203 -
    Math.sin(t * Math.PI * 1.15 + 0.35) * 12 +
    Math.cos(t * Math.PI * 2.4 - 0.5) * 6
  )
}

function buildRidgePath(yOffset = 0): string {
  const steps = 32
  let d = `M 0 ${ridgeY(0) + yOffset}`
  for (let i = 1; i <= steps; i++) {
    const x = (i / steps) * LOGICAL_W
    d += ` L ${x.toFixed(1)} ${(ridgeY(x) + yOffset).toFixed(1)}`
  }
  return `${d} L ${LOGICAL_W} ${LOGICAL_H} L 0 ${LOGICAL_H} Z`
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

interface SheepAgent {
  id: string
  breed: SheepBreedId
  u: number
  v: number
  tu: number
  tv: number
  vx: number
  vy: number
  phase: number
  pauseTimer: number
  munching: boolean
  popScale: number
  facingLeft: boolean
}

interface DogAgent {
  u: number
  v: number
  angle: number
  speed: number
  orbitRadius: number
  facingLeft: boolean
  phase: number
}

interface RippleFx {
  x: number
  y: number
  age: number
  maxAge: number
}

interface CoinPopFx {
  x: number
  y: number
  age: number
  maxAge: number
}

interface GrassParticle {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  maxAge: number
  color: string
}

function pickPasturePoint(seed: number, avoidPond: boolean): { u: number; v: number } {
  for (let i = 0; i < 14; i++) {
    const u = 0.05 + seededRand(seed + i * 17.3) * 0.9
    const v = 0.16 + seededRand(seed + i * 31.7 + 9) * 0.76
    // Keep clear of barn hilltop (upper-left) and windmill crest (upper-right)
    if (u < 0.24 && v < 0.24) continue
    if (u > 0.76 && v < 0.18) continue
    // Keep clear of pond water footprint
    if (avoidPond && Math.hypot(u - 0.79, v - 0.62) < 0.11) continue
    return { u, v }
  }
  return { u: 0.48, v: 0.56 }
}

const STAR_COORDS = Array.from({ length: 24 }).map((_, i) => ({
  x: 24 + seededRand(i * 73.1 + 5) * 912,
  y: 18 + seededRand(i * 41.9 + 13) * 145,
  r: 0.8 + seededRand(i * 19.3 + 29) * 0.95,
  dur: 2.2 + seededRand(i * 11.7) * 2.6,
  delay: seededRand(i * 37.3) * 2.4,
}))

export function PastureScene({
  farm,
  mode,
  status,
  darkMode,
  recentCoinTick,
  onGoToFocus,
}: PastureSceneProps) {
  const uid = useId().replace(/:/g, '')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sheepAgentsRef = useRef<SheepAgent[]>([])
  const dogAgentsRef = useRef<DogAgent[]>([])
  const ripplesRef = useRef<RippleFx[]>([])
  const coinPopsRef = useRef<CoinPopFx[]>([])
  const grassParticlesRef = useRef<GrassParticle[]>([])

  const isGrazing = status === 'running' && mode === 'focus'
  const isAlert = status === 'overtime' || status === 'distracted'
  const isBreak = status === 'running' && mode !== 'focus'
  const hasPond = (farm.upgrades.pond ?? 0) > 0
  const hasWindmill = (farm.upgrades.windmill ?? 0) > 0
  const hasHaystack = (farm.upgrades.haystack ?? 0) > 0
  const barnLv = farm.upgrades.barn ?? 1

  const liveFlagsRef = useRef({ isGrazing, isAlert, isBreak, darkMode, hasPond })
  useEffect(() => {
    liveFlagsRef.current = { isGrazing, isAlert, isBreak, darkMode, hasPond }
  }, [isGrazing, isAlert, isBreak, darkMode, hasPond])

  const rates = useMemo(() => calculateFarmRates(farm), [farm])
  const capacity = getFlockCapacity(barnLv)
  const meadowPath = useMemo(() => buildRidgePath(0), [])

  // Sync herd agents seamlessly when sheep or dogs are adopted
  useEffect(() => {
    const existing = new Map(sheepAgentsRef.current.map((a) => [a.id, a]))
    const next: SheepAgent[] = farm.sheep.map((s, idx) => {
      const prev = existing.get(s.id)
      if (prev) return prev
      const initial =
        idx < 3 && sheepAgentsRef.current.length === 0
          ? {
              u: 0.4 + idx * 0.065,
              v: 0.5 + (idx % 2) * 0.07,
            }
          : { u: 0.18, v: 0.24 }
      const target = pickPasturePoint(idx * 23 + s.name.length * 7 + (Date.now() % 97), hasPond)
      return {
        id: s.id,
        breed: s.breed,
        u: initial.u,
        v: initial.v,
        tu: target.u,
        tv: target.v,
        vx: 0,
        vy: 0,
        phase: Math.random() * Math.PI * 2,
        pauseTimer: Math.random() * 2,
        munching: isGrazing,
        popScale: 1,
        facingLeft: false,
      }
    })
    sheepAgentsRef.current = next
  }, [farm.sheep, hasPond, isGrazing])

  useEffect(() => {
    const cur = dogAgentsRef.current
    const targetCount = farm.sheepdogs
    if (cur.length === targetCount) return
    if (cur.length > targetCount) {
      dogAgentsRef.current = cur.slice(0, targetCount)
      return
    }
    const next = [...cur]
    for (let i = cur.length; i < targetCount; i++) {
      next.push({
        u: 0.34 + i * 0.06,
        v: 0.54,
        angle: (i / Math.max(1, targetCount)) * Math.PI * 2,
        speed: 0.34 + (i % 3) * 0.07,
        orbitRadius: 0.18 + (i % 2) * 0.07,
        facingLeft: false,
        phase: i * 1.3,
      })
    }
    dogAgentsRef.current = next
  }, [farm.sheepdogs])

  // Trigger rising mini coin pops when coins accrue
  useEffect(() => {
    if (recentCoinTick <= 0 || !isGrazing) return
    const agents = sheepAgentsRef.current
    if (agents.length === 0) return
    const picked = agents[Math.floor(Math.random() * agents.length)]
    const screen = fieldToScreen(picked.u, picked.v)
    coinPopsRef.current.push({
      x: screen.x,
      y: screen.y - 10 * depthScale(picked.v),
      age: 0,
      maxAge: 1.25,
    })
    if (coinPopsRef.current.length > 14) {
      coinPopsRef.current.splice(0, coinPopsRef.current.length - 14)
    }
  }, [recentCoinTick, isGrazing])

  // 60fps High-DPI Canvas Living Herd Loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(LOGICAL_W * dpr)
      canvas.height = Math.round(LOGICAL_H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      elapsed += dt

      const { isGrazing: grazing, isAlert: alert, isBreak: onBreak, darkMode: dark, hasPond: pond } =
        liveFlagsRef.current

      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H)

      const sheep = sheepAgentsRef.current
      const dogs = dogAgentsRef.current

      // Gentle herd centroid for calm pastoral clustering
      let avgU = 0.48
      let avgV = 0.56
      if (sheep.length > 0) {
        let su = 0
        let sv = 0
        for (let i = 0; i < sheep.length; i++) {
          su += sheep[i].u
          sv += sheep[i].v
        }
        avgU = su / sheep.length
        avgV = sv / sheep.length
      }

      // 1. Update sheep agents
      for (let i = 0; i < sheep.length; i++) {
        const a = sheep[i]
        a.popScale = Math.min(1, a.popScale + dt * 3.8)
        a.phase += dt * (grazing ? 4.5 : 2.6)

        if (a.pauseTimer > 0) {
          a.pauseTimer -= dt
          a.vx *= 0.85
          a.vy *= 0.85
          if (grazing && a.munching && Math.random() < dt * 1.4) {
            const sp = fieldToScreen(a.u, a.v)
            grassParticlesRef.current.push({
              x: sp.x + (a.facingLeft ? -4 : 4),
              y: sp.y + 1,
              vx: (Math.random() - 0.5) * 14,
              vy: -12 - Math.random() * 10,
              age: 0,
              maxAge: 0.55,
              color: dark ? '#5E9958' : '#4E9A38',
            })
          }
          if (a.pauseTimer <= 0) {
            const next = pickPasturePoint(Math.random() * 10000 + i * 7, pond)
            const pull = sheep.length > 4 ? 0.24 : 0.12
            a.tu = next.u * (1 - pull) + avgU * pull
            a.tv = next.v * (1 - pull) + avgV * pull
            a.munching = false
          }
        } else {
          const du = a.tu - a.u
          const dv = a.tv - a.v
          const dist = Math.hypot(du, dv)
          if (dist < 0.015) {
            a.pauseTimer = 1.6 + Math.random() * (grazing ? 3.2 : 2.5)
            a.munching = grazing
          } else {
            const speed = grazing ? 0.036 : onBreak ? 0.018 : 0.028
            a.vx = (du / dist) * speed
            a.vy = (dv / dist) * speed
            a.u += a.vx * dt
            a.v += a.vy * dt
            if (Math.abs(a.vx) > 0.0001) {
              a.facingLeft = a.vx < 0
            }
          }
        }

        // Clamp strictly onto continuous meadow below ridge
        a.u = Math.max(0.05, Math.min(0.95, a.u))
        a.v = Math.max(0.16, Math.min(0.92, a.v))
        if (pond) {
          const pu = a.u - 0.79
          const pv = a.v - 0.62
          const pDist = Math.hypot(pu, pv)
          if (pDist < 0.105 && pDist > 0.001) {
            a.u = 0.79 + (pu / pDist) * 0.11
            a.v = 0.62 + (pv / pDist) * 0.11
          }
        }
      }

      // 2. Update sheepdog perimeter patrol agents
      for (let i = 0; i < dogs.length; i++) {
        const d = dogs[i]
        d.phase += dt * 7
        d.angle += dt * d.speed * (grazing ? 1.15 : 0.65)
        const targetU = Math.max(0.06, Math.min(0.94, avgU + Math.cos(d.angle) * d.orbitRadius))
        const targetV = Math.max(0.22, Math.min(0.88, avgV + Math.sin(d.angle) * (d.orbitRadius * 0.72)))
        const prevU = d.u
        d.u += (targetU - d.u) * dt * 2.2
        d.v += (targetV - d.v) * dt * 2.2
        if (Math.abs(d.u - prevU) > 0.0001) {
          d.facingLeft = d.u < prevU
        }
      }

      // 3. Draw soft grass ripple feedback
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const r = ripplesRef.current[i]
        r.age += dt
        if (r.age >= r.maxAge) {
          ripplesRef.current.splice(i, 1)
          continue
        }
        const t = r.age / r.maxAge
        ctx.save()
        ctx.beginPath()
        ctx.ellipse(r.x, r.y, 6 + t * 34, 3 + t * 14, 0, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(255, 248, 214, ${(1 - t) * 0.78})`
        ctx.lineWidth = 1.8
        ctx.stroke()
        ctx.restore()
      }

      // 4. Depth-sort all animals back-to-front by screen Y
      type DrawItem = { y: number; draw: () => void }
      const drawList: DrawItem[] = []

      for (let i = 0; i < sheep.length; i++) {
        const a = sheep[i]
        const sPos = fieldToScreen(a.u, a.v)
        const meta = SHEEP_BREEDS[a.breed]
        const sc = meta.sizeScale * a.popScale * depthScale(a.v)
        const bob =
          a.pauseTimer <= 0
            ? Math.abs(Math.sin(a.phase)) * -1.8 * sc
            : grazing && a.munching
              ? Math.sin(a.phase * 1.1) * 0.45 * sc
              : 0

        drawList.push({
          y: sPos.y,
          draw: () => {
            const x = sPos.x
            const y = sPos.y

            // Golden fleece gentle halo shimmer
            if (a.breed === 'golden') {
              ctx.save()
              const pulse = 0.25 + Math.sin(elapsed * 3.5 + a.phase) * 0.1
              ctx.fillStyle = `rgba(245, 194, 66, ${pulse})`
              ctx.beginPath()
              ctx.ellipse(x, y - 3 * sc, 10.5 * sc, 6.8 * sc, 0, 0, Math.PI * 2)
              ctx.fill()
              ctx.restore()
            }

            // Soft ground contact shadow
            ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(24, 42, 18, 0.24)'
            ctx.beginPath()
            ctx.ellipse(x, y + 2 * sc, 6.0 * sc, 2.6 * sc, 0, 0, Math.PI * 2)
            ctx.fill()

            // Crisp miniature wool body dot
            ctx.fillStyle = meta.woolFill
            ctx.strokeStyle = dark ? 'rgba(18, 22, 18, 0.38)' : 'rgba(54, 78, 42, 0.18)'
            ctx.lineWidth = 0.75
            ctx.beginPath()
            ctx.ellipse(x, y - 2.3 * sc + bob, 6.1 * sc, 4.0 * sc, 0, 0, Math.PI * 2)
            ctx.fill()
            ctx.stroke()

            // Soft warm underside shading crescent
            ctx.fillStyle = meta.woolShade
            ctx.beginPath()
            ctx.ellipse(x, y - 0.5 * sc + bob, 4.8 * sc, 1.8 * sc, 0, 0, Math.PI)
            ctx.fill()

            // Tiny dark charcoal head dot offset toward direction of travel
            const dir = a.facingLeft ? -1 : 1
            const dip = grazing && a.munching ? 2.1 * sc : 0
            ctx.fillStyle = meta.skinFill
            ctx.beginPath()
            ctx.arc(x + dir * 4.9 * sc, y - 3.0 * sc + bob + dip, 2.6 * sc, 0, Math.PI * 2)
            ctx.fill()

            // Tiny alert dot above sheep when overtime/distracted
            if (alert) {
              ctx.fillStyle = '#D95D4B'
              ctx.beginPath()
              ctx.arc(x, y - 9.8 * sc, 1.9, 0, Math.PI * 2)
              ctx.fill()
            }
          },
        })
      }

      for (let i = 0; i < dogs.length; i++) {
        const d = dogs[i]
        const dPos = fieldToScreen(d.u, d.v)
        const sc = depthScale(d.v)
        const hop = Math.abs(Math.sin(d.phase)) * -2.2 * sc
        drawList.push({
          y: dPos.y,
          draw: () => {
            const x = dPos.x
            const y = dPos.y
            const dir = d.facingLeft ? -1 : 1

            ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(20, 28, 18, 0.25)'
            ctx.beginPath()
            ctx.ellipse(x, y + 2 * sc, 5.4 * sc, 2.3 * sc, 0, 0, Math.PI * 2)
            ctx.fill()

            ctx.fillStyle = '#2E2A30'
            ctx.beginPath()
            ctx.ellipse(x, y - 2 * sc + hop, 5.2 * sc, 3.2 * sc, 0, 0, Math.PI * 2)
            ctx.fill()

            ctx.fillStyle = '#FFFDF8'
            ctx.beginPath()
            ctx.arc(x + dir * 2.7 * sc, y - 1.9 * sc + hop, 2.2 * sc, 0, Math.PI * 2)
            ctx.fill()

            ctx.fillStyle = '#E76F51'
            ctx.beginPath()
            ctx.arc(x + dir * 3.7 * sc, y - 3.1 * sc + hop, 1.5 * sc, 0, Math.PI * 2)
            ctx.fill()

            ctx.fillStyle = '#242126'
            ctx.beginPath()
            ctx.arc(x + dir * 5.2 * sc, y - 3.7 * sc + hop, 2.3 * sc, 0, Math.PI * 2)
            ctx.fill()
          },
        })
      }

      drawList.sort((a, b) => a.y - b.y)
      for (let i = 0; i < drawList.length; i++) {
        drawList[i].draw()
      }

      // 5. Micro grass munch particles
      for (let i = grassParticlesRef.current.length - 1; i >= 0; i--) {
        const p = grassParticlesRef.current[i]
        p.age += dt
        if (p.age >= p.maxAge) {
          grassParticlesRef.current.splice(i, 1)
          continue
        }
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vy += 40 * dt
        ctx.fillStyle = p.color
        ctx.globalAlpha = 1 - p.age / p.maxAge
        ctx.beginPath()
        ctx.arc(p.x, p.y, 1.3, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      // 6. Floating miniature coin pops
      for (let i = coinPopsRef.current.length - 1; i >= 0; i--) {
        const c = coinPopsRef.current[i]
        c.age += dt
        if (c.age >= c.maxAge) {
          coinPopsRef.current.splice(i, 1)
          continue
        }
        const t = c.age / c.maxAge
        const y = c.y - t * 24
        ctx.save()
        ctx.globalAlpha = 1 - Math.pow(t, 1.6)
        ctx.fillStyle = '#F5C242'
        ctx.beginPath()
        ctx.arc(c.x, y, 4.1, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#FFFDF5'
        ctx.beginPath()
        ctx.arc(c.x - 1.1, y - 1.1, 1.1, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  // Interactive tap on the land (ignores sky clicks)
  const handlePastureTap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const lx = ((e.clientX - rect.left) / rect.width) * LOGICAL_W
    const ly = ((e.clientY - rect.top) / rect.height) * LOGICAL_H
    const { u, v } = screenToField(lx, ly)
    if (u < 0.02 || u > 0.98 || v < 0.06 || v > 0.98) return

    soundEngine.playBaa()
    ripplesRef.current.push({ x: lx, y: ly, age: 0, maxAge: 0.7 })

    const sheep = sheepAgentsRef.current
    for (let i = 0; i < sheep.length; i++) {
      const a = sheep[i]
      const dist = Math.hypot(a.u - u, a.v - v)
      if (dist < 0.34) {
        const angle = Math.random() * Math.PI * 2
        const r = 0.03 + Math.random() * 0.08
        a.tu = Math.max(0.05, Math.min(0.95, u + Math.cos(angle) * r))
        a.tv = Math.max(0.16, Math.min(0.92, v + Math.sin(angle) * r))
        a.pauseTimer = 0
        a.munching = false
      }
    }
  }

  // Grounded miniature landmarks across the continuous rolling hills
  const barnAnchor = fieldToScreen(0.16, 0.07)
  const haystackAnchor = fieldToScreen(0.25, 0.12)
  const doghouseAnchor = fieldToScreen(0.09, 0.19)
  const orchardAnchor = fieldToScreen(0.49, 0.04)
  const windmillAnchor = fieldToScreen(0.83, 0.04)
  const pondAnchor = fieldToScreen(0.79, 0.62)
  const beehiveAnchor = fieldToScreen(0.91, 0.33)
  const wellAnchor = fieldToScreen(0.11, 0.54)
  const campfireAnchor = fieldToScreen(0.27, 0.8)

  const skyGradId = `sky-grad-${uid}`
  const meadowGradId = `meadow-grad-${uid}`
  const pondGradId = `pond-grad-${uid}`
  const moonMaskId = `moon-mask-${uid}`

  return (
    <div className="surface-card relative overflow-hidden p-0">
      {/* Full-Bleed Edge-to-Edge Sky + Rolling Land Stage */}
      <div className="relative w-full aspect-[16/9] select-none overflow-hidden">
        {/* Minimal Floating Top HUD Over the Sky */}
        <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 backdrop-blur-md text-xs font-semibold shadow-xs"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--bg-card) 82%, transparent)',
              borderColor: 'color-mix(in srgb, var(--border-card) 80%, transparent)',
            }}
          >
            <span className="relative flex h-2 w-2">
              {isGrazing && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2F8F63] opacity-70" />
              )}
              <span
                className="relative inline-flex rounded-full h-2 w-2"
                style={{
                  backgroundColor: isGrazing
                    ? '#2F8F63'
                    : isAlert
                      ? '#D95D4B'
                      : isBreak
                        ? '#3B82A6'
                        : '#9C958B',
                }}
              />
            </span>
            <span style={{ color: 'var(--text-primary)' }}>
              {isGrazing
                ? `Grazing · +${rates.effectiveCoinsPerMin}/min`
                : isAlert
                  ? 'Paused — overtime'
                  : isBreak
                    ? 'Resting during break'
                    : 'Meadow idle'}
            </span>
            {!isGrazing && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick()
                  onGoToFocus()
                }}
                className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#2F8F63] px-2.5 py-0.5 text-[11px] font-semibold text-white hover:brightness-105 cursor-pointer"
              >
                Focus
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <div
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-md tabular-nums shadow-xs"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-card) 82%, transparent)',
                borderColor: 'color-mix(in srgb, var(--border-card) 80%, transparent)',
                color: 'var(--text-primary)',
              }}
            >
              <span>{farm.sheep.length}</span>
              <span style={{ color: 'var(--text-muted)' }}>/ {capacity}</span>
              {farm.sheepdogs > 0 && (
                <span className="ml-1 pl-1.5 border-l text-[#3B82A6]" style={{ borderColor: 'var(--border-card)' }}>
                  {farm.sheepdogs} {farm.sheepdogs === 1 ? 'dog' : 'dogs'}
                </span>
              )}
            </div>

            <div
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur-md tabular-nums text-[#B47818] dark:text-[#F0C165] shadow-xs"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-card) 86%, transparent)',
                borderColor: 'color-mix(in srgb, #D4912A 40%, var(--border-card))',
              }}
            >
              <Coins className="w-3.5 h-3.5 text-[#D4912A]" />
              <span>{Math.floor(farm.coins)}</span>
            </div>
          </div>
        </div>

        {/* Continuous Landscape SVG (Sky -> Distant Hills -> Seamless Rolling Meadow) */}
        <svg
          viewBox={`0 0 ${LOGICAL_W} ${LOGICAL_H}`}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={skyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              {darkMode ? (
                <>
                  <stop offset="0%" stopColor="#0F1622" />
                  <stop offset="55%" stopColor="#162232" />
                  <stop offset="100%" stopColor="#20303B" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#CBE6F4" />
                  <stop offset="58%" stopColor="#E6F2EB" />
                  <stop offset="100%" stopColor="#FBF2DC" />
                </>
              )}
            </linearGradient>

            <linearGradient id={meadowGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              {darkMode ? (
                <>
                  <stop offset="0%" stopColor="#2C4733" />
                  <stop offset="52%" stopColor="#213828" />
                  <stop offset="100%" stopColor="#182A1F" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#96CC7E" />
                  <stop offset="50%" stopColor="#74B260" />
                  <stop offset="100%" stopColor="#5B984C" />
                </>
              )}
            </linearGradient>

            <linearGradient id={pondGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={darkMode ? '#4A89A8' : '#7CC7DF'} />
              <stop offset="100%" stopColor={darkMode ? '#274E66' : '#3B82A6'} />
            </linearGradient>

            <mask id={moonMaskId}>
              <rect x="700" y="25" width="96" height="96" fill="#FFFFFF" />
              <circle cx="757" cy="65" r="16" fill="#000000" />
            </mask>
          </defs>

          {/* 1. Full-Bleed Sky */}
          <rect x="0" y="0" width={LOGICAL_W} height="240" fill={`url(#${skyGradId})`} />

          {/* Day: Warm Minimal Sun + Soft Drifting Clouds */}
          {!darkMode && (
            <g>
              <motion.circle
                cx="748"
                cy="72"
                r="60"
                fill="#FFEFA8"
                opacity="0.16"
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: '748px 72px' }}
              />
              <circle cx="748" cy="72" r="34" fill="#FFF3C2" opacity="0.28" />
              <circle cx="748" cy="72" r="19" fill="#FFF4C7" />

              {/* 3 delicate minimalist translucent clouds */}
              <motion.g
                opacity="0.65"
                fill="#FFFFFF"
                animate={{ x: [0, 34, 0] }}
                transition={{ duration: 38, repeat: Infinity, ease: 'easeInOut' }}
              >
                <rect x="132" y="64" width="66" height="16" rx="8" />
                <circle cx="154" cy="64" r="11" />
                <circle cx="174" cy="61" r="13" />
              </motion.g>

              <motion.g
                opacity="0.55"
                fill="#FFFFFF"
                animate={{ x: [0, -28, 0] }}
                transition={{ duration: 44, repeat: Infinity, ease: 'easeInOut' }}
              >
                <rect x="448" y="48" width="76" height="15" rx="7.5" />
                <circle cx="476" cy="48" r="11" />
                <circle cx="497" cy="45" r="12" />
              </motion.g>

              <motion.g
                opacity="0.5"
                fill="#FFFFFF"
                animate={{ x: [0, 22, 0] }}
                transition={{ duration: 34, repeat: Infinity, ease: 'easeInOut' }}
              >
                <rect x="815" y="106" width="56" height="13" rx="6.5" />
                <circle cx="838" cy="106" r="9" />
              </motion.g>
            </g>
          )}

          {/* Night: Serene Crescent Moon + Twinkling Stars */}
          {darkMode && (
            <g>
              <circle cx="748" cy="72" r="46" fill="#F5EEDB" opacity="0.08" />
              <circle cx="748" cy="72" r="28" fill="#F5EEDB" opacity="0.12" />
              <circle cx="748" cy="72" r="17" fill="#F5EEDB" mask={`url(#${moonMaskId})`} />

              {STAR_COORDS.map((s, i) => (
                <motion.circle
                  key={i}
                  cx={s.x}
                  cy={s.y}
                  r={s.r}
                  fill="#F5F1E3"
                  animate={{ opacity: [0.22, 0.9, 0.22] }}
                  transition={{
                    duration: s.dur,
                    delay: s.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              ))}

              {/* 2 subtle 4-point star glints */}
              <motion.path
                d="M 276 58 Q 277.2 63 282 64 Q 277.2 65 276 70 Q 274.8 65 270 64 Q 274.8 63 276 58 Z"
                fill="#FFF8DF"
                animate={{ opacity: [0.35, 0.95, 0.35] }}
                transition={{ duration: 3.4, repeat: Infinity }}
              />
              <motion.path
                d="M 594 82 Q 595 86 599 87 Q 595 88 594 92 Q 593 88 589 87 Q 593 86 594 82 Z"
                fill="#FFF8DF"
                animate={{ opacity: [0.3, 0.85, 0.3] }}
                transition={{ duration: 4.1, delay: 1.1, repeat: Infinity }}
              />
            </g>
          )}

          {/* 2. Distant Misty Rolling Hills */}
          <path
            d="M 0 184 Q 170 144 350 176 T 700 162 Q 840 150 960 176 L 960 250 L 0 250 Z"
            fill={darkMode ? '#1C2C2A' : '#B6D3AE'}
          />
          <path
            d="M 0 198 Q 210 168 430 192 T 800 178 Q 890 172 960 190 L 960 260 L 0 260 Z"
            fill={darkMode ? '#172623' : '#9EC294'}
          />

          {/* 3. Continuous Sweeping Main Meadow (Edge-to-Edge) */}
          <path d={meadowPath} fill={`url(#${meadowGradId})`} />

          {/* Soft organic sunlit meadow swells */}
          <ellipse
            cx="280"
            cy="285"
            rx="270"
            ry="68"
            fill="#FFFFFF"
            opacity={darkMode ? 0.035 : 0.09}
          />
          <ellipse
            cx="710"
            cy="355"
            rx="260"
            ry="76"
            fill="#FFFFFF"
            opacity={darkMode ? 0.025 : 0.075}
          />
          <ellipse
            cx="430"
            cy="475"
            rx="380"
            ry="75"
            fill="#1D3319"
            opacity={darkMode ? 0.14 : 0.05}
          />

          {/* Graceful Winding Country Path from Barn across the Meadow */}
          <path
            d={`M ${barnAnchor.x + 12} ${barnAnchor.y + 18} C 260 290, 420 305, 515 390 S 660 495, 742 548`}
            fill="none"
            stroke={darkMode ? '#524938' : '#E7D5AE'}
            strokeWidth="13"
            strokeLinecap="round"
            opacity={darkMode ? 0.55 : 0.62}
          />
          {/* Subtle fork toward Pond */}
          <path
            d={`M 438 332 C 520 330, 620 350, ${pondAnchor.x - 36} ${pondAnchor.y - 2}`}
            fill="none"
            stroke={darkMode ? '#524938' : '#E7D5AE'}
            strokeWidth="8"
            strokeLinecap="round"
            opacity={darkMode ? 0.42 : 0.48}
          />

          {/* Delicate Minimalist Wooden Fence Along Upper Ridge */}
          <g opacity={darkMode ? 0.48 : 0.62}>
            {Array.from({ length: 24 }).map((_, i) => {
              const x = 18 + (i / 23) * (LOGICAL_W - 36)
              const y = ridgeY(x) + 1
              return (
                <rect
                  key={i}
                  x={x - 1.1}
                  y={y - 6}
                  width="2.2"
                  height="7"
                  rx="0.8"
                  fill={darkMode ? '#4B3E31' : '#8C623E'}
                />
              )
            })}
            <path
              d={`M 18 ${ridgeY(18) - 3} ${Array.from({ length: 23 })
                .map((_, i) => {
                  const x = 18 + ((i + 1) / 23) * (LOGICAL_W - 36)
                  return `L ${x.toFixed(1)} ${(ridgeY(x) - 3).toFixed(1)}`
                })
                .join(' ')}`}
              fill="none"
              stroke={darkMode ? '#5B4B3B' : '#A3764D'}
              strokeWidth="1.4"
            />
          </g>

          {/* ==================== MINIATURE DECOR: WILDFLOWERS ==================== */}
          {farm.decor.includes('flowerbed') && (
            <g>
              {Array.from({ length: 32 }).map((_, i) => {
                const u = 0.06 + seededRand(i * 41.3 + 3) * 0.88
                const v = 0.18 + seededRand(i * 19.7 + 11) * 0.72
                const p = fieldToScreen(u, v)
                const colors = ['#FFF8DC', '#F4C6C0', '#E2D4F5', '#FFE58F']
                return (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r={1.4 + (i % 2) * 0.6}
                    fill={colors[i % colors.length]}
                    opacity={darkMode ? 0.68 : 0.88}
                  />
                )
              })}
            </g>
          )}

          {/* ==================== MINIATURE INFRASTRUCTURE: CLOVER POND ==================== */}
          {hasPond && (
            <g transform={`translate(${pondAnchor.x}, ${pondAnchor.y})`}>
              <ellipse cx="0" cy="2" rx="54" ry="22" fill={darkMode ? '#463F33' : '#DFC996'} opacity="0.82" />
              <ellipse cx="0" cy="1" rx="48" ry="18.5" fill={`url(#${pondGradId})`} />
              <motion.ellipse
                cx="-6"
                cy="0"
                rx="16"
                ry="6"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.1"
                animate={{ scale: [0.5, 1.4], opacity: [0.55, 0] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeOut' }}
              />
              <circle cx="19" cy="-2" r="4.5" fill={darkMode ? '#356947' : '#4D9B5A'} />
              <circle cx="27" cy="4" r="3.2" fill={darkMode ? '#418057' : '#63B86E'} />
            </g>
          )}

          {/* ==================== MINIATURE RED STUDY BARN (Upper-Left Ridge) ==================== */}
          <g transform={`translate(${barnAnchor.x}, ${barnAnchor.y})`}>
            <ellipse cx="4" cy="14" rx="40" ry="10" fill="#141F12" opacity={darkMode ? 0.34 : 0.16} />

            {/* Silo at Barn Lv.2+ */}
            {barnLv >= 2 && (
              <g transform="translate(-30, -8)">
                <rect x="-8.5" y="-18" width="17" height="30" rx="2" fill={darkMode ? '#B5AFA4' : '#F0EDE6'} />
                <rect x="0" y="-18" width="8.5" height="30" fill={darkMode ? '#938E84' : '#DED9CE'} />
                <path d="M-9.5 -17 C-9.5 -27 9.5 -27 9.5 -17 Z" fill={darkMode ? '#9A3D34' : '#C94E40'} />
              </g>
            )}

            {/* Barn Walls */}
            <polygon points="-24,-10 3,2 3,22 -24,11" fill={darkMode ? '#9E3E34' : '#C94E40'} />
            <polygon points="3,2 28,-10 28,11 3,22" fill={darkMode ? '#7F3028' : '#A63B2F'} />
            <polygon points="9,5 22,-1 22,13 9,19" fill={darkMode ? '#59201A' : '#78271E'} stroke={darkMode ? '#D8D1C5' : '#FFFDF8'} strokeWidth="1.2" />
            <line x1="9" y1="5" x2="22" y2="13" stroke={darkMode ? '#D8D1C5' : '#FFFDF8'} strokeWidth="1" />
            <line x1="22" y1="-1" x2="9" y2="19" stroke={darkMode ? '#D8D1C5' : '#FFFDF8'} strokeWidth="1" />
            {/* Cozy Glowing Barn Loft Window at Night */}
            <polygon
              points="-14,-3 -5,1 -5,9 -14,5"
              fill={darkMode ? '#F6D372' : '#2D302E'}
              stroke={darkMode ? '#FFF4C7' : '#FFFDF8'}
              strokeWidth="1"
            />
            {darkMode && (
              <circle cx="-9.5" cy="3" r="14" fill="#F6D372" opacity="0.16" />
            )}

            {/* Roof */}
            <polygon points="-28,-9 3,5 3,-21 -14,-25" fill={darkMode ? '#332822' : '#523C30'} />
            <polygon points="3,5 33,-9 16,-25 3,-21" fill={darkMode ? '#241C18' : '#3B2A21'} />
            <polyline
              points="-28,-9 -14,-25 3,-21 16,-25 33,-9"
              fill="none"
              stroke={darkMode ? '#CFC8BC' : '#FFFDF8'}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {barnLv >= 3 && (
              <g transform="translate(3, -26)">
                <rect x="-4" y="-4" width="8" height="7" fill={darkMode ? '#D8D1C5' : '#FFFDF8'} />
                <polygon points="-5.5,-4 0,-9 5.5,-4" fill={darkMode ? '#9E3E34' : '#C94E40'} />
              </g>
            )}

            {/* Subtle Level Tag */}
            <g transform={`translate(3, ${barnLv >= 3 ? -43 : -34})`}>
              <rect x="-18" y="-7" width="36" height="13" rx="6.5" fill="#22201D" opacity="0.7" />
              <text x="0" y="2.8" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="700">
                Lv.{barnLv}
              </text>
            </g>
          </g>

          {/* ==================== MINIATURE APPLE ORCHARD GROVE ==================== */}
          {farm.decor.includes('orchard') && (
            <g transform={`translate(${orchardAnchor.x}, ${orchardAnchor.y})`}>
              {[
                { dx: -28, dy: 4, s: 0.92 },
                { dx: -6, dy: -4, s: 1.08 },
                { dx: 18, dy: 2, s: 0.95 },
                { dx: 7, dy: 14, s: 0.85 },
                { dx: -16, dy: 15, s: 0.82 },
              ].map((t, i) => (
                <g key={i} transform={`translate(${t.dx}, ${t.dy}) scale(${t.s})`}>
                  <ellipse cx="2" cy="8" rx="9" ry="3.5" fill="#141F12" opacity={darkMode ? 0.3 : 0.16} />
                  <rect x="-1.5" y="-5" width="3" height="12" rx="1" fill={darkMode ? '#523C2B' : '#7C5638'} />
                  <circle cx="0" cy="-10" r="8.5" fill={darkMode ? '#2C4F35' : '#4D9448'} />
                  <circle cx="-2.5" cy="-12" r="5" fill={darkMode ? '#3A6644' : '#65B05A'} opacity="0.85" />
                  <circle cx="3" cy="-8" r="1.4" fill="#D95D4B" />
                  <circle cx="-3" cy="-9" r="1.4" fill="#D95D4B" />
                </g>
              ))}
            </g>
          )}

          {/* ==================== MINIATURE GOLDEN HAYSTACKS ==================== */}
          {hasHaystack && (
            <g transform={`translate(${haystackAnchor.x}, ${haystackAnchor.y})`}>
              <ellipse cx="0" cy="8" rx="18" ry="5" fill="#141F12" opacity="0.16" />
              <polygon points="-13,2 0,8 0,0 -13,-6" fill={darkMode ? '#B48D34' : '#E3B341'} />
              <polygon points="0,8 13,2 13,-6 0,0" fill={darkMode ? '#927024' : '#C49228'} />
              <polygon points="-13,-6 0,-12 13,-6 0,0" fill={darkMode ? '#CC9E42' : '#F5D376'} />
              {(farm.upgrades.haystack ?? 0) >= 2 && (
                <g transform="translate(14, 6) scale(0.75)">
                  <polygon points="-12,2 0,8 0,0 -12,-6" fill={darkMode ? '#B48D34' : '#E3B341'} />
                  <polygon points="0,8 12,2 12,-6 0,0" fill={darkMode ? '#927024' : '#C49228'} />
                  <polygon points="-12,-6 0,-12 12,-6 0,0" fill={darkMode ? '#CC9E42' : '#F5D376'} />
                </g>
              )}
            </g>
          )}

          {/* ==================== MINIATURE SPINNING WINDMILL (Right Ridge) ==================== */}
          {hasWindmill && (
            <g transform={`translate(${windmillAnchor.x}, ${windmillAnchor.y})`}>
              <ellipse cx="2" cy="12" rx="19" ry="6" fill="#141F12" opacity={darkMode ? 0.34 : 0.16} />
              <polygon points="-10,10 -6,-26 0,-23 0,13" fill={darkMode ? '#C2BCB2' : '#F4F1EA'} />
              <polygon points="0,13 0,-23 6,-26 10,10" fill={darkMode ? '#A29C92' : '#DDD7CB'} />
              <path d="M-8 -25 C-8 -35 8 -35 8 -25 Z" fill={darkMode ? '#9E3E34' : '#C94E40'} />
              <motion.g
                transform="translate(0, -21)"
                animate={{ rotate: 360 }}
                transition={{
                  duration: isGrazing
                    ? Math.max(2.2, 6 - (farm.upgrades.windmill ?? 1) * 0.6)
                    : 13,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              >
                {[0, 90, 180, 270].map((deg) => (
                  <g key={deg} transform={`rotate(${deg})`}>
                    <rect x="-1.2" y="-26" width="2.4" height="26" fill={darkMode ? '#523C2B' : '#7D5838'} />
                    <rect x="1.2" y="-24" width="6.5" height="17" rx="1" fill={darkMode ? '#DDD7CB' : '#FFFDF6'} stroke="#C9B796" strokeWidth="0.8" />
                  </g>
                ))}
                <circle cx="0" cy="0" r="3" fill={darkMode ? '#9E3E34' : '#C94E40'} />
              </motion.g>
            </g>
          )}

          {/* ==================== MINIATURE DOGHOUSE ==================== */}
          {farm.sheepdogs > 0 && (
            <g transform={`translate(${doghouseAnchor.x}, ${doghouseAnchor.y})`}>
              <ellipse cx="1" cy="7" rx="11" ry="4" fill="#141F12" opacity="0.16" />
              <polygon points="-7,-2 1,2.5 1,8 -7,3.5" fill={darkMode ? '#9A7248' : '#CE9960'} />
              <polygon points="1,2.5 8,-2 8,3.5 1,8" fill={darkMode ? '#7A5936' : '#B07D48'} />
              <polygon points="-9,-1 1,4 1,-6 -4,-8" fill="#3B82A6" />
              <polygon points="1,4 10,-1 5,-8 1,-6" fill="#2E6B8A" />
            </g>
          )}

          {/* ==================== MINIATURE BEEHIVES ==================== */}
          {farm.decor.includes('beehives') && (
            <g transform={`translate(${beehiveAnchor.x}, ${beehiveAnchor.y})`}>
              <ellipse cx="0" cy="7" rx="12" ry="4" fill="#141F12" opacity="0.16" />
              <rect x="-8" y="-6" width="12" height="11" rx="2" fill={darkMode ? '#B88B30' : '#E5A93B'} />
              <rect x="3" y="-3" width="9" height="8" rx="1.5" fill={darkMode ? '#9E7524' : '#D4912A'} />
              <motion.circle
                r="1.4"
                fill="#22201D"
                animate={{ cx: [-10, 10, -10], cy: [-10, -14, -10] }}
                transition={{ duration: 2.6, repeat: Infinity }}
              />
            </g>
          )}

          {/* ==================== MINIATURE STONE WELL ==================== */}
          {farm.decor.includes('well') && (
            <g transform={`translate(${wellAnchor.x}, ${wellAnchor.y})`}>
              <ellipse cx="0" cy="7" rx="12" ry="4.5" fill="#141F12" opacity="0.18" />
              <rect x="-9" y="-2" width="18" height="7" fill={darkMode ? '#6F6B64' : '#A09A91'} />
              <ellipse cx="0" cy="-2" rx="9" ry="4" fill={darkMode ? '#2D5F7A' : '#3B82A6'} />
              <rect x="-7" y="-14" width="2" height="12" fill={darkMode ? '#523C2B' : '#7D5838'} />
              <rect x="5" y="-14" width="2" height="12" fill={darkMode ? '#523C2B' : '#7D5838'} />
              <polygon points="-11,-13 0,-20 11,-13" fill={darkMode ? '#9E3E34' : '#C94E40'} />
            </g>
          )}

          {/* ==================== MINIATURE CAMPFIRE ==================== */}
          {farm.decor.includes('campfire') && (
            <g transform={`translate(${campfireAnchor.x}, ${campfireAnchor.y})`}>
              {darkMode && (
                <motion.ellipse
                  cx="0"
                  cy="0"
                  rx="36"
                  ry="16"
                  fill="#F0B347"
                  animate={{ opacity: [0.16, 0.28, 0.16] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              )}
              <ellipse cx="0" cy="3" rx="9" ry="3.8" fill="#544E46" />
              <motion.path
                d="M-3.5 2 Q0 -9 3.5 2 Z"
                fill="#E06D3E"
                animate={{ scaleY: [0.85, 1.2, 0.9] }}
                transition={{ duration: 0.45, repeat: Infinity }}
                style={{ transformOrigin: '0px 2px' }}
              />
              <motion.path
                d="M-1.8 2 Q0 -5 1.8 2 Z"
                fill="#F5D376"
                animate={{ scaleY: [1.1, 0.8, 1.1] }}
                transition={{ duration: 0.38, repeat: Infinity }}
                style={{ transformOrigin: '0px 2px' }}
              />
            </g>
          )}
        </svg>

        {/* High-DPI 60fps Canvas Living Herd Layer */}
        <canvas
          ref={canvasRef}
          onClick={handlePastureTap}
          className="absolute inset-0 w-full h-full cursor-pointer"
          role="img"
          aria-label="Continuous rolling pasture meadow beneath the sky showing your grazing sheep flock"
        />

        {/* Discreet Floating Caption Over Lower Meadow */}
        <div
          className="absolute bottom-2.5 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium pointer-events-none"
          style={{
            color: darkMode ? 'rgba(244, 241, 234, 0.72)' : 'rgba(255, 253, 248, 0.92)',
            textShadow: '0 1px 2px rgba(20, 30, 18, 0.32)',
          }}
        >
          <span>Tap anywhere on the meadow to call nearby sheep</span>
          <span>
            Session harvest bonus:{' '}
            <strong className="font-semibold">+{rates.completionBonusBase} coins</strong>
          </span>
        </div>
      </div>
    </div>
  )
}
