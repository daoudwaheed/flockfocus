const CENTER = 100
const DISC_RADIUS = 86
const DISC_LENGTH = Math.PI * DISC_RADIUS

interface DiscClockProps {
  progress: number // 0 to 1
  accentColor: string
  size: number
}

/** A solid disc of time that is eaten away clockwise. */
export function DiscClock({ progress, accentColor, size }: DiscClockProps) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 200 200">
      <circle
        cx={CENTER}
        cy={CENTER}
        r={96}
        fill="none"
        stroke="var(--border-card)"
        strokeWidth={2}
      />
      <circle cx={CENTER} cy={CENTER} r={DISC_RADIUS} fill="var(--bg-card-subtle)" />
      <circle
        className="clock-sweep"
        cx={CENTER}
        cy={CENTER}
        r={DISC_RADIUS / 2}
        fill="none"
        stroke={accentColor}
        strokeWidth={DISC_RADIUS}
        strokeDasharray={DISC_LENGTH}
        strokeDashoffset={-DISC_LENGTH * progress}
        transform={`rotate(-90 ${CENTER} ${CENTER})`}
      />
    </svg>
  )
}
