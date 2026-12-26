import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

export type ButtonColor =
  | 'green'
  | 'red'
  | 'blue'
  | 'yellow'
  | 'orange'
  | 'purple'
  | 'neutral'

const COLOR_STYLES: Record<
  ButtonColor,
  { bg: string; glow: string; text: string; border?: string }
> = {
  green: {
    bg: '#2F8F63',
    glow: '0 8px 20px -8px rgba(47, 143, 99, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
    text: '#FFFFFF',
  },
  red: {
    bg: '#D95D4B',
    glow: '0 8px 20px -8px rgba(217, 93, 75, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
    text: '#FFFFFF',
  },
  blue: {
    bg: '#3B82A6',
    glow: '0 8px 20px -8px rgba(59, 130, 166, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
    text: '#FFFFFF',
  },
  yellow: {
    bg: '#E5A93B',
    glow: '0 8px 20px -8px rgba(229, 169, 59, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.28)',
    text: '#2E2006',
  },
  orange: {
    bg: '#D98A2B',
    glow: '0 8px 20px -8px rgba(217, 138, 43, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
    text: '#FFFFFF',
  },
  purple: {
    bg: '#7E6BC4',
    glow: '0 8px 20px -8px rgba(126, 107, 196, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
    text: '#FFFFFF',
  },
  neutral: {
    bg: 'var(--bg-card)',
    glow: '0 1px 2px rgba(34, 32, 29, 0.04)',
    text: 'var(--text-primary)',
    border: '1px solid var(--border-card)',
  },
}

interface TactileButtonProps {
  children: ReactNode
  onClick?: () => void
  color?: ButtonColor
  size?: 'sm' | 'md' | 'lg' | 'icon'
  className?: string
  disabled?: boolean
  title?: string
  ariaLabel?: string
  fullWidth?: boolean
  pulse?: boolean
}

export function TactileButton({
  children,
  onClick,
  color = 'green',
  size = 'md',
  className = '',
  disabled = false,
  title,
  ariaLabel,
  fullWidth = false,
  pulse = false,
}: TactileButtonProps) {
  const palette = COLOR_STYLES[color]

  const sizeClasses = {
    sm: 'px-4 py-2 text-xs font-semibold rounded-full gap-1.5',
    md: 'px-5 py-2.5 text-sm font-semibold rounded-full gap-2',
    lg: 'px-7 py-3.5 text-[15px] font-bold rounded-full gap-2.5',
    icon: 'p-3 rounded-2xl',
  }[size]

  return (
    <motion.button
      type="button"
      title={title}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      data-snow={size === 'lg' ? 'start' : 'button'}
      whileHover={disabled ? undefined : { scale: 1.02, y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.96, y: 1 }}
      transition={{ type: 'spring', stiffness: 520, damping: 28 }}
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        boxShadow: disabled ? 'none' : palette.glow,
        border: palette.border ?? '1px solid transparent',
      }}
      className={`relative inline-flex items-center justify-center select-none cursor-pointer overflow-hidden disabled:opacity-45 disabled:cursor-not-allowed transition-colors ${sizeClasses} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {pulse && !disabled && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full"
          animate={{ opacity: [0, 0.22, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ backgroundColor: '#FFFFFF' }}
        />
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </motion.button>
  )
}
