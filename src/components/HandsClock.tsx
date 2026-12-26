import { useState } from 'react'

const CENTER = 100
const DIAL_RADIUS = 96
const SECTOR_RADIUS = 61
const SECTOR_LENGTH = Math.PI * SECTOR_RADIUS
const NUMERALS = ['60', '15', '30', '45']

/** Turns the hand the short way round, instead of unwinding a full circle at 12. */
function useHandAngle(target: number) {
  const [hand, setHand] = useState({ target, angle: target })
  if (hand.target !== target) {
    const turn = ((((target - hand.angle) % 360) + 540) % 360) - 180
    setHand({ target, angle: hand.angle + turn })
  }
  return hand.angle
}

interface HandsClockProps {
  /** What the clock reads, in seconds. One lap of the long hand is an hour. */
  seconds: number
  accentColor: string
  size: number
}

export function HandsClock({ seconds, accentColor, size }: HandsClockProps) {
  const minuteAngle = useHandAngle(seconds / 10)
  const secondAngle = useHandAngle(seconds * 6)
  const hourShare = Math.min(1, seconds / 3600)

  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 200 200">
      <circle
        cx={CENTER}
        cy={CENTER}
        r={DIAL_RADIUS}
        fill="var(--bg-card)"
        stroke="var(--border-card)"
        strokeWidth={2}
      />

      {/* Shaded from 12 to the minute hand */}
      <circle
        className="clock-sweep"
        cx={CENTER}
        cy={CENTER}
        r={SECTOR_RADIUS / 2}
        fill="none"
        stroke={accentColor}
        strokeOpacity={0.16}
        strokeWidth={SECTOR_RADIUS}
        strokeDasharray={SECTOR_LENGTH}
        strokeDashoffset={SECTOR_LENGTH * (1 - hourShare)}
        transform={`rotate(-90 ${CENTER} ${CENTER})`}
      />

      {Array.from({ length: 60 }, (_, i) => {
        const major = i % 5 === 0
        return (
          <line
            key={i}
            x1={CENTER}
            x2={CENTER}
            y1={10}
            y2={major ? 17 : 13}
            stroke={major ? 'var(--text-secondary)' : 'var(--text-muted)'}
            strokeOpacity={major ? 0.9 : 0.55}
            strokeWidth={major ? 2 : 1}
            strokeLinecap="round"
            transform={`rotate(${i * 6} ${CENTER} ${CENTER})`}
          />
        )
      })}

      {NUMERALS.map((label, i) => {
        const rad = (i * Math.PI) / 2
        return (
          <text
            key={label}
            x={CENTER + 71 * Math.sin(rad)}
            y={CENTER - 71 * Math.cos(rad)}
            textAnchor="middle"
            dominantBaseline="central"
            className="font-display"
            fontSize={13}
            fontWeight={600}
            fill="var(--text-secondary)"
          >
            {label}
          </text>
        )
      })}

      <g className="clock-hand" style={{ transform: `rotate(${minuteAngle}deg)` }}>
        <line
          x1={CENTER}
          x2={CENTER}
          y1={CENTER}
          y2={44}
          stroke="var(--text-primary)"
          strokeWidth={6}
          strokeLinecap="round"
        />
      </g>
      <g className="clock-hand" style={{ transform: `rotate(${secondAngle}deg)` }}>
        <line
          x1={CENTER}
          x2={CENTER}
          y1={118}
          y2={24}
          stroke={accentColor}
          strokeWidth={2.25}
          strokeLinecap="round"
        />
      </g>
      <circle
        cx={CENTER}
        cy={CENTER}
        r={5.5}
        fill={accentColor}
        stroke="var(--bg-card)"
        strokeWidth={2}
      />
    </svg>
  )
}
