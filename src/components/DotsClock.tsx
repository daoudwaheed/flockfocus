interface DotsClockProps {
  totalSec: number
  progress: number // 0 to 1
  accentColor: string
  size: number
}

/** One dot per minute, or per second when the whole session is under a minute. */
export function DotsClock({ totalSec, progress, accentColor, size }: DotsClockProps) {
  const unitSec = totalSec <= 60 ? 1 : 60
  const count = Math.max(1, Math.ceil(totalSec / unitSec))
  const unitsLeft = (totalSec * (1 - progress)) / unitSec

  // Rows of five or ten, so the minutes left can be counted at a glance
  const columns = Math.min(count, count <= 25 ? 5 : 10)
  const rows = Math.ceil(count / columns)
  const cell = Math.min(size / columns, size / rows, size * 0.17)
  const radius = cell * 0.34

  return (
    <svg aria-hidden width={columns * cell} height={rows * cell}>
      {Array.from({ length: count }, (_, i) => {
        const fill = Math.min(1, Math.max(0, unitsLeft - (count - 1 - i)))
        const cx = (i % columns) * cell + cell / 2
        const cy = Math.floor(i / columns) * cell + cell / 2
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={radius} fill="var(--bg-card-subtle)" />
            <circle
              className="clock-dot"
              cx={cx}
              cy={cy}
              r={radius}
              fill={accentColor}
              style={{ transform: `scale(${Math.sqrt(fill)})` }}
            />
          </g>
        )
      })}
    </svg>
  )
}
