import { ArrowDown, ArrowUp, BarChart3, Sparkles, Table2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import type { SpanKind } from '../../types/pomodoro'
import {
  createEmptyDayStats,
  formatEndTime,
  getEfficiencyBadge,
  getTodayKey,
} from '../../utils/formatTime'
import {
  compareWithPrevious,
  formatMinutes,
  getBuckets,
  getFocusScore,
  getHeadline,
  getHourGrid,
  getMedian,
  getPeriod,
  getRecordedKeys,
  getSessions,
  getTasks,
  plural,
  SPAN_KINDS,
  sumDays,
  type Comparison,
  type History,
  type Period,
  type ProgressRange,
  type TaskTotal,
  type Totals,
} from '../../utils/progressStats'
import { BarChart, BucketTable } from './BarChart'
import { DayTimeline } from './DayTimeline'
import { HourGridChart, YearCalendar } from './HeatCharts'
import { KIND_META } from './kinds'

/** What the timer is doing this second, if it is doing anything. */
export interface LiveTimer {
  kind: SpanKind
  /** Focus in the session that has not been logged yet. */
  focusSec: number
  task: string
}

interface ReportViewProps {
  history: History
  period: Period
  now: Date
  live: LiveTimer | null
  onOpen: (range: ProgressRange, key: string) => void
  onResetToday: () => void
}

export function ReportView({ history, period, now, live, onOpen, onResetToday }: ReportViewProps) {
  const [extraKinds, setExtraKinds] = useState<SpanKind[]>(['wasted'])
  const [asTable, setAsTable] = useState(false)

  const todayKey = getTodayKey(now)
  const { range } = period
  const report = useMemo(() => {
    const previous = getPeriod(range, period.offset - 1, todayKey)
    const firstKey = getRecordedKeys(history)[0] ?? todayKey
    return {
      totals: sumDays(history, period.keys),
      before: sumDays(history, previous.keys),
      buckets: getBuckets(history, period, now),
      comparison: compareWithPrevious(history, period, now),
      headline: getHeadline(history, period, now),
      // Days before the first session ever do not count as missed
      elapsedDays: period.keys.filter((k) => k <= todayKey && k >= firstKey).length,
      firstKey,
      grid: range === 'day' ? null : getHourGrid(history, period, now),
    }
  }, [history, period, range, todayKey, now])
  const { totals, before, buckets, comparison, headline, elapsedDays, firstKey, grid } = report

  const tasks = useMemo(
    () =>
      getTasks(
        history,
        period.keys,
        live && period.isCurrent ? { task: live.task, sec: live.focusSec } : undefined
      ),
    [history, period, live]
  )

  const shown = SPAN_KINDS.filter((k) => k === 'focus' || extraKinds.includes(k))
  const average = useMemo(() => {
    if (range === 'day') return null
    // Only what has happened, and since the first session ever
    const precision = range === 'year' ? 7 : 10
    const since = firstKey.slice(0, precision)
    const counted = buckets.filter(
      (b) => b.when !== 'future' && b.opens && b.opens.key.slice(0, precision) >= since
    )
    if (counted.length < 2 || totals.focus === 0) return null
    return {
      sec: totals.focus / counted.length,
      label: range === 'year' ? 'Focus per month' : 'Focus per day',
    }
  }, [buckets, firstKey, range, totals.focus])

  const beforeName = getBeforeName(period, todayKey)
  const day = history[period.keys[0]] ?? createEmptyDayStats(period.keys[0])
  const isEmpty = SPAN_KINDS.every((k) => totals[k] === 0)

  return (
    <div className="space-y-5">
      <section className="surface-card relative p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 mb-9">
          <div>
            <div className="flex flex-wrap items-baseline gap-x-2.5 pr-9 sm:pr-0">
              <span className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
                {formatMinutes(totals.focus)}
              </span>
              <span className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                of focus
              </span>
              {live && period.isCurrent && <LiveDot kind={live.kind} />}
            </div>
            <ComparisonLine focusSec={totals.focus} comparison={comparison} />
            {headline && (
              <p className="flex items-start gap-1.5 text-sm font-semibold mt-1.5">
                <Sparkles className="w-3.5 h-3.5 mt-[3px] shrink-0" style={{ color: 'var(--accent-coin)' }} />
                {headline}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-0.5 sm:gap-1.5">
            {SPAN_KINDS.map((kind) => (
              <LegendChip
                key={kind}
                kind={kind}
                on={shown.includes(kind)}
                onToggle={
                  kind === 'focus' || asTable
                    ? undefined
                    : () =>
                        setExtraKinds((prev) =>
                          prev.includes(kind) ? prev.filter((k) => k !== kind) : [...prev, kind]
                        )
                }
              />
            ))}
            <button
              type="button"
              onClick={() => setAsTable((v) => !v)}
              aria-label={asTable ? 'Show as a chart' : 'Show as a table'}
              title={asTable ? 'Show as a chart' : 'Show as a table'}
              className="absolute top-5 right-5 sm:static w-7 h-7 sm:ml-1 rounded-full inline-flex items-center justify-center cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card-subtle)', color: 'var(--text-secondary)' }}
            >
              {asTable ? <BarChart3 className="w-3.5 h-3.5" /> : <Table2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {asTable ? (
          <BucketTable
            buckets={buckets}
            unit={range === 'day' ? 'Hour' : range === 'year' ? 'Month' : 'Day'}
          />
        ) : (
          <BarChart
            // New bars grow in when the period changes
            key={`${range}${period.offset}`}
            buckets={buckets}
            shown={shown}
            average={average}
            onOpen={(b) => b.opens && onOpen(b.opens.range, b.opens.key)}
          />
        )}
      </section>

      {!isEmpty && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Tiles
              totals={totals}
              before={before}
              beforeName={beforeName}
              elapsedDays={elapsedDays}
              daySessions={range === 'day' ? getSessions(day) : null}
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <TimeSplit totals={totals} />
            <TaskList tasks={tasks} />
          </div>

          {range === 'day' && (
            <DayTimeline
              day={day}
              isToday={day.dateKey === todayKey}
              now={now}
              onReset={onResetToday}
            />
          )}

          {range === 'year' && (
            <section className="surface-card p-5 sm:p-6">
              <YearCalendar
                history={history}
                period={period}
                todayKey={todayKey}
                onOpenDay={(key) => onOpen('day', key)}
              />
            </section>
          )}

          {grid && (
            <section className="surface-card p-5 sm:p-6">
              <HourGridChart grid={grid} />
            </section>
          )}
        </>
      )}
    </div>
  )
}

/** Says when the period before this one was. */
function getBeforeName(period: Period, todayKey: string): string {
  if (period.range === 'month' || period.range === 'year') {
    return `in ${getPeriod(period.range, period.offset - 1, todayKey).title}`
  }
  if (period.isCurrent) return period.range === 'day' ? 'yesterday' : 'last week'
  return `the ${period.range} before`
}

function LiveDot({ kind }: { kind: SpanKind }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold self-center">
      <span
        className="w-2 h-2 rounded-full animate-pulse"
        style={{ backgroundColor: KIND_META[kind].color }}
      />
      Live
    </span>
  )
}

function ComparisonLine({
  focusSec,
  comparison,
}: {
  focusSec: number
  comparison: Comparison | null
}) {
  if (!comparison) return null
  const diff = focusSec - comparison.previousSec
  const same = Math.abs(diff) < 60
  const Icon = diff > 0 ? ArrowUp : ArrowDown
  return (
    <p
      className="flex items-center gap-1 text-sm font-medium mt-1.5"
      style={{ color: 'var(--text-secondary)' }}
    >
      {same ? (
        `The same as ${comparison.label}`
      ) : (
        <>
          <Icon
            className="w-3.5 h-3.5 shrink-0 stroke-[2.5]"
            style={{ color: diff > 0 ? 'var(--chart-focus)' : 'var(--text-secondary)' }}
          />
          {formatMinutes(Math.abs(diff))} {diff > 0 ? 'more' : 'less'} than {comparison.label}
        </>
      )}
    </p>
  )
}

function LegendChip({
  kind,
  on,
  onToggle,
}: {
  kind: SpanKind
  on: boolean
  onToggle?: () => void
}) {
  const { label, color } = KIND_META[kind]
  const content = (
    <>
      <span
        className="w-2.5 h-2.5 rounded-[3px]"
        style={{
          backgroundColor: on ? color : 'transparent',
          boxShadow: `inset 0 0 0 1.5px ${color}`,
        }}
      />
      {label}
    </>
  )
  const className = 'inline-flex items-center gap-1.5 rounded-full px-2 sm:px-2.5 h-7 text-xs font-semibold'
  const style = {
    color: on ? 'var(--text-primary)' : 'var(--text-secondary)',
    backgroundColor: on ? 'var(--bg-card-subtle)' : 'transparent',
  }
  if (!onToggle) {
    return (
      <span className={className} style={{ ...style, color: 'var(--text-primary)' }}>
        {content}
      </span>
    )
  }
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onToggle}
      title={`${on ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
      className={`${className} cursor-pointer`}
      style={style}
    >
      {content}
    </button>
  )
}

function Tiles({
  totals,
  before,
  beforeName,
  elapsedDays,
  daySessions,
}: {
  totals: Totals
  before: Totals
  beforeName: string
  elapsedDays: number
  daySessions: ReturnType<typeof getSessions> | null
}) {
  const rate = (t: Totals) => (t.started > 0 ? Math.round((t.finished / t.started) * 100) : null)
  const versus = (mine: string, theirs: number | null) =>
    theirs === null ? mine : `${mine} (${theirs}% ${beforeName})`

  const score = getFocusScore(totals)
  const longest = Math.max(0, ...totals.lengths)
  const firstStart = daySessions?.[0]?.startedAt
  const lastEnd = daySessions?.[daySessions.length - 1]?.endedAt

  return (
    <>
      <Tile
        label="Sessions finished"
        value={totals.started > 0 ? `${totals.finished} of ${totals.started}` : '–'}
        note={
          totals.started > 0
            ? versus(`${rate(totals)}%`, rate(before))
            : 'None ended yet'
        }
      />
      <Tile
        label="Focus score"
        value={score === null ? '–' : `${score}%`}
        note={versus(
          getEfficiencyBadge(score ?? 100, totals.focus).label,
          getFocusScore(before)
        )}
      />
      <Tile
        label="Typical session"
        value={totals.lengths.length > 0 ? formatMinutes(getMedian(totals.lengths)) : '–'}
        note={longest > 0 ? `Longest ${formatMinutes(longest)}` : 'None ended yet'}
      />
      {daySessions ? (
        <Tile
          label="First start"
          value={firstStart ? formatEndTime(firstStart) : '–'}
          note={lastEnd ? `Last session ended ${formatEndTime(lastEnd)}` : 'None ended yet'}
        />
      ) : (
        <Tile
          label="Days with focus"
          value={`${totals.activeDays} of ${elapsedDays}`}
          note={`+${totals.coins.toLocaleString('en-US')} coins earned`}
        />
      )}
    </>
  )
}

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="surface-card-sm p-4 sm:p-5">
      <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
        {label}
      </div>
      <div className="font-display text-2xl font-bold mt-1">{value}</div>
      <div className="text-xs font-medium mt-1" style={{ color: 'var(--text-secondary)' }}>
        {note}
      </div>
    </div>
  )
}

function SectionCard({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="surface-card p-5 sm:p-6">
      <h2 className="font-display text-base font-bold">{title}</h2>
      <p className="text-xs font-medium mt-0.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
        {note}
      </p>
      {children}
    </section>
  )
}

function TimeSplit({ totals }: { totals: Totals }) {
  const all = SPAN_KINDS.reduce((acc, k) => acc + totals[k], 0)
  const share = (sec: number) => {
    const pct = (sec / all) * 100
    return pct > 0 && pct < 1 ? '<1%' : `${Math.round(pct)}%`
  }
  const waste = [
    { label: 'Breaks that ran over', sec: totals.waste.breakOvertimeSec },
    { label: 'Abandoned sessions', sec: totals.waste.abandonedSec },
    { label: 'Other tabs', sec: totals.waste.tabAwaySec },
    { label: 'Logged distractions', sec: totals.waste.manualDistractionSec },
  ].filter((w) => w.sec > 0)

  return (
    <SectionCard title="Where the time went" note={`${formatMinutes(all)} tracked`}>
      <div className="flex gap-[2px] h-2 rounded-full overflow-hidden mb-4" aria-hidden>
        {SPAN_KINDS.filter((k) => totals[k] > 0).map((k) => (
          <span
            key={k}
            className="h-full"
            style={{ flex: `${totals[k]} 0 2px`, backgroundColor: KIND_META[k].color }}
          />
        ))}
      </div>
      <ul className="space-y-2.5 text-sm">
        {SPAN_KINDS.map((k) => (
          <li key={k}>
            <div className="flex items-center gap-2.5">
              <span
                className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                style={{ backgroundColor: KIND_META[k].color }}
              />
              <span className="font-medium flex-1">{KIND_META[k].label}</span>
              <span className="font-bold tabular-nums">{formatMinutes(totals[k])}</span>
              <span
                className="w-10 text-right text-xs font-medium tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                {share(totals[k])}
              </span>
            </div>
            {k === 'wasted' && waste.length > 0 && (
              <ul className="mt-2 ml-5 space-y-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                {waste.map((w) => (
                  <li key={w.label} className="flex font-medium">
                    <span className="flex-1">{w.label}</span>
                    <span className="tabular-nums">{formatMinutes(w.sec)}</span>
                    <span className="w-10 ml-2.5" />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs font-medium mt-4" style={{ color: 'var(--text-secondary)' }}>
        Focus score is focus against pauses and wasted time. Breaks do not count against you.
      </p>
    </SectionCard>
  )
}

const MAX_TASKS = 6

function TaskList({ tasks }: { tasks: TaskTotal[] }) {
  const named = tasks.filter((t) => t.name !== null)
  const unnamed = tasks.find((t) => t.name === null)
  const visible = named.slice(0, named.length > MAX_TASKS ? MAX_TASKS - 1 : MAX_TASKS)
  const rest = named.slice(visible.length)
  const rows = [
    ...visible.map((t) => ({ ...t, name: t.name! })),
    ...(rest.length > 0
      ? [
          {
            name: plural(rest.length, 'other task'),
            sec: rest.reduce((a, t) => a + t.sec, 0),
            sessions: rest.reduce((a, t) => a + t.sessions, 0),
          },
        ]
      : []),
    ...(unnamed && named.length > 0 ? [{ ...unnamed, name: 'No name given' }] : []),
  ]
  const longest = Math.max(1, ...rows.map((r) => r.sec))

  return (
    <SectionCard
      title="What you worked on"
      note={
        named.length > 0
          ? plural(named.length, 'named task')
          : 'Name your task on the Focus page and it shows up here'
      }
    >
      {rows.length === 0 ? (
        <div
          className="py-10 px-4 rounded-2xl border border-dashed text-center text-sm font-medium"
          style={{ borderColor: 'var(--border-card)', color: 'var(--text-secondary)' }}
        >
          {unnamed ? `${plural(unnamed.sessions, 'session')} without a name` : 'No sessions ended yet'}
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.name}>
              <div className="flex items-baseline gap-3 text-sm mb-1.5">
                <span className="font-medium truncate flex-1">{row.name}</span>
                <span className="text-xs font-medium shrink-0" style={{ color: 'var(--text-secondary)' }}>
                  {plural(row.sessions, 'session')}
                </span>
                <span className="font-bold tabular-nums shrink-0">{formatMinutes(row.sec)}</span>
              </div>
              <div
                className="h-1.5 rounded-r-full"
                style={{
                  width: `max(3px, ${(row.sec / longest) * 100}%)`,
                  backgroundColor: 'var(--chart-focus)',
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}
