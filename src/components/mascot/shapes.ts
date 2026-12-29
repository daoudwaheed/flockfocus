import type { MascotAccessory } from '../../types/pomodoro'

function around(cx: number, cy: number, rx: number, ry: number, n: number, turn = 0) {
  return Array.from({ length: n }, (_, i) => {
    const angle = ((i + turn) / n) * Math.PI * 2 - Math.PI / 2
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry] as const
  })
}

/** A ring of soft bumps, as one outline. */
export function cloud(cx: number, cy: number, rx: number, ry: number, bumps: number): string {
  const points = around(cx, cy, rx, ry, bumps, 0.5)
  const start = points[bumps - 1]
  let d = `M ${start[0].toFixed(1)} ${start[1].toFixed(1)}`
  points.forEach(([x, y], i) => {
    const [px, py] = points[(i + bumps - 1) % bumps]
    const r = (Math.hypot(x - px, y - py) * 0.56).toFixed(1)
    d += ` A ${r} ${r} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`
  })
  return `${d} Z`
}

/** The same cloud on a very bad hair day. */
export function frizz(cx: number, cy: number, rx: number, ry: number, spikes: number): string {
  const outer = around(cx, cy, rx * 1.22, ry * 1.26, spikes)
  const inner = around(cx, cy, rx * 0.95, ry * 0.95, spikes, 0.5)
  const points = outer.flatMap((p, i) => [p, inner[i]])
  return `M ${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')} Z`
}

/** How much higher something balanced on the head has to go. */
export function hatHeight(hat: MascotAccessory, s = 1): number {
  const heights: Partial<Record<MascotAccessory, number>> = { strawhat: 23, gradcap: 17, crown: 15, beanie: 32 }
  return (heights[hat] ?? 0) * s
}
