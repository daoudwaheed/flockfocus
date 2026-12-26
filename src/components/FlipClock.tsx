import { useState, type CSSProperties } from 'react'

/** Fixed-width characters, so the number doesn't shift sideways as it changes. */
function Digits({ value }: { value: string }) {
  return (
    <span className="flip-digits">
      {value.split('').map((ch, i) => (
        <span key={i} className="inline-block w-[0.62em] text-center">
          {ch}
        </span>
      ))}
    </span>
  )
}

function FlipCard({
  value,
  cardSize,
  corner,
}: {
  value: string
  cardSize: number
  corner?: string
}) {
  const [shown, setShown] = useState({ current: value, previous: value })
  if (shown.current !== value) {
    setShown({ current: value, previous: shown.current })
  }
  const { current, previous } = shown

  return (
    <span
      data-snow="dial"
      className="flip-card font-display font-semibold"
      style={
        {
          '--flip-size': `${cardSize}px`,
          // Sessions of 100 minutes and more need room for a third digit
          fontSize: cardSize * (value.length > 2 ? 0.45 : 0.68),
        } as CSSProperties
      }
    >
      {/* At rest: the new top half is already waiting behind the falling flap */}
      <span className="flip-half flip-top">
        <Digits value={current} />
      </span>
      <span className="flip-half flip-bottom">
        <Digits value={previous} />
      </span>

      {current !== previous && (
        <>
          <span key={`fold-${current}`} className="flip-half flip-top flip-fold">
            <Digits value={previous} />
          </span>
          <span key={`unfold-${current}`} className="flip-half flip-bottom flip-unfold">
            <Digits value={current} />
          </span>
        </>
      )}

      <span className="flip-hinge" />
      {corner && (
        <span
          className="absolute leading-none"
          style={{ top: '7%', left: '8%', fontSize: cardSize * 0.17 }}
        >
          {corner}
        </span>
      )}
    </span>
  )
}

interface FlipClockProps {
  minutes: string
  seconds: string
  prefix?: string
  color: string
  size: number
}

export function FlipClock({ minutes, seconds, prefix = '', color, size }: FlipClockProps) {
  const gap = size * 0.035
  const cardSize = Math.round((size - gap) * 0.47)

  return (
    <div style={{ color }}>
      <span className="sr-only">{`${prefix}${minutes}:${seconds}`}</span>
      <div aria-hidden className="flex" style={{ gap }}>
        <FlipCard value={minutes} cardSize={cardSize} corner={prefix} />
        <FlipCard value={seconds} cardSize={cardSize} />
      </div>
    </div>
  )
}
