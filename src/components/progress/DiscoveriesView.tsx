import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight, Lock, Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { Discovery, PersonalBest } from '../../utils/discoveries'
import type { ProgressRange } from '../../utils/progressStats'
import { soundEngine } from '../../utils/soundEngine'

interface DiscoveriesViewProps {
  discoveries: Discovery[]
  bests: PersonalBest[]
  opened: string[]
  lifetimeCoins: number
  onReveal: (id: string) => void
  onOpen: (range: ProgressRange, key: string) => void
}

export function DiscoveriesView({
  discoveries,
  bests,
  opened,
  lifetimeCoins,
  onReveal,
  onOpen,
}: DiscoveriesViewProps) {
  // Settled when the tab opens, so a card does not jump away as it is revealed
  const [order] = useState(() => {
    const rank = (d: Discovery) =>
      d.missing ? 3 - d.missing.have / d.missing.need : opened.includes(d.id) ? 1 : 0
    return [...discoveries].sort((a, b) => rank(a) - rank(b)).map((d) => d.id)
  })
  const answered = discoveries.filter((d) => !d.missing).length

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-4">
          <h2 className="font-display text-base font-bold">What your flock noticed</h2>
          <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {answered === discoveries.length
              ? 'Every question is answered. The answers keep up as your habits change.'
              : `${answered} of ${discoveries.length} questions answered. The rest open up as you focus.`}
          </p>
        </div>
        <div className="grid md:grid-cols-2 gap-4 items-start">
          {order.map((id) => {
            const discovery = discoveries.find((d) => d.id === id)
            return discovery ? (
              <DiscoveryCard
                key={id}
                discovery={discovery}
                isOpened={opened.includes(id)}
                onReveal={() => onReveal(id)}
              />
            ) : null
          })}
        </div>
      </section>

      {bests.length > 0 && (
        <section>
          <h2 className="font-display text-base font-bold mb-4">Personal bests</h2>
          <ul className="surface-card px-5 sm:px-6 py-2">
            {bests.map((best) => (
              <BestRow key={best.id} best={best} onOpen={onOpen} />
            ))}
            <li
              className="flex items-center gap-3 py-3.5 border-t text-sm"
              style={{ borderColor: 'var(--border-card)' }}
            >
              <span className="font-medium flex-1">Coins earned</span>
              <span className="font-display font-bold tabular-nums">
                {Math.floor(lifetimeCoins).toLocaleString('en-US')}
              </span>
              <span
                className="w-28 sm:w-36 text-xs font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                All time
              </span>
              <span className="w-4" />
            </li>
          </ul>
        </section>
      )}
    </div>
  )
}

function BestRow({
  best,
  onOpen,
}: {
  best: PersonalBest
  onOpen: DiscoveriesViewProps['onOpen']
}) {
  const content = (
    <>
      <span className="font-medium flex-1 text-left">{best.label}</span>
      <span className="font-display font-bold tabular-nums">{best.value}</span>
      <span
        className="w-28 sm:w-36 text-left text-xs font-medium"
        style={{ color: best.isNow ? 'var(--text-primary)' : 'var(--text-secondary)' }}
      >
        {best.when}
      </span>
    </>
  )
  return (
    <li
      className="[&:not(:first-child)]:border-t"
      style={{ borderColor: 'var(--border-card)' }}
    >
      {best.opens ? (
        <button
          type="button"
          onClick={() => onOpen(best.opens!.range, best.opens!.key)}
          className="group w-full flex items-center gap-3 py-3.5 text-sm cursor-pointer"
        >
          {content}
          <ChevronRight
            className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
            style={{ color: 'var(--text-secondary)' }}
          />
        </button>
      ) : (
        <div className="flex items-center gap-3 py-3.5 text-sm">
          {content}
          <span className="w-4" />
        </div>
      )}
    </li>
  )
}

function DiscoveryCard({
  discovery,
  isOpened,
  onReveal,
}: {
  discovery: Discovery
  isOpened: boolean
  onReveal: () => void
}) {
  const { question, missing, answer, detail, bars } = discovery

  if (missing) {
    return (
      <div
        className="rounded-[24px] border border-dashed p-5 sm:p-6"
        style={{ borderColor: 'var(--border-card)' }}
      >
        <h3
          className="font-display text-base font-bold flex items-start gap-2"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Lock className="w-3.5 h-3.5 mt-1.5 shrink-0" />
          {question}
        </h3>
        <div className="flex items-center gap-3 mt-4">
          <div
            className="flex-1 h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--bg-card-subtle)' }}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${(missing.have / missing.need) * 100}%`,
                backgroundColor: 'var(--chart-focus)',
              }}
            />
          </div>
        </div>
        <p className="text-xs font-medium mt-2" style={{ color: 'var(--text-secondary)' }}>
          {missing.have} of {missing.need} {missing.text}
        </p>
      </div>
    )
  }

  return (
    <div className="surface-card overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        {isOpened ? (
          <motion.div
            key="answer"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="p-5 sm:p-6"
          >
            <h3 className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {question}
            </h3>
            <p className="font-display text-2xl font-bold mt-1">{answer}</p>
            <p className="text-sm font-medium mt-1.5" style={{ color: 'var(--text-secondary)' }}>
              {detail}
            </p>
            {bars.length > 0 && <NoteBars bars={bars} />}
          </motion.div>
        ) : (
          <motion.button
            key="question"
            type="button"
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            onClick={() => {
              soundEngine.playCoin()
              onReveal()
            }}
            className="group w-full text-left p-5 sm:p-6 cursor-pointer"
          >
            <span className="font-display text-lg font-bold block">{question}</span>
            <span
              className="inline-flex items-center gap-1.5 text-sm font-semibold mt-3"
              style={{ color: 'var(--accent-reveal)' }}
            >
              <Sparkles className="w-4 h-4 transition-transform group-hover:rotate-12 group-hover:scale-110" />
              Tap to find out
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

/** A small picture of the evidence, with the answer picked out. */
function NoteBars({ bars }: { bars: Discovery['bars'] }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(...bars.map((b) => b.value), 1)
  const anyHighlight = bars.some((b) => b.highlight)
  return (
    <div className="mt-5">
      <div
        className="flex items-end gap-[3px] h-16"
        role="img"
        aria-label={bars.map((b) => b.text).join('. ')}
        onPointerLeave={() => setActive(null)}
      >
        {bars.map((bar, i) => (
          <span
            key={i}
            className="flex-1 min-w-0 h-full flex items-end justify-center"
            onPointerEnter={() => setActive(i)}
            onPointerDown={() => setActive(i)}
          >
            <span
              className="bar-grow w-full max-w-[56px] rounded-t-[4px] transition-opacity"
              style={{
                height: bar.value > 0 ? `max(3px, ${(bar.value / max) * 100}%)` : '1px',
                backgroundColor:
                  bar.highlight || !anyHighlight ? 'var(--chart-focus)' : 'var(--chart-context)',
                opacity: active === null || active === i ? 1 : 0.55,
              }}
            />
          </span>
        ))}
      </div>
      <div
        className="flex gap-[3px] pt-1.5 border-t text-[11px] font-medium h-6"
        style={{ borderColor: 'var(--chart-axis)', color: 'var(--text-secondary)' }}
        aria-hidden
      >
        {active !== null ? (
          <span className="truncate">{bars[active].text}</span>
        ) : (
          bars.map((bar, i) => (
            <span
              key={i}
              className={`flex-1 min-w-0 whitespace-nowrap flex ${bars.length > 12 ? '' : 'justify-center'}`}
            >
              {bar.label}
            </span>
          ))
        )}
      </div>
    </div>
  )
}
