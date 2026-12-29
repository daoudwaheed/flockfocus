import type { SpanKind } from '../../types/pomodoro'

/** One colour per kind of time, everywhere in the report. */
export const KIND_META: Record<SpanKind, { label: string; color: string }> = {
  focus: { label: 'Focus', color: 'var(--chart-focus)' },
  break: { label: 'Breaks', color: 'var(--chart-break)' },
  paused: { label: 'Paused', color: 'var(--chart-paused)' },
  wasted: { label: 'Wasted', color: 'var(--chart-wasted)' },
}

/** Shades for "how much", from nothing to the most. */
export function getHeatColor(value: number, max: number): string {
  if (value <= 0 || max <= 0) return 'var(--bg-card-subtle)'
  return `var(--heat-${Math.min(5, Math.max(1, Math.ceil((value / max) * 5)))})`
}
