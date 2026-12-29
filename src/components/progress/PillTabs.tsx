import { motion } from 'framer-motion'
import { soundEngine } from '../../utils/soundEngine'

interface PillTabsProps<T extends string> {
  /** Must be unique on the page, as it ties the sliding pill to this group. */
  name: string
  label: string
  options: { id: T; label: string; badge?: number }[]
  value: T
  onChange: (next: T) => void
}

export function PillTabs<T extends string>({
  name,
  label,
  options,
  value,
  onChange,
}: PillTabsProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex p-1 rounded-full gap-0.5"
      style={{ backgroundColor: 'var(--bg-card-subtle)' }}
    >
      {options.map((option) => {
        const active = option.id === value
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={() => {
              soundEngine.playClick()
              onChange(option.id)
            }}
            className="relative px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
            style={{ color: active ? 'var(--text-primary)' : 'var(--text-secondary)' }}
          >
            {active && (
              <motion.span
                layoutId={name}
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                className="absolute inset-0 rounded-full"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  boxShadow: '0 1px 4px rgba(34, 32, 29, 0.08)',
                }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {option.label}
              {option.badge ? (
                <span
                  className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white inline-flex items-center justify-center"
                  style={{ backgroundColor: 'var(--accent-focus)' }}
                  aria-label={`${option.badge} new`}
                >
                  {option.badge}
                </span>
              ) : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}
