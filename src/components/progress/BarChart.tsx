import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { SpanKind } from '../../types/pomodoro'
import {
  formatAxis,
  formatMinutes,
  getAxisTicks,
  plural,
  SPAN_KINDS,
  type Bucket,
} from '../../utils/progressStats'
import { ChartTooltip, TooltipRow } from './ChartTooltip'
import { KIND_META } from './kinds'

interface BarChartProps {
  buckets: Bucket[]
  /** Kinds to stack, on top of focus. */
  shown: SpanKind[]
  average: { sec: number; label: string } | null
  onOpen: (bucket: Bucket) => void
}

/** What a bar shows, in words. */
function describe(bucket: Bucket): string {
  const parts = SPAN_KINDS.filter((k) => bucket.seconds[k] > 0).map(
    (k) => `${formatMinutes(bucket.seconds[k])} ${KIND_META[k].label.toLowerCase()}`
  )
  return `${bucket.name}: ${parts.length > 0 ? parts.join(', ') : 'nothing recorded'}`
}

export function BarChart({ buckets, shown, average, onOpen }: BarChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  // A first tap shows the numbers, a second one opens the day
  const tapRef = useRef<'mouse' | 'first' | 'second'>('mouse')

  const stackOf = (b: Bucket) => shown.reduce((acc, k) => acc + b.seconds[k], 0)
  const ticks = getAxisTicks(Math.max(average?.sec ?? 0, ...buckets.map(stackOf)))
  const top = ticks[ticks.length - 1]
  const activeIndex = buckets.findIndex((b) => b.id === activeId)
  const active = activeIndex === -1 ? null : buckets[activeIndex]
  const nowIndex = buckets.findIndex((b) => b.when === 'now')
  // One stop for the Tab key. The arrow keys move between bars.
  const tabStop = activeIndex !== -1 ? activeIndex : Math.max(0, nowIndex)

  useEffect(() => {
    if (activeId === null) return
    const close = (e: globalThis.PointerEvent) => {
      if (!plotRef.current?.contains(e.target as Node)) setActiveId(null)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [activeId])

  const moveFocus = (e: KeyboardEvent, index: number) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const next = plotRef.current?.querySelectorAll<HTMLElement>('[data-bar]')[index + step]
    if (step === 0 || !next) return
    e.preventDefault()
    next.focus()
  }

  return (
    <div className="pl-12">
      <div ref={plotRef} className="relative h-[200px] sm:h-[230px]">
        {ticks.map((tick) => (
          <div
            key={tick}
            className="absolute inset-x-0 h-px"
            style={{
              bottom: `${(tick / top) * 100}%`,
              backgroundColor: tick === 0 ? 'var(--chart-axis)' : 'var(--chart-grid)',
            }}
          >
            <span
              className="absolute right-full mr-2.5 -translate-y-1/2 text-[11px] font-medium tabular-nums whitespace-nowrap"
              style={{ color: 'var(--text-secondary)' }}
            >
              {formatAxis(tick)}
            </span>
          </div>
        ))}

        <div className="absolute inset-0 flex">
          {buckets.map((bucket, i) => {
            const kinds = shown.filter((k) => bucket.seconds[k] > 0)
            const canOpen = Boolean(bucket.opens) && bucket.when !== 'future'
            const Column = canOpen ? 'button' : 'div'
            return (
              <Column
                key={bucket.id}
                {...(canOpen ? { type: 'button' as const } : { role: 'img' })}
                data-bar
                tabIndex={i === tabStop ? 0 : -1}
                aria-label={describe(bucket)}
                onPointerEnter={(e: PointerEvent) => {
                  if (e.pointerType === 'mouse') setActiveId(bucket.id)
                }}
                onPointerLeave={(e: PointerEvent) => {
                  if (e.pointerType === 'mouse') setActiveId(null)
                }}
                onPointerDown={(e: PointerEvent) => {
                  if (e.pointerType === 'mouse') tapRef.current = 'mouse'
                  else tapRef.current = activeId === bucket.id ? 'second' : 'first'
                  setActiveId(bucket.id)
                }}
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible')) setActiveId(bucket.id)
                }}
                onBlur={() => setActiveId((id) => (id === bucket.id ? null : id))}
                onKeyDown={(e: KeyboardEvent) => {
                  tapRef.current = 'mouse'
                  moveFocus(e, i)
                }}
                onClick={() => {
                  if (canOpen && tapRef.current !== 'first') onOpen(bucket)
                }}
                className={`relative flex-1 min-w-0 h-full flex justify-center items-end rounded-t-lg transition-colors ${
                  canOpen ? 'cursor-pointer' : ''
                }`}
                style={{
                  backgroundColor: bucket.id === activeId ? 'var(--chart-hover)' : 'transparent',
                }}
              >
                <span
                  className="bar-grow w-[68%] max-w-[24px] h-full flex flex-col-reverse"
                  style={{ animationDelay: `${i * 10}ms` }}
                >
                  {kinds.map((kind, k) => (
                    <span
                      key={kind}
                      className="w-full shrink-0"
                      style={{
                        height: `max(2px, ${(bucket.seconds[kind] / top) * 100}%)`,
                        backgroundColor: KIND_META[kind].color,
                        backgroundClip: 'padding-box',
                        // The gap between two colours is cut out of the upper one
                        borderBottom: k > 0 ? '2px solid transparent' : undefined,
                        borderRadius: k === kinds.length - 1 ? '4px 4px 0 0' : undefined,
                      }}
                    />
                  ))}
                </span>
              </Column>
            )
          })}
        </div>

        {average && (
          <>
            <div
              className="absolute inset-x-0 pointer-events-none"
              style={{
                bottom: `${(average.sec / top) * 100}%`,
                borderTop: '1.5px dashed var(--text-secondary)',
              }}
            />
            {/* Named above the plot, where it cannot cover a bar */}
            <div
              className="absolute right-0 bottom-full mb-2.5 flex items-center gap-2 text-[11px] font-semibold whitespace-nowrap"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span
                className="w-4"
                style={{ borderTop: '1.5px dashed var(--text-secondary)' }}
              />
              {average.label}: {formatMinutes(average.sec)} on average
            </div>
          </>
        )}

        {active && (
          <ChartTooltip beside x={(activeIndex + 0.5) / buckets.length} title={active.name}>
            {SPAN_KINDS.filter((k) => active.seconds[k] > 0).map((k) => (
              <TooltipRow
                key={k}
                color={KIND_META[k].color}
                value={formatMinutes(active.seconds[k])}
                label={KIND_META[k].label.toLowerCase()}
              />
            ))}
            {active.finished > 0 && (
              <TooltipRow
                value={String(active.finished)}
                label={active.finished === 1 ? 'session finished' : 'sessions finished'}
              />
            )}
            {SPAN_KINDS.every((k) => active.seconds[k] === 0) && (
              <div style={{ color: 'var(--text-secondary)' }}>
                {active.when === 'future' ? 'Still to come' : 'Nothing recorded'}
              </div>
            )}
          </ChartTooltip>
        )}
      </div>

      <div className="flex mt-2" aria-hidden>
        {buckets.map((b) => (
          <span
            key={b.id}
            className="flex-1 min-w-0 flex justify-center text-[11px] whitespace-nowrap"
            style={{
              color: b.when === 'now' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: b.when === 'now' ? 700 : 500,
            }}
          >
            {b.tick.slice(0, 1)}
            {/* Twelve month names do not fit side by side on a phone */}
            <span className={buckets.length === 12 ? 'hidden sm:inline' : undefined}>
              {b.tick.slice(1)}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

/** The same numbers as the chart, for reading exactly. */
export function BucketTable({ buckets, unit }: { buckets: Bucket[]; unit: string }) {
  const rows = buckets.filter((b) => SPAN_KINDS.some((k) => b.seconds[k] > 0))
  if (rows.length === 0) {
    return (
      <p className="py-10 text-center text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
        Nothing recorded yet.
      </p>
    )
  }
  return (
    <div className="max-h-[270px] overflow-auto" tabIndex={0} aria-label="Report as a table">
      <table className="w-full text-xs tabular-nums">
        <thead>
          <tr style={{ color: 'var(--text-secondary)' }}>
            <th scope="col" className="text-left font-semibold py-2 pr-3">
              {unit}
            </th>
            {SPAN_KINDS.map((k) => (
              <th key={k} scope="col" className="text-right font-semibold py-2 px-2">
                {KIND_META[k].label}
              </th>
            ))}
            <th scope="col" className="text-right font-semibold py-2 pl-2">
              Finished
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id} style={{ borderTop: '1px solid var(--border-card)' }}>
              <th scope="row" className="text-left font-semibold py-2 pr-3 whitespace-nowrap">
                {b.name}
              </th>
              {SPAN_KINDS.map((k) => (
                <td key={k} className="text-right py-2 px-2 whitespace-nowrap">
                  {b.seconds[k] > 0 ? formatMinutes(b.seconds[k]) : '–'}
                </td>
              ))}
              <td className="text-right py-2 pl-2" aria-label={plural(b.finished, 'session')}>
                {b.finished || '–'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
