/**
 * Snow for the Focus page. Flakes fall on a canvas laid over the page and pile
 * up on every element marked with `data-snow="<kind>"`, following its corners.
 *
 * Mouse play: moving scatters flakes and brushes piles away, pressing a button
 * shakes it clean, and holding the mouse on empty space rolls a snowball.
 */

const COLUMN = 3 // px of width per pile column
const FLAKE_AREA = 13000 // px² of window per flake
const POINTER_REACH = 95
const BRUSH_RADIUS = 20
const MAX_POWDER = 260
const MAX_BALL_RADIUS = 21

/** How deep snow gets on each kind of surface, in px. */
const DEPTH = {
  card: 15,
  ring: 13,
  dial: 8,
  start: 8,
  button: 6,
  pill: 5,
  bubble: 6,
  nav: 7,
  ground: 30,
}
type SurfaceKind = keyof typeof DEPTH

const THEMES = {
  light: { flake: '156, 186, 214', pile: '#E7F0F8', edge: '#BFD2E3', ballShade: '#CADBEA' },
  dark: { flake: '255, 255, 255', pile: '#DCE6F0', edge: '#F6FAFD', ballShade: '#B4C4D4' },
}

interface Surface {
  key: string
  kind: SurfaceKind
  element: Element | null // null for the ground
  fadesWith: Element | null
  x: number
  y: number
  width: number
  radius: number
  opacity: number
  /** Per column: how far the surface itself curves down, how much fits, how much is there. */
  base: Float32Array
  limit: Float32Array
  snow: Float32Array
}

interface Flake {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  phase: number
  sway: number
  /** Falls behind the card and lands on top of it, instead of drifting in front. */
  behind: boolean
  crystal: boolean
}

interface Powder {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  life: number
}

interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
}

export interface SnowOptions {
  /** The Focus page, or the full-screen view when that is open. */
  scope: HTMLElement | null
  fullScreen: boolean
  dark: boolean
  /** Dims the flakes in front of the card while the user is deep in focus. */
  calm: boolean
  /** Zoom of the page content, so snow grows with it. */
  scale: number
}

/** What had piled up when the page was left, so coming back does not start over. */
const remembered = new Map<string, Float32Array>()
let rememberedAt = 0

const random = (min: number, max: number) => min + Math.random() * (max - min)
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

function resample(from: Float32Array, length: number): Float32Array {
  const to = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    to[i] = from[Math.min(from.length - 1, Math.floor((i / length) * from.length))] ?? 0
  }
  return to
}

export function createSnow(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const options: SnowOptions = {
    scope: null,
    fullScreen: false,
    dark: false,
    calm: false,
    scale: 1,
  }

  let width = 0
  let height = 0
  let time = 0
  let lastFrame = 0
  let nextScan = 0
  let frameId = 0
  let calmness = 0

  let surfaces: Surface[] = []
  let powder: Powder[] = []
  let balls: Ball[] = []
  let held: Ball | null = null
  const flakes: Flake[] = []
  const pointer = { x: -999, y: -999, vx: 0, vy: 0, at: 0 }

  /* ---------- Surfaces ---------- */

  function shape(s: Surface, count: number) {
    const depth = DEPTH[s.kind] * options.scale
    const seed = s.key.length * 1.7 + s.key.charCodeAt(s.key.length - 1)
    s.base = new Float32Array(count)
    s.limit = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const cx = (i + 0.5) * COLUMN
      const r = s.radius
      const past = Math.max(r - cx, cx - (s.width - r), 0)
      const rise = Math.sqrt(Math.max(1, r * r - past * past))
      const slope = past / rise
      s.base[i] = past > 0 ? r - rise : 0

      // Snow slides off steep parts, thins out at the ends and is never quite even
      const steep = clamp(1 - (slope / 1.2) ** 2, 0, 1)
      const toEdge = s.element ? clamp(Math.min(cx, s.width - cx) / (depth * 1.4), 0, 1) : 1
      const lumps =
        0.8 + 0.13 * Math.sin(cx * 0.021 + seed) + 0.07 * Math.sin(cx * 0.057 + seed * 2)
      const fits = depth * steep * Math.sqrt(toEdge) * lumps
      s.limit[i] = fits < 1.2 ? 0 : fits
    }
  }

  function place(s: Surface, x: number, y: number, w: number, radius: number) {
    s.x = x
    s.y = y
    const count = Math.max(1, Math.ceil(w / COLUMN))
    const changed = count !== s.base.length || Math.abs(radius - s.radius) > 1
    s.width = w
    s.radius = radius
    if (!changed) return
    if (s.snow.length !== count) s.snow = resample(s.snow, count)
    shape(s, count)
  }

  function addSurface(kind: SurfaceKind, key: string, element: Element | null) {
    const surface: Surface = {
      key,
      kind,
      element,
      fadesWith: element?.closest('.quiet-fade') ?? null,
      x: 0,
      y: 0,
      width: 0,
      radius: 0,
      opacity: 1,
      base: new Float32Array(0),
      limit: new Float32Array(0),
      snow: remembered.get(key) ?? new Float32Array(1),
    }
    surfaces.push(surface)
    measure(surface)
    // First visit gets a light dusting; later ones, what fell in the meantime
    const seconds = remembered.has(key) ? (Date.now() - rememberedAt) / 1000 : 25
    pileUp(surface, seconds)
    remembered.delete(key)
  }

  function measure(s: Surface) {
    if (!s.element) {
      const scroller = options.fullScreen ? options.scope : document.scrollingElement
      const bottom = scroller ? scroller.scrollHeight - scroller.scrollTop : height
      place(s, 0, Math.max(height, bottom), width, 0)
      return
    }
    const rect = s.element.getBoundingClientRect()
    const style = getComputedStyle(s.element)
    const radius = parseFloat(style.borderTopLeftRadius) || 0
    place(
      s,
      rect.left,
      rect.top,
      rect.width,
      Math.min(radius * options.scale, rect.width / 2, rect.height / 2)
    )
    s.opacity = Number(style.opacity)
    if (s.fadesWith && s.fadesWith !== s.element) {
      s.opacity *= Number(getComputedStyle(s.fadesWith).opacity)
    }
  }

  /** Picks up elements that appeared, and drops the snow of those that went away. */
  function scan() {
    const found = new Set<Element>(options.scope?.querySelectorAll('[data-snow]') ?? [])
    const nav = options.fullScreen ? null : document.querySelector('[data-snow="nav"]')
    if (nav) found.add(nav)
    for (const el of found) if (!(el as HTMLElement).offsetParent && el !== nav) found.delete(el)

    surfaces = surfaces.filter((s) => {
      if (!s.element || found.has(s.element)) return true
      shake(s, 1)
      return false
    })

    const known = new Set(surfaces.map((s) => s.element))
    const counts: Record<string, number> = {}
    for (const el of found) {
      const kind = (el.getAttribute('data-snow') ?? '') as SurfaceKind
      if (!(kind in DEPTH)) continue
      counts[kind] = (counts[kind] ?? 0) + 1
      if (!known.has(el)) addSurface(kind, `${kind}-${counts[kind]}`, el)
    }
    if (!known.has(null)) addSurface('ground', 'ground', null)
  }

  /** Skips ahead: how deep the snow would be after this many seconds undisturbed. */
  function pileUp(s: Surface, seconds: number) {
    const share = 1 - Math.exp(-seconds / 240)
    for (let i = 0; i < s.snow.length; i++) {
      s.snow[i] += Math.max(0, s.limit[i] * 0.9 - s.snow[i]) * share
    }
  }

  function columnAt(s: Surface, x: number): number {
    const i = Math.floor((x - s.x) / COLUMN)
    return i >= 0 && i < s.snow.length ? i : -1
  }

  function topAt(s: Surface, i: number): number {
    return s.y + s.base[i] - s.snow[i]
  }

  function drop(s: Surface, center: number, amount: number, reach = 2, overfill = 1) {
    for (let k = -reach; k <= reach; k++) {
      const i = center + k
      if (i < 0 || i >= s.snow.length) continue
      const limit = s.limit[i] * overfill
      if (limit < 0.3) continue
      const share = 1 - (k / (reach + 1)) ** 2
      s.snow[i] += amount * share * Math.max(0, 1 - s.snow[i] / limit)
    }
  }

  /** Snow slumps into soft mounds instead of standing in spikes. */
  function settle(s: Surface, dt: number) {
    const steepest = COLUMN * 0.26
    const { snow, base, limit } = s
    for (let i = 0; i < snow.length; i++) {
      if (snow[i] > limit[i]) snow[i] += (limit[i] - snow[i]) * Math.min(1, dt * 0.8)
      if (i === snow.length - 1) break
      // Mostly even thickness, so round clocks wear a cap instead of a single peak
      const lean = snow[i] - snow[i + 1] - 0.2 * (base[i] - base[i + 1])
      const extra = Math.abs(lean) - steepest
      if (extra <= 0) continue
      const from = lean > 0 ? i : i + 1
      const to = lean > 0 ? i + 1 : i
      const moved = Math.min(snow[from], extra * 0.25)
      snow[from] -= moved
      if (limit[to] > 0) snow[to] += moved // else it slid off the end
    }
  }

  /* ---------- Loose snow ---------- */

  function puff(x: number, y: number, vx: number, vy: number) {
    if (powder.length >= MAX_POWDER) return
    powder.push({ x, y, vx, vy, size: random(0.8, 2.4) * options.scale, life: random(1.6, 3.2) })
  }

  function shake(s: Surface, share: number) {
    let total = 0
    for (const h of s.snow) total += h
    const pieces = Math.min(46, total / 14)
    for (let n = 0; n < pieces; n++) {
      const i = Math.floor(Math.random() * s.snow.length)
      if (s.snow[i] < 0.5) continue
      puff(s.x + i * COLUMN, topAt(s, i), random(-70, 70), random(-110, -10))
    }
    for (let i = 0; i < s.snow.length; i++) s.snow[i] *= 1 - share
  }

  /** Clears piles under the pointer. Returns how much snow came loose. */
  function brush(x: number, y: number): number {
    const reach = BRUSH_RADIUS * Math.sqrt(options.scale)
    let loose = 0
    for (const s of surfaces) {
      if (s.opacity < 0.5 || x < s.x - reach || x > s.x + s.width + reach) continue
      const center = Math.floor((x - s.x) / COLUMN)
      const cols = Math.ceil(reach / COLUMN)
      for (let i = Math.max(0, center - cols); i <= center + cols && i < s.snow.length; i++) {
        if (s.snow[i] < 0.2) continue
        const top = topAt(s, i)
        if (y < top - reach || y > s.y + s.base[i] + reach * 0.6) continue
        const taken = s.snow[i] * 0.7 * (1 - Math.abs(i - center) / (cols + 1))
        s.snow[i] -= taken
        loose += taken
        if (!held && Math.random() < taken * 0.14) {
          puff(
            s.x + i * COLUMN,
            top,
            pointer.vx * random(0.1, 0.35) + random(-35, 35),
            pointer.vy * 0.15 + random(-120, -30)
          )
        }
      }
    }
    return loose
  }

  function burst(ball: Ball) {
    const pieces = 8 + ball.radius * 1.6
    for (let n = 0; n < pieces; n++) {
      const angle = Math.random() * Math.PI * 2
      const speed = random(30, 90 + ball.radius * 7)
      puff(
        ball.x + Math.cos(angle) * ball.radius * 0.6,
        ball.y + Math.sin(angle) * ball.radius * 0.6,
        Math.cos(angle) * speed + ball.vx * 0.18,
        Math.sin(angle) * speed - 60
      )
    }
  }

  /** The surface something fell onto this frame, if any. */
  function hit(x: number, before: number, after: number, accepts: (s: Surface) => boolean) {
    for (const s of surfaces) {
      const i = columnAt(s, x)
      if (i < 0 || s.opacity < 0.5 || s.limit[i] < 0.3) continue
      const top = topAt(s, i)
      if (before <= top && after >= top && accepts(s)) return { surface: s, column: i }
    }
    return null
  }

  /* ---------- Falling ---------- */

  function resetFlake(f: Flake, anywhere: boolean) {
    const near = Math.random()
    f.crystal = near > 0.9
    f.size = (f.crystal ? random(3.8, 5.4) : 1.1 + near * 2.2) * Math.sqrt(options.scale)
    f.x = random(-40, width + 40)
    f.y = anywhere ? random(0, height) : random(-60, -8)
    f.vx = 0
    f.vy = 24 + f.size * 9
    f.phase = random(0, Math.PI * 2)
    f.sway = random(0.5, 1.3)
    f.behind = !options.fullScreen && Math.random() < 0.68
  }

  function stepFlakes(dt: number) {
    const wanted = Math.round(clamp((width * height) / FLAKE_AREA, 26, 150))
    while (flakes.length < wanted) {
      const flake = {} as Flake
      resetFlake(flake, true)
      flakes.push(flake)
    }
    if (flakes.length > wanted) flakes.length = wanted

    const breeze = Math.sin(time * 0.11) * 9 + Math.sin(time * 0.037) * 7
    const pointerSpeed = Math.hypot(pointer.vx, pointer.vy)
    const reach = POINTER_REACH * Math.sqrt(options.scale)

    for (const f of flakes) {
      const dx = f.x - pointer.x
      const dy = f.y - pointer.y
      const distance = Math.hypot(dx, dy)
      if (distance < reach && pointerSpeed > 8) {
        // Carried along by the pointer, and pushed out of its way
        const pull = (1 - distance / reach) ** 2 * dt
        const push = Math.min(pointerSpeed, 900) * 2.4
        f.vx += (pointer.vx * 4 + (dx / (distance || 1)) * push) * pull
        f.vy += (pointer.vy * 4 + (dy / (distance || 1)) * push) * pull
      }

      const ease = Math.min(1, dt * 1.6)
      f.vx += (breeze + Math.sin(f.phase + time * f.sway) * 12 - f.vx) * ease
      f.vy += (24 + f.size * 9 - f.vy) * ease

      const before = f.y
      f.x += f.vx * dt
      f.y += f.vy * dt

      const landed = hit(f.x, before, f.y, (s) => {
        if (s.kind === 'ground' || s.kind === 'nav') return true
        if (f.behind) return s.kind === 'card'
        // Some drift past, so lower surfaces get their share
        return s.kind !== 'card' && Math.random() < 0.7
      })
      if (landed) drop(landed.surface, landed.column, f.size * 0.8, 4)
      if (landed || f.y > height + 20 || f.x < -80 || f.x > width + 80) resetFlake(f, false)
    }
  }

  function stepPowder(dt: number) {
    powder = powder.filter((p) => {
      p.life -= dt
      p.vy += 190 * dt
      p.vx *= 1 - Math.min(1, dt * 1.8)
      p.vy *= 1 - Math.min(1, dt * 1.1)
      const before = p.y
      p.x += p.vx * dt
      p.y += p.vy * dt
      const landed = p.vy > 0 && hit(p.x, before, p.y, () => true)
      if (landed) drop(landed.surface, landed.column, p.size * 0.7, 1)
      return !landed && p.life > 0 && p.y < height + 10
    })
  }

  function stepBalls(dt: number) {
    if (held) {
      held.radius += (MAX_BALL_RADIUS * options.scale - held.radius) * dt * 0.7
      held.x += (pointer.x - held.x) * Math.min(1, dt * 22)
      held.y += (pointer.y - held.y) * Math.min(1, dt * 22)
    }

    const target = options.scope?.querySelector<HTMLElement>('[data-snow-target]')
    const box = target?.getBoundingClientRect()
    balls = balls.filter((b) => {
      b.vy += 1100 * dt
      const before = b.y + b.radius * 0.6
      b.x += b.vx * dt
      b.y += b.vy * dt

      if (
        target &&
        box &&
        Math.abs(b.x - (box.left + box.width / 2)) < box.width * 0.3 &&
        Math.abs(b.y - (box.top + box.height / 2)) < box.height * 0.3
      ) {
        burst(b)
        target.click()
        return false
      }

      const landed = b.vy > 0 && hit(b.x, before, b.y + b.radius * 0.6, () => true)
      if (landed) {
        burst(b)
        const reach = Math.ceil((b.radius * 1.5) / COLUMN)
        drop(landed.surface, landed.column, b.radius * 0.9, reach, 1.7)
        return false
      }
      return b.y < height + 60 && b.x > -60 && b.x < width + 60
    })
  }

  /* ---------- Drawing ---------- */

  function drawPile(s: Surface, theme: (typeof THEMES)['light']) {
    const { snow, base } = s
    if (s.opacity < 0.02 || s.y - 60 > height) return
    const columnX = (i: number) => s.x + (i + 0.5) * COLUMN

    const pile = new Path2D()
    const edge = new Path2D()
    // Each stretch of snow is its own shape; brushed-off gaps stay empty
    for (let start = 0; start < snow.length; start++) {
      if (snow[start] < 0.4) continue
      let end = start
      while (end + 1 < snow.length && snow[end + 1] >= 0.4) end++

      const left = Math.max(s.x, columnX(start) - COLUMN)
      const right = Math.min(s.x + s.width, columnX(end) + COLUMN)
      pile.moveTo(left, s.y + base[start])
      edge.moveTo(columnX(start), topAt(s, start))
      for (let i = start; i < end; i++) {
        const middleX = columnX(i) + COLUMN / 2
        const middleY = (topAt(s, i) + topAt(s, i + 1)) / 2
        pile.quadraticCurveTo(columnX(i), topAt(s, i), middleX, middleY)
        edge.quadraticCurveTo(columnX(i), topAt(s, i), middleX, middleY)
      }
      pile.quadraticCurveTo(columnX(end), topAt(s, end), right, s.y + base[end])
      for (let i = end; i >= start; i--) {
        // A hair of overlap, so no gap shows between the snow and what it lies on
        pile.lineTo(columnX(i), s.y + base[i] + Math.min(1.5, snow[i]))
      }
      pile.closePath()
      start = end
    }

    ctx.globalAlpha = s.opacity
    ctx.fillStyle = theme.pile
    ctx.fill(pile)
    ctx.strokeStyle = theme.edge
    ctx.lineWidth = 1
    ctx.stroke(edge)
    ctx.globalAlpha = 1
  }

  function drawCrystal(f: Flake) {
    ctx.beginPath()
    for (let arm = 0; arm < 3; arm++) {
      const angle = f.phase + time * 0.25 * f.sway + (arm * Math.PI) / 3
      const cx = Math.cos(angle) * f.size
      const cy = Math.sin(angle) * f.size
      ctx.moveTo(f.x - cx, f.y - cy)
      ctx.lineTo(f.x + cx, f.y + cy)
    }
    ctx.stroke()
  }

  function drawBall(b: Ball, theme: (typeof THEMES)['light']) {
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2)
    const shade = ctx.createRadialGradient(
      b.x - b.radius * 0.35,
      b.y - b.radius * 0.4,
      b.radius * 0.1,
      b.x,
      b.y,
      b.radius
    )
    shade.addColorStop(0, '#FFFFFF')
    shade.addColorStop(1, theme.ballShade)
    ctx.fillStyle = shade
    ctx.fill()
    ctx.strokeStyle = theme.edge
    ctx.lineWidth = 1
    ctx.stroke()
  }

  function draw() {
    const theme = options.dark ? THEMES.dark : THEMES.light
    const card = surfaces.find((s) => s.kind === 'card')
    const cardBox = card?.element?.getBoundingClientRect()
    ctx.clearRect(0, 0, width, height)

    ctx.lineWidth = 1
    ctx.lineCap = 'round'
    for (const f of flakes) {
      if (
        f.behind &&
        cardBox &&
        f.x > cardBox.left &&
        f.x < cardBox.right &&
        f.y > cardBox.top &&
        f.y < cardBox.bottom
      ) {
        continue
      }
      const alpha = clamp(0.3 + f.size * 0.16, 0, 0.85) * (f.behind ? 1 : 0.8 - calmness * 0.4)
      ctx.fillStyle = ctx.strokeStyle = `rgba(${theme.flake}, ${alpha})`
      if (f.crystal) {
        drawCrystal(f)
      } else {
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    for (const s of surfaces) drawPile(s, theme)

    for (const p of powder) {
      ctx.fillStyle = `rgba(${theme.flake}, ${clamp(p.life, 0, 0.9)})`
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
      ctx.fill()
    }
    for (const b of balls) drawBall(b, theme)
    if (held) drawBall(held, theme)
  }

  /* ---------- Loop ---------- */

  function resize() {
    if (canvas.clientWidth === width && canvas.clientHeight === height) return
    width = canvas.clientWidth
    height = canvas.clientHeight
    const density = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(width * density)
    canvas.height = Math.round(height * density)
    ctx.setTransform(density, 0, 0, density, 0, 0)
  }

  function frame(now: number) {
    frameId = requestAnimationFrame(frame)
    const elapsed = lastFrame ? (now - lastFrame) / 1000 : 0
    if (lastFrame && elapsed < 0.012) return // 60 to 80 frames a second is plenty

    resize()
    if (width === 0 || height === 0) return
    if (now >= nextScan) {
      nextScan = now + 250
      scan()
    }
    for (const s of surfaces) measure(s)
    // The tab was hidden: it kept snowing
    if (elapsed > 2) for (const s of surfaces) pileUp(s, elapsed)

    const dt = Math.min(elapsed, 0.05)
    time += dt
    calmness += ((options.calm ? 1 : 0) - calmness) * Math.min(1, dt * 1.5)
    const fade = Math.exp(-dt * 7)
    pointer.vx *= fade
    pointer.vy *= fade

    stepFlakes(dt)
    stepPowder(dt)
    stepBalls(dt)
    for (const s of surfaces) settle(s, dt)
    draw()
    lastFrame = now
  }

  /* ---------- Pointer ---------- */

  function release() {
    document.documentElement.classList.remove('rolling-snow')
    if (!held) return
    held.vx = clamp(pointer.vx * 0.9, -1500, 1500)
    held.vy = clamp(pointer.vy * 0.9, -1300, 1300)
    balls.push(held)
    held = null
  }

  function onMove(e: PointerEvent) {
    if (!e.isPrimary) return
    const seconds = Math.max(0.004, (e.timeStamp - pointer.at) / 1000)
    const dx = e.clientX - pointer.x
    const dy = e.clientY - pointer.y
    const isFresh = seconds > 0.25 // the first move after a rest says nothing about speed
    if (!isFresh) {
      pointer.vx += (dx / seconds - pointer.vx) * 0.45
      pointer.vy += (dy / seconds - pointer.vy) * 0.45
    }
    // Sample along the way, so a fast sweep leaves no gaps
    const steps = isFresh ? 1 : Math.min(24, Math.ceil(Math.hypot(dx, dy) / 10))
    for (let n = 1; n <= steps; n++) {
      const at = isFresh ? 1 : n / steps
      const loose = brush(pointer.x + dx * at, pointer.y + dy * at)
      if (held) {
        const largest = MAX_BALL_RADIUS * 1.5 * options.scale
        held.radius = Math.min(largest, held.radius + loose * 0.035)
      }
    }
    pointer.x = e.clientX
    pointer.y = e.clientY
    pointer.at = e.timeStamp
  }

  function onDown(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    pointer.x = e.clientX
    pointer.y = e.clientY
    pointer.at = e.timeStamp
    const target = e.target as Element
    const pressed = surfaces.find((s) => s.kind !== 'card' && s.element?.contains(target))
    if (pressed) shake(pressed, 0.9)

    if (document.querySelector('[role="dialog"], [data-popover]')) return
    if (target.closest('button, a, input, label, header, nav')) return
    pointer.vx = 0
    pointer.vy = 0
    held = { x: e.clientX, y: e.clientY, vx: 0, vy: 0, radius: 3 * options.scale }
    document.documentElement.classList.add('rolling-snow')
  }

  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerdown', onDown, { passive: true })
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  window.addEventListener('blur', release)
  frameId = requestAnimationFrame(frame)

  return {
    set(next: SnowOptions) {
      const reshape = next.scale !== options.scale
      Object.assign(options, next)
      nextScan = 0
      if (reshape) for (const s of surfaces) shape(s, s.base.length)
    },
    destroy() {
      cancelAnimationFrame(frameId)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      window.removeEventListener('blur', release)
      document.documentElement.classList.remove('rolling-snow')
      if (surfaces.length === 0) return
      remembered.clear()
      for (const s of surfaces) remembered.set(s.key, s.snow)
      rememberedAt = Date.now()
    },
  }
}
