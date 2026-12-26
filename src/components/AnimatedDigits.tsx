import { AnimatePresence, motion } from 'framer-motion'

interface RollingDigitProps {
  char: string
  direction?: 'down' | 'up'
}

function RollingDigit({ char, direction = 'down' }: RollingDigitProps) {
  const isSeparator = char === ':' || char === '+'
  if (isSeparator) {
    return (
      <span className="inline-block px-0.5 opacity-80 select-none">
        {char}
      </span>
    )
  }

  const enterY = direction === 'down' ? -22 : 22
  const exitY = direction === 'down' ? 22 : -22

  return (
    <span className="relative inline-flex justify-center overflow-hidden h-[1.15em] w-[0.64em] align-middle">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={char}
          initial={{ y: enterY, opacity: 0, scale: 0.85 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: exitY, opacity: 0, scale: 0.85 }}
          transition={{
            type: 'spring',
            stiffness: 420,
            damping: 26,
            mass: 0.7,
          }}
          className="inline-block tabular-nums"
        >
          {char}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

interface AnimatedTimerDigitsProps {
  minutes: string
  seconds: string
  prefix?: string
  direction?: 'down' | 'up'
  color?: string
  className?: string
}

export function AnimatedTimerDigits({
  minutes,
  seconds,
  prefix = '',
  direction = 'down',
  color,
  className = '',
}: AnimatedTimerDigitsProps) {
  const full = `${prefix}${minutes}:${seconds}`
  return (
    <div
      style={{ color }}
      className={`font-display font-bold tracking-tight leading-none inline-flex items-center justify-center select-none tabular-nums ${className}`}
    >
      {full.split('').map((ch, idx) => (
        <RollingDigit key={`pos-${idx}`} char={ch} direction={direction} />
      ))}
    </div>
  )
}
