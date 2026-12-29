import type { ReactNode } from 'react'

interface ChartTooltipProps {
  /** Position over the chart, from 0 to 1. */
  x: number
  /** Distance from the top of the chart, in any CSS length. */
  top?: string
  /** Stand next to the mark instead of above it. */
  beside?: boolean
  title: string
  children: ReactNode
}

/** Stays inside the chart at its edges. */
export function ChartTooltip({ x, top = '-8px', beside, title, children }: ChartTooltipProps) {
  const place = beside
    ? {
        left: x < 0.5 ? `calc(${x * 100}% + 26px)` : undefined,
        right: x < 0.5 ? undefined : `calc(${(1 - x) * 100}% + 26px)`,
        top: 0,
      }
    : {
        left: `clamp(0px, calc(${x * 100}% - 88px), calc(100% - 176px))`,
        top,
        transform: 'translateY(-100%)',
      }
  return (
    <div
      role="presentation"
      className="absolute z-20 w-[176px] pointer-events-none rounded-xl px-3 py-2.5 text-xs"
      style={{
        ...place,
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-card)',
        boxShadow: '0 10px 28px -10px rgba(34, 32, 29, 0.28)',
      }}
    >
      <div className="font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
        {title}
      </div>
      {children}
    </div>
  )
}

export function TooltipRow({
  color,
  value,
  label,
}: {
  color?: string
  value: string
  label: string
}) {
  return (
    <div className="flex items-center gap-2 leading-5">
      <span
        className="w-2.5 h-[3px] rounded-full shrink-0"
        style={{ backgroundColor: color ?? 'transparent' }}
      />
      <span className="font-bold tabular-nums">{value}</span>
      <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
    </div>
  )
}
