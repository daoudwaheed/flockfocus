import { useEffect, useRef, useState, type PointerEvent } from 'react'
import {
  FIRST_WEEKDAY,
  formatDay,
  formatHour,
  formatHourRange,
  formatMinutes,
  plural,
  toDate,
  type History,
  type HourGrid,
  type Period,
} from '../../utils/progressStats'
import { ChartTooltip, TooltipRow } from './ChartTooltip'
import { getHeatColor } from './kinds'

function HeatLegend({ max }: { max: number }) {
  return (
    <div
      className="flex items-center gap-1.5 text-[11px] font-medium"
      style={{ color: 'var(--text-secondary)' }}
    >
      <span>0</span>
      {[0, 1, 2, 3, 4, 5].map((level) => (
        <span
          key={level}
          className="w-3 h-3 rounded-[3px]"
          style={{ backgroundColor: getHeatColor(level, 5) }}
        />
      ))}
      <span>{formatMinutes(max)}</span>
    </div>
  )
}

/** Finds the cell under the pointer, so hundreds of cells can share one handler. */
function useCellHover() {
  const [cell, setCell] = useState<{ row: number; column: number } | null>(null)
  const track = (e: PointerEvent) => {
    const found = (e.target as HTMLElement).closest<HTMLElement>('[data-cell]')
    if (!found) return setCell(null)
    const [row, column] = found.dataset.cell!.split(',').map(Number)
    setCell((prev) => (prev?.row === row && prev.column === column ? prev : { row, column }))
  }
  return {
    cell,
    handlers: {
      onPointerMove: track,
      onPointerDown: track,
      onPointerLeave: (e: PointerEvent) => {
        if (e.pointerType === 'mouse') setCell(null)
      },
    },
  }
}

/** Weekdays down, hours across. */
export function HourGridChart({ grid }: { grid: HourGrid }) {
  const { cell, handlers } = useCellHover()
  const columns = grid.rows[0].cells.length
  const value = cell ? grid.rows[cell.row].cells[cell.column] : null
  const { busiest } = grid
  const summary = busiest
    ? `${busiest.name}, ${formatHourRange(busiest.hour, busiest.hour + 1)}`
    : null

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-4">
        <div>
          <h2 className="font-display text-base font-bold">When you focus</h2>
          <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {summary ? (
              <>
                Busiest hour: {summary} ({formatMinutes(busiest!.sec)}
                {grid.isAverage ? ' on average' : ''})
              </>
            ) : (
              'Nothing recorded yet'
            )}
          </p>
        </div>
        <HeatLegend max={grid.max} />
      </div>

      <div
        className="relative"
        role="img"
        aria-label={`Focus by day and hour. ${summary ? `Busiest: ${summary}.` : 'Nothing recorded.'}`}
      >
        <div
          className="grid gap-[3px]"
          style={{ gridTemplateColumns: `34px repeat(${columns}, minmax(0, 1fr))` }}
          {...handlers}
        >
          {grid.rows.map((row, r) => [
            <span
              key={`label-${r}`}
              className="text-[11px] font-medium self-center"
              style={{ color: 'var(--text-secondary)' }}
            >
              {row.label}
            </span>,
            ...row.cells.map((sec, c) => (
              <span
                key={`${r}-${c}`}
                data-cell={`${r},${c}`}
                className="h-5 sm:h-[22px] rounded-[4px]"
                style={{
                  backgroundColor: getHeatColor(sec ?? 0, grid.max),
                  opacity: sec === null ? 0.4 : 1,
                  boxShadow:
                    cell?.row === r && cell.column === c
                      ? '0 0 0 1.5px var(--text-primary)'
                      : undefined,
                }}
              />
            )),
          ])}
          <span />
          {grid.rows[0].cells.map((_, c) => {
            const hour = grid.from + c
            return (
              <span
                key={hour}
                className="text-[11px] font-medium pt-1 whitespace-nowrap w-0"
                style={{ color: 'var(--text-secondary)' }}
              >
                {hour % 3 === 0 && c < columns - 1 ? formatHour(hour) : ''}
              </span>
            )
          })}
        </div>

        {cell && (
          <ChartTooltip
            x={(cell.column + 1.5) / (columns + 1)}
            top={`${cell.row * 25 - 6}px`}
            title={`${grid.rows[cell.row].name}, ${formatHourRange(
              grid.from + cell.column,
              grid.from + cell.column + 1
            )}`}
          >
            {value === null ? (
              <div style={{ color: 'var(--text-secondary)' }}>Still to come</div>
            ) : (
              <TooltipRow
                color="var(--chart-focus)"
                value={formatMinutes(value)}
                label={grid.isAverage ? 'focus on average' : 'focus'}
              />
            )}
          </ChartTooltip>
        )}
      </div>
    </div>
  )
}

/** Every day of the year as a small square. */
export function YearCalendar({
  history,
  period,
  todayKey,
  onOpenDay,
}: {
  history: History
  period: Period
  todayKey: string
  onOpenDay: (key: string) => void
}) {
  const { cell, handlers } = useCellHover()
  const scrollRef = useRef<HTMLDivElement>(null)
  const focusOf = (key: string) => history[key]?.netFocusSec ?? 0
  const max = Math.max(...period.keys.map(focusOf))
  const days = period.keys.filter((k) => focusOf(k) > 0).length

  // Column 0 is the week holding January 1st
  const lead = (toDate(period.keys[0]).getDay() - FIRST_WEEKDAY + 7) % 7
  const weeks = Math.ceil((lead + period.keys.length) / 7)
  const activeKey = cell ? period.keys[cell.column * 7 + cell.row - lead] : undefined

  // On a phone the year is wider than the screen, so begin at the latest days
  useEffect(() => {
    const box = scrollRef.current
    if (!box) return
    const today = period.keys.indexOf(todayKey)
    const at = today === -1 ? 1 : (today + lead) / (weeks * 7)
    box.scrollLeft = at * box.scrollWidth - box.clientWidth * 0.8
  }, [period.keys, todayKey, lead, weeks])

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-4">
        <div>
          <h2 className="font-display text-base font-bold">Every day of {period.title}</h2>
          <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {activeKey
              ? `${formatDay(activeKey)}: ${formatMinutes(focusOf(activeKey))} of focus`
              : `${plural(days, 'day')} with focus. Pick one to open it.`}
          </p>
        </div>
        <HeatLegend max={max} />
      </div>

      <div ref={scrollRef} className="overflow-x-auto pb-1">
        <div className="min-w-[640px]">
          <div
            className="grid text-[11px] font-medium mb-1 h-4"
            style={{
              gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))`,
              color: 'var(--text-secondary)',
            }}
            aria-hidden
          >
            {period.keys.map((key, i) =>
              key.endsWith('-01') ? (
                <span
                  key={key}
                  className="w-0 whitespace-nowrap"
                  style={{ gridColumnStart: Math.floor((i + lead) / 7) + 1, gridRow: 1 }}
                >
                  {toDate(key).toLocaleDateString('en-US', { month: 'short' })}
                </span>
              ) : null
            )}
          </div>
          <div
            className="grid gap-[3px]"
            style={{
              gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))`,
              gridTemplateRows: 'repeat(7, auto)',
              gridAutoFlow: 'column',
            }}
            role="img"
            aria-label={`Focus on each day of ${period.title}: ${plural(days, 'day')} with focus, ${formatMinutes(max)} at most.`}
            {...handlers}
          >
            {period.keys.map((key, i) => (
              <span
                key={key}
                data-cell={`${(i + lead) % 7},${Math.floor((i + lead) / 7)}`}
                onClick={() => focusOf(key) > 0 && onOpenDay(key)}
                className={`aspect-square rounded-[3px] ${focusOf(key) > 0 ? 'cursor-pointer' : ''}`}
                style={{
                  gridRow: ((i + lead) % 7) + 1,
                  gridColumn: Math.floor((i + lead) / 7) + 1,
                  backgroundColor: getHeatColor(focusOf(key), max),
                  opacity: key > todayKey ? 0.4 : 1,
                  boxShadow:
                    key === activeKey || key === todayKey
                      ? `0 0 0 1.5px var(${key === activeKey ? '--text-primary' : '--text-secondary'})`
                      : undefined,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
