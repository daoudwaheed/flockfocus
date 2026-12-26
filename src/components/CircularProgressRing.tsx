import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

interface CircularProgressRingProps {
  progress: number // 0 to 1
  accentColor: string
  accentColorEnd: string
  isRunning: boolean
  isAlert?: boolean
  size?: number
  strokeWidth?: number
  children?: ReactNode
}

export function CircularProgressRing({
  progress,
  accentColor,
  accentColorEnd,
  isRunning,
  isAlert = false,
  size = 286,
  strokeWidth = 12,
  children,
}: CircularProgressRingProps) {
  const clamped = Math.max(0, Math.min(1, progress))
  const center = size / 2
  const radius = center - strokeWidth - 10
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - clamped)

  // Leading glowing orb position (angle starts at -90 deg = top)
  const angleRad = (clamped * 360 - 90) * (Math.PI / 180)
  const orbX = center + radius * Math.cos(angleRad)
  const orbY = center + radius * Math.sin(angleRad)

  const gradId = `ring-grad-${accentColor.replace('#', '')}`

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {/* Ambient pulsing glow halo when active or overtime */}
      {(isRunning || isAlert) && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-4 rounded-full"
          style={{
            background: `radial-gradient(circle, ${accentColor}26 0%, transparent 72%)`,
          }}
          animate={
            isAlert
              ? { scale: [0.96, 1.07, 0.96], opacity: [0.55, 1, 0.55] }
              : { scale: [0.97, 1.03, 0.97], opacity: [0.45, 0.8, 0.45] }
          }
          transition={{
            duration: isAlert ? 1.15 : 2.8,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      )}

      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={accentColor} />
            <stop offset="100%" stopColor={accentColorEnd} />
          </linearGradient>
          <filter id="orb-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle decorative outer tick marks */}
        {Array.from({ length: 24 }).map((_, i) => {
          const deg = i * 15
          const rad = ((deg - 90) * Math.PI) / 180
          const rOuter = center - 1
          const rInner = center - (i % 6 === 0 ? 7 : 4)
          return (
            <line
              key={i}
              x1={center + rInner * Math.cos(rad)}
              y1={center + rInner * Math.sin(rad)}
              x2={center + rOuter * Math.cos(rad)}
              y2={center + rOuter * Math.sin(rad)}
              stroke="var(--border-card)"
              strokeWidth={i % 6 === 0 ? 1.75 : 1}
              strokeLinecap="round"
              opacity={0.35}
            />
          )
        })}

        {/* Track circle */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--bg-card-subtle)"
          strokeWidth={strokeWidth}
        />

        {/* Subtle inner groove ring */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--border-card)"
          strokeWidth={2}
          opacity={0.45}
        />

        {/* Animated progress arc */}
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ type: 'spring', stiffness: 120, damping: 20, mass: 0.6 }}
          transform={`rotate(-90 ${center} ${center})`}
        />

        {/* Glowing orbiting bead at progress tip */}
        {clamped > 0.01 && clamped < 0.999 && (
          <motion.g
            initial={false}
            animate={{ x: orbX, y: orbY }}
            transition={{ type: 'spring', stiffness: 130, damping: 20 }}
          >
            <circle
              cx={0}
              cy={0}
              r={strokeWidth * 0.56}
              fill="#FFFFFF"
              stroke={accentColor}
              strokeWidth={3.5}
              filter="url(#orb-glow)"
            />
          </motion.g>
        )}
      </svg>

      {/* Where snow settles: the outer edge of the ring */}
      <span
        aria-hidden
        data-snow="ring"
        className="pointer-events-none absolute rounded-full"
        style={{ inset: 10 + strokeWidth / 2 }}
      />

      {/* Inner content slot */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {children}
      </div>
    </div>
  )
}
