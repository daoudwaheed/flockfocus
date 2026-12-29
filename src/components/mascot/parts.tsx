import type { CSSProperties, ReactNode } from 'react'
import type { MascotAccessory, MascotMood, MascotNeckwear } from '../../types/pomodoro'
import type { Coat } from '../../utils/companions'

/** What every character is drawn from. The stage is 220 × 220 and the ground is at y = 196. */
export interface ArtProps {
  coat: Coat
  mood: MascotMood
  /** Being petted right now. */
  petted?: boolean
  /** Head and shoulders only: no arms and no props. */
  portrait?: boolean
  hat: MascotAccessory
  neck: MascotNeckwear
}

export const INK = '#3A2E35'
export const WOOD = '#C08A58'
export const PAPER = '#FFFAEF'
export const EYE_WHITE = '#FFFDF6'

/* ---------- Motion ---------- */

type MoveKind =
  | 'sway' | 'bob' | 'slide' | 'breathe' | 'hop' | 'flick' | 'wave' | 'tap' | 'tilt' | 'shake'
  | 'spin' | 'rise' | 'fall' | 'pass' | 'blink' | 'page' | 'nudge' | 'push' | 'puff' | 'inch' | 'lunge'
  | 'shadow'

interface MoveProps {
  by: MoveKind
  /** The point it turns or grows around. */
  at?: [number, number]
  /** Seconds per loop. */
  d?: number
  /** How far: degrees, pixels or percent, whichever the move uses. */
  a?: number
  /** Seconds to wait. Negative starts part-way through. */
  delay?: number
  children: ReactNode
}

export function Move({ by, at = [110, 194], d = 2.4, a = 4, delay = 0, children }: MoveProps) {
  const style = {
    transformOrigin: `${at[0]}px ${at[1]}px`,
    '--d': `${d}s`,
    '--a': a,
    '--w': `${delay}s`,
  } as CSSProperties
  return (
    <g className={`mv mv-${by}`} style={style}>
      {children}
    </g>
  )
}

/** Follows the pointer. A larger depth sits closer to the viewer and travels further. */
export function Look({ depth, children }: { depth: number; children: ReactNode }) {
  return (
    <g
      style={{
        transform: `translate(calc(var(--ex, 0) * ${depth}px), calc(var(--ey, 0) * ${depth}px))`,
      }}
    >
      {children}
    </g>
  )
}

/** The same drawing on the other side of the body. */
export const Mirror = ({ children }: { children: ReactNode }) => (
  <g transform="translate(220 0) scale(-1 1)">{children}</g>
)

/* ---------- Shapes ---------- */

export const Limb = ({ d, color, w = 13 }: { d: string; color: string; w?: number }) => (
  <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
)

/* ---------- Faces ---------- */

export type EyeKind = 'open' | 'happy' | 'closed' | 'half' | 'wide' | 'down' | 'up'

interface EyesProps {
  kind: EyeKind
  x: [number, number]
  y: number
  r?: number
  ink?: string
}

export function Eyes({ kind, x, y, r = 5, ink = INK }: EyesProps) {
  const mid = (x[0] + x[1]) / 2

  if (kind === 'happy' || kind === 'closed') {
    const dip = kind === 'happy' ? -1.5 * r : 1.2 * r
    const rest = kind === 'happy' ? y + r * 0.5 : y
    return (
      <Look depth={1.5}>
        {x.map((cx) => (
          <Limb
            key={cx}
            d={`M ${cx - r * 1.15} ${rest} q ${r * 1.15} ${dip} ${r * 2.3} 0`}
            color={ink}
            w={r * 0.64}
          />
        ))}
      </Look>
    )
  }

  if (kind === 'half') {
    return (
      <Look depth={2}>
        {x.map((cx) => (
          <g key={cx}>
            <path d={`M ${cx - r} ${y} h ${r * 2} a ${r} ${r} 0 0 1 ${-r * 2} 0 Z`} fill={ink} />
            <Limb d={`M ${cx - r * 1.25} ${y} h ${r * 2.5}`} color={ink} w={r * 0.52} />
          </g>
        ))}
      </Look>
    )
  }

  const size = kind === 'wide' ? r * 1.28 : r
  const shift = kind === 'down' ? 2.4 : kind === 'up' ? -2.4 : 0
  const pair = x.map((cx) => (
    <g key={cx}>
      <ellipse cx={cx} cy={y + shift} rx={size * 0.88} ry={size} fill={ink} />
      <circle cx={cx - size * 0.28} cy={y + shift - size * 0.36} r={size * 0.32} fill="#FFFFFF" />
    </g>
  ))
  return (
    <Look depth={kind === 'open' || kind === 'wide' ? 3 : 0.5}>
      {kind === 'wide' ? (
        pair
      ) : (
        <Move by="blink" at={[mid, y + shift]} d={7.4}>
          {pair}
        </Move>
      )}
    </Look>
  )
}

/** Eyes with whites, for characters that wear theirs on the outside. */
export function Eyeballs({
  at,
  r,
  pupil,
  ink = INK,
  iris,
  aim = [0, 0],
  still = false,
}: {
  at: [number, number][]
  r: number
  pupil: number
  ink?: string
  iris?: string
  /** Where they point before the pointer pulls them. */
  aim?: [number, number]
  still?: boolean
}) {
  const mid: [number, number] = [at.reduce((s, p) => s + p[0], 0) / at.length, at[0][1]]
  const room = Math.max(0, r - pupil) * 0.62
  const balls = at.map(([x, y]) => (
    <g key={x}>
      <circle cx={x} cy={y} r={r} fill={iris ?? EYE_WHITE} />
      <Look depth={room}>
        <circle cx={x + aim[0]} cy={y + aim[1]} r={pupil} fill={ink} />
        <circle
          cx={x + aim[0] - pupil * 0.34}
          cy={y + aim[1] - pupil * 0.38}
          r={pupil * 0.32}
          fill="#FFFFFF"
        />
      </Look>
    </g>
  ))
  return still ? (
    <g>{balls}</g>
  ) : (
    <Move by="blink" at={mid} d={7.4}>
      {balls}
    </Move>
  )
}

export type MouthKind = 'smile' | 'open' | 'oh' | 'flat' | 'worry' | 'cat' | 'tiny'

export function Mouth({
  kind,
  x = 110,
  y,
  ink = INK,
  s = 1,
}: {
  kind: MouthKind
  x?: number
  y: number
  ink?: string
  s?: number
}) {
  const w = 2.8
  switch (kind) {
    case 'open':
      return (
        <g transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M -8 0 H 8 A 8 9 0 0 1 -8 0 Z" fill={ink} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
          <ellipse cx="0" cy="6" rx="4.4" ry="2.8" fill="#EE7F78" />
        </g>
      )
    case 'oh':
      return <ellipse cx={x} cy={y + 2} rx={3.6 * s} ry={4.8 * s} fill={ink} />
    case 'flat':
      return <Limb d={`M ${x - 5 * s} ${y + 1} h ${10 * s}`} color={ink} w={w} />
    case 'worry':
      return <Limb d={`M ${x - 7 * s} ${y + 2} q ${3.5 * s} -4 ${7 * s} 0 t ${7 * s} 0`} color={ink} w={w} />
    case 'cat':
      return (
        <Limb
          d={`M ${x - 7 * s} ${y} q ${3.5 * s} ${4.4 * s} ${7 * s} 0 q ${3.5 * s} ${4.4 * s} ${7 * s} 0`}
          color={ink}
          w={w * 0.9}
        />
      )
    case 'tiny':
      return <Limb d={`M ${x - 3 * s} ${y} q ${3 * s} ${2.6 * s} ${6 * s} 0`} color={ink} w={w * 0.9} />
    default:
      return <Limb d={`M ${x - 6 * s} ${y} q ${6 * s} ${6 * s} ${12 * s} 0`} color={ink} w={w} />
  }
}

export const Cheeks = ({
  x,
  y,
  color,
  r = 6,
  o = 0.45,
}: {
  x: number[]
  y: number
  color: string
  r?: number
  o?: number
}) => (
  <g fill={color} opacity={o}>
    {x.map((cx) => (
      <ellipse key={cx} cx={cx} cy={y} rx={r} ry={r * 0.68} />
    ))}
  </g>
)

/* ---------- Little things ---------- */

export function Steam({ x, y, tall = 18 }: { x: number; y: number; tall?: number }) {
  return (
    <g opacity="0.55">
      {[-7, 1, 9].map((dx, i) => (
        <Move key={dx} by="rise" at={[x + dx, y]} d={2.8} a={tall} delay={i * -0.95}>
          <Limb d={`M ${x + dx} ${y} q -4 -5 0 -10 t 0 -10`} color="#B9AFA3" w={3} />
        </Move>
      ))}
    </g>
  )
}

export function Zzz({ x, y }: { x: number; y: number }) {
  return (
    <g>
      {[0, 1, 2].map((i) => {
        const s = 5 + i * 2.4
        const px = x + i * 11
        const py = y - i * 13
        return (
          <Move key={i} by="rise" at={[px, py]} d={3.6} a={9} delay={i * 0.5 - 3}>
            <Limb d={`M ${px} ${py} h ${s} l ${-s} ${s} h ${s}`} color="#9A92B4" w={2.8} />
          </Move>
        )
      })}
    </g>
  )
}

export const Note = ({ x, y, color, s = 1 }: { x: number; y: number; color: string; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="0" cy="0" rx="5" ry="4" transform="rotate(-18)" fill={color} />
    <Limb d="M 4 -1 V -17 q 1 6 8 7" color={color} w={2.8} />
  </g>
)

export const Drop = ({ x, y, s = 1, color = '#7DBBD8' }: { x: number; y: number; s?: number; color?: string }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M 0 -8 C 4 -2 5.5 1 5.5 3.6 A 5.5 5.5 0 0 1 -5.5 3.6 C -5.5 1 -4 -2 0 -8 Z"
    fill={color}
  />
)

export function Mug({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M 13 -6 h 4 a 7 7 0 0 1 0 14 h -4" fill="none" stroke={color} strokeWidth="4.4" />
      <path d="M -15 -12 H 15 V 7 A 8 8 0 0 1 7 15 H -7 A 8 8 0 0 1 -15 7 Z" fill={color} />
      <ellipse cx="0" cy="-12" rx="15" ry="4.4" fill="#6B4636" />
    </g>
  )
}

/* ---------- Wardrobe ---------- */

/** Where a character wears things. */
export interface Fit {
  /** Middle of the top of the head. */
  top: [number, number]
  /** Eyes, for glasses. */
  eyes: [number, number, number]
  /** Ears, for headphones: left, right and how far down. */
  ears: [number, number, number]
  /** Hat size, 1 for a head about 80 wide. */
  s?: number
  /** Hat angle. */
  tilt?: number
}

export function Hat({ id, fit }: { id: MascotAccessory; fit: Fit }) {
  if (id === 'none') return null
  const { top, eyes, ears, s = 1, tilt = 0 } = fit

  if (id === 'glasses') {
    const [l, r, y] = eyes
    const lens = Math.min(15, (r - l) / 2 - 1.5)
    return (
      <g fill="#FFFFFF" fillOpacity="0.22" stroke="#5B4636" strokeWidth="3">
        <circle cx={l} cy={y} r={lens} />
        <circle cx={r} cy={y} r={lens} />
        <path d={`M ${l + lens} ${y - 1} Q ${(l + r) / 2} ${y - 5} ${r - lens} ${y - 1}`} fill="none" />
      </g>
    )
  }

  if (id === 'headphones') {
    const [l, r, y] = ears
    const peak = top[1] - 9
    const lift = peak - (y - peak) / 3
    return (
      <g>
        <Limb d={`M ${l} ${y} C ${l} ${lift} ${r} ${lift} ${r} ${y}`} color="#4A4148" w={6} />
        {[l, r].map((x) => (
          <rect key={x} x={x - 8} y={y - 14} width="16" height="28" rx="8" fill="#E8765A" />
        ))}
      </g>
    )
  }

  return (
    <g transform={`translate(${top[0]} ${top[1]}) rotate(${tilt}) scale(${s})`}>
      {id === 'strawhat' && (
        <g>
          <path d="M -22 2 C -22 -26 22 -26 22 2 Z" fill="#EFC978" />
          <path d="M -22.5 -4 H 22.5 L 23 3 H -23 Z" fill="#D9694F" />
          <ellipse cx="0" cy="3" rx="41" ry="7.5" fill="#F4D58D" />
        </g>
      )}
      {id === 'gradcap' && (
        <g>
          <path d="M -21 -6 V 4 Q 0 12 21 4 V -6 Z" fill="#3E4658" />
          <path d="M 0 -19 L 38 -7 L 0 5 L -38 -7 Z" fill="#525C73" />
          <Limb d="M 0 -7 L 29 -4 V 10" color="#F2B93B" w={2.6} />
          <circle cx="29" cy="12" r="3.6" fill="#F2B93B" />
        </g>
      )}
      {id === 'crown' && (
        <g>
          <path
            d="M -22 4 L -25 -16 L -11 -5 L 0 -21 L 11 -5 L 25 -16 L 22 4 Z"
            fill="#F6C445"
            stroke="#F6C445"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="-3" r="3.4" fill="#E8765A" />
          <circle cx="-12" cy="-1" r="2.4" fill="#FFF3CB" />
          <circle cx="12" cy="-1" r="2.4" fill="#FFF3CB" />
        </g>
      )}
      {id === 'beanie' && (
        <g>
          <circle cx="0" cy="-25" r="8" fill="#FFF3DE" />
          <path d="M -31 4 C -31 -30 31 -30 31 4 Z" fill="#D9694F" />
          <rect x="-34" y="-4" width="68" height="13" rx="6.5" fill="#F2A48B" />
        </g>
      )}
    </g>
  )
}

/** Drawn around the neck: x, y is its middle and w half its width. */
export function Neck({ id, x = 110, y, w }: { id: MascotNeckwear; x?: number; y: number; w: number }) {
  if (id === 'none') return null
  const sag = w * 0.3
  const band = `M ${x - w} ${y} Q ${x} ${y + sag * 2} ${x + w} ${y}`
  return (
    <g>
      {id === 'cowbell' && (
        <g>
          <Limb d={band} color="#D9694F" w={6} />
          <Move by="sway" at={[x, y + sag]} d={2.2} a={9}>
            <path
              d={`M ${x - 7} ${y + sag} h 14 l 3.5 13 q -10.5 3.5 -21 0 Z`}
              fill="#F2B93B"
              stroke="#F2B93B"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx={x} cy={y + sag + 16} r="3" fill="#B97F1E" />
          </Move>
        </g>
      )}
      {id === 'bandana' && (
        <path
          d={`M ${x - w} ${y - 2} Q ${x} ${y + sag * 2} ${x + w} ${y - 2} L ${x + 3} ${y + sag + 19} q -3 3 -6 0 Z`}
          fill="#4A8FB4"
          stroke="#4A8FB4"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      )}
      {id === 'scarf' && (
        <g>
          <Move by="sway" at={[x + w * 0.5, y + sag]} d={2.8} a={5}>
            <Limb d={`M ${x + w * 0.5} ${y + sag} l 3 22`} color="#C65A48" w={12} />
          </Move>
          <Limb d={band} color="#DE7560" w={12} />
        </g>
      )}
      {id === 'bowtie' && (
        <g transform={`translate(${x} ${y + sag})`} fill="#C9586B" stroke="#C9586B" strokeWidth="4" strokeLinejoin="round">
          <path d="M 0 0 L -14 -8 V 8 Z" />
          <path d="M 0 0 L 14 -8 V 8 Z" />
          <circle r="4" fill="#F4C9C0" stroke="none" />
        </g>
      )}
    </g>
  )
}
