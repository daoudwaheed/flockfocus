import type { ReactNode } from 'react'
import type { ClockFaceId } from '../types/pomodoro'
import { formatClockParts } from '../utils/formatTime'
import { AnimatedTimerDigits } from './AnimatedDigits'
import { CircularProgressRing } from './CircularProgressRing'
import { DiscClock } from './DiscClock'
import { DotsClock } from './DotsClock'
import { FlipClock } from './FlipClock'
import { HandsClock } from './HandsClock'

interface ClockFaceProps {
  face: ClockFaceId
  /** What the clock reads: time left, or time lost while counting up. */
  seconds: number
  countingUp?: boolean
  /** Length of the whole session or break. */
  totalSec: number
  progress: number // 0 to 1
  accentColor: string
  accentColorEnd: string
  isRunning?: boolean
  size: number
  strokeWidth?: number
  /** Line above the time, such as "Paused". */
  label?: ReactNode
  /** Line below the time, such as "Ends at 3:40 PM". */
  footer?: ReactNode
  /** Only the clock itself, for the thumbnails in Settings. */
  bare?: boolean
}

/** Every face fills the same square, so switching never moves the page around it. */
export function ClockFace({
  face,
  seconds,
  countingUp = false,
  totalSec,
  progress,
  accentColor,
  accentColorEnd,
  isRunning = false,
  size,
  strokeWidth = 11,
  label,
  footer,
  bare = false,
}: ClockFaceProps) {
  const parts = formatClockParts(seconds)
  const prefix = countingUp ? '+' : ''
  const digitColor = countingUp ? '#D95D4B' : 'var(--text-primary)'

  const digits = (className: string) => (
    <AnimatedTimerDigits
      minutes={parts.minutes}
      seconds={parts.seconds}
      prefix={prefix}
      direction={countingUp ? 'up' : 'down'}
      color={digitColor}
      className={`font-semibold ${className}`}
    />
  )

  // Digital faces: the time is the picture, with a thin progress line under it
  if (face === 'flip' || face === 'digits') {
    return (
      <div
        className="flex flex-col items-center justify-center select-none"
        style={{ width: size, height: size }}
      >
        {label && <div className="mb-2.5">{label}</div>}
        {face === 'flip' ? (
          <FlipClock
            minutes={parts.minutes}
            seconds={parts.seconds}
            prefix={prefix}
            color={digitColor}
            size={size}
          />
        ) : (
          <div style={{ fontSize: size * 0.27 }}>{digits('')}</div>
        )}
        <div
          aria-hidden
          className="mt-5 mb-1.5 h-1 rounded-full overflow-hidden"
          style={{ width: size * 0.6, backgroundColor: 'var(--bg-card-subtle)' }}
        >
          <div
            className="clock-line h-full rounded-full"
            style={{
              width: `${progress * 100}%`,
              background: `linear-gradient(90deg, ${accentColor}, ${accentColorEnd})`,
            }}
          />
        </div>
        {footer}
      </div>
    )
  }

  // Picture faces: the exact time sits in small print next to the footer
  if (face === 'hands' || face === 'disc' || face === 'dots') {
    const dialSize = bare ? size * 0.94 : size - 62
    return (
      <div
        className="flex flex-col items-center justify-center select-none"
        style={{ width: size, height: size }}
      >
        {label && <div className="mb-2">{label}</div>}
        <div
          className="relative flex items-center justify-center"
          style={{ width: dialSize, height: dialSize }}
        >
          {face !== 'dots' && (
            <span
              aria-hidden
              data-snow="dial"
              className="pointer-events-none absolute rounded-full"
              style={{ inset: dialSize * 0.015 }}
            />
          )}
          {face === 'hands' ? (
            <HandsClock seconds={seconds} accentColor={accentColor} size={dialSize} />
          ) : face === 'disc' ? (
            <DiscClock progress={progress} accentColor={accentColor} size={dialSize} />
          ) : (
            <DotsClock
              totalSec={totalSec}
              progress={progress}
              accentColor={accentColor}
              size={dialSize}
            />
          )}
        </div>
        {!bare && (
          <div className="mt-2 flex items-baseline justify-center gap-2 whitespace-nowrap">
            <span
              className="font-display text-base font-semibold leading-none tabular-nums"
              style={{ color: digitColor }}
            >
              {prefix}
              {parts.minutes}:{parts.seconds}
            </span>
            {footer}
          </div>
        )}
      </div>
    )
  }

  return (
    <CircularProgressRing
      progress={progress}
      accentColor={accentColor}
      accentColorEnd={accentColorEnd}
      isRunning={isRunning}
      isAlert={countingUp}
      size={size}
      strokeWidth={strokeWidth}
    >
      {label && <div className="mb-1">{label}</div>}
      {digits('text-5xl sm:text-[58px]')}
      {footer && <div className="mt-2">{footer}</div>}
    </CircularProgressRing>
  )
}
