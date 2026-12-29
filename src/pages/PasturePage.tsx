import { AnimatePresence, motion } from 'framer-motion'
import { Check, Coins, Fence, Home, Sparkles, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { MascotAvatar } from '../components/mascot/MascotAvatar'
import { PastureScene } from '../components/PastureScene'
import { TactileButton } from '../components/TactileButton'
import type {
  FarmDecorId,
  FarmState,
  InfrastructureId,
  SheepBreedId,
  TimerMode,
  TimerStatus,
} from '../types/pomodoro'
import {
  calculateFarmRates,
  FARM_DECOR_CATALOG,
  getBulkSheepCost,
  getFlockCapacity,
  getSheepdogCost,
  getUpgradeCost,
  INFRASTRUCTURE_CATALOG,
  MAX_SHEEPDOGS,
  SHEEP_BREEDS,
} from '../utils/farmEconomy'
import type { Coat } from '../utils/companions'
import { soundEngine } from '../utils/soundEngine'

/** The herding dogs out on the pasture are black and white. */
const COLLIE: Coat = {
  id: 'collie',
  label: 'Collie',
  main: '#4A4550',
  shade: '#322E38',
  soft: '#FFFDF8',
  accent: '#E76F51',
  limb: '#4A4550',
}

interface PasturePageProps {
  farm: FarmState
  mode: TimerMode
  status: TimerStatus
  darkMode: boolean
  recentCoinTick: number
  onBuySheep: (breed: SheepBreedId, count?: number) => boolean
  onBuySheepdog: () => boolean
  onUpgradeInfra: (id: InfrastructureId) => boolean
  onBuyDecor: (id: FarmDecorId) => boolean
  onGoToFocus: () => void
}

type MarketSection = 'flock' | 'buildings' | 'landscape' | 'economy'
type FlockSubTab = 'sheep' | 'dogs'

const SIDE_MENU: { id: MarketSection; label: string; hint: string; icon: typeof Home }[] = [
  { id: 'flock', label: 'Flock', hint: 'Sheep & dogs', icon: Sparkles },
  { id: 'buildings', label: 'Buildings', hint: '4 upgrades', icon: Home },
  { id: 'landscape', label: 'Landscape', hint: '5 scenery', icon: Fence },
  { id: 'economy', label: 'Economy', hint: 'Rates & boosts', icon: TrendingUp },
]

export function PasturePage({
  farm,
  mode,
  status,
  darkMode,
  recentCoinTick,
  onBuySheep,
  onBuySheepdog,
  onUpgradeInfra,
  onBuyDecor,
  onGoToFocus,
}: PasturePageProps) {
  const [section, setSection] = useState<MarketSection>('flock')
  const [flockTab, setFlockTab] = useState<FlockSubTab>('sheep')
  const [adoptQty, setAdoptQty] = useState<1 | 5>(1)

  const capacity = getFlockCapacity(farm.upgrades.barn ?? 1)
  const spaceLeft = Math.max(0, capacity - farm.sheep.length)
  const isFlockFull = spaceLeft === 0
  const rates = calculateFarmRates(farm)
  const dogCost = getSheepdogCost(farm)

  const breedOrder: SheepBreedId[] = ['lamb', 'woolly', 'merino', 'golden']
  const infraOrder: InfrastructureId[] = ['barn', 'windmill', 'pond', 'haystack']

  return (
    <div className="space-y-6">
      {/* Expansive Zoomed-Out Aerial 2.5D Pasture */}
      <PastureScene
        farm={farm}
        mode={mode}
        status={status}
        darkMode={darkMode}
        recentCoinTick={recentCoinTick}
        onGoToFocus={onGoToFocus}
      />

      {/* Calm Organized 2-Column Sub-Menu Market */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left Sub-Menu Rail */}
        <aside className="md:col-span-3">
          <div className="surface-card-sm p-2 flex md:flex-col gap-1 overflow-x-auto">
            {SIDE_MENU.map((item) => {
              const Icon = item.icon
              const active = section === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick()
                    setSection(item.id)
                  }}
                  className="relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left cursor-pointer shrink-0 transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--bg-card-subtle)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  <span
                    className="w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0 transition-colors"
                    style={{
                      backgroundColor: active ? 'rgba(47, 143, 99, 0.14)' : 'transparent',
                      color: active ? '#2F8F63' : 'var(--text-muted)',
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="leading-tight">
                    <div className="text-sm font-semibold whitespace-nowrap">{item.label}</div>
                    <div
                      className="text-[11px] font-medium hidden md:block"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {item.hint}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </aside>

        {/* Right Focused Sub-Menu Content */}
        <section className="md:col-span-9 surface-card p-5 sm:p-6 min-h-[280px]">
          <AnimatePresence mode="wait">
            {/* ==================== FLOCK (Sub-options: Sheep | Herding Dogs) ==================== */}
            {section === 'flock' && (
              <motion.div
                key="sec-flock"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">Flock</h2>
                    <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {farm.sheep.length} / {capacity} sheep roaming · +{rates.effectiveCoinsPerMin} coins/min
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Sub-menu toggle: Sheep | Dogs */}
                    <div
                      className="inline-flex p-1 rounded-full gap-0.5"
                      style={{ backgroundColor: 'var(--bg-card-subtle)' }}
                    >
                      {(
                        [
                          { id: 'sheep', label: 'Sheep' },
                          { id: 'dogs', label: 'Dogs' },
                        ] as { id: FlockSubTab; label: string }[]
                      ).map((t) => {
                        const active = flockTab === t.id
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick()
                              setFlockTab(t.id)
                            }}
                            className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors"
                            style={{
                              backgroundColor: active ? 'var(--bg-card)' : 'transparent',
                              color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                              boxShadow: active ? '0 1px 3px rgba(34,32,29,0.08)' : 'none',
                            }}
                          >
                            {t.label}
                          </button>
                        )
                      })}
                    </div>

                    {/* Quantity pill when adopting sheep */}
                    {flockTab === 'sheep' && (
                      <div
                        className="inline-flex p-1 rounded-full gap-0.5"
                        style={{ backgroundColor: 'var(--bg-card-subtle)' }}
                        title="Adopt 1 or 5 sheep at once"
                      >
                        {([1, 5] as const).map((q) => {
                          const active = adoptQty === q
                          return (
                            <button
                              key={q}
                              type="button"
                              onClick={() => {
                                soundEngine.playClick()
                                setAdoptQty(q)
                              }}
                              className="px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors"
                              style={{
                                backgroundColor: active ? '#2F8F63' : 'transparent',
                                color: active ? '#FFFFFF' : 'var(--text-secondary)',
                              }}
                            >
                              ×{q}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {flockTab === 'sheep' ? (
                  <div className="space-y-3">
                    {isFlockFull && (
                      <div
                        className="rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs font-semibold"
                        style={{ backgroundColor: 'rgba(217, 138, 43, 0.1)', color: '#B56E18' }}
                      >
                        <span>Barn is at capacity ({capacity} sheep).</span>
                        <button
                          type="button"
                          onClick={() => setSection('buildings')}
                          className="underline cursor-pointer"
                        >
                          Upgrade barn
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {breedOrder.map((breedId) => {
                        const meta = SHEEP_BREEDS[breedId]
                        const owned = farm.sheep.filter((s) => s.breed === breedId).length
                        const qty = adoptQty
                        const cost = getBulkSheepCost(breedId, qty, farm)
                        const hasRoom = spaceLeft >= qty
                        const canAfford = hasRoom && farm.coins >= cost

                        return (
                          <div
                            key={breedId}
                            className="rounded-2xl border p-4 flex flex-col justify-between gap-4"
                            style={{
                              backgroundColor: 'var(--bg-canvas)',
                              borderColor: 'var(--border-card)',
                            }}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div
                                  className="w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0"
                                  style={{
                                    backgroundColor: 'var(--bg-card)',
                                    borderColor: 'var(--border-card)',
                                  }}
                                >
                                  <MascotAvatar
                                    who="sheep"
                                    coat={{
                                      id: breedId,
                                      label: meta.name,
                                      main: meta.woolFill,
                                      shade: meta.woolShade,
                                      soft: meta.skinFill,
                                      accent: '#F4978E',
                                      limb: meta.skinFill,
                                      ink: '#FFF8EC',
                                    }}
                                    size={34}
                                  />
                                </div>
                                <div>
                                  <div className="font-display font-bold text-[15px] leading-tight">
                                    {meta.name}
                                  </div>
                                  <div
                                    className="text-xs font-medium mt-0.5"
                                    style={{ color: 'var(--text-secondary)' }}
                                  >
                                    +{meta.coinsPerMin} coins/min each
                                  </div>
                                </div>
                              </div>
                              <span
                                className="rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums shrink-0"
                                style={{
                                  backgroundColor: 'var(--bg-card-subtle)',
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                {owned} owned
                              </span>
                            </div>

                            <TactileButton
                              size="sm"
                              color={canAfford ? 'green' : 'neutral'}
                              fullWidth
                              disabled={!canAfford}
                              onClick={() => onBuySheep(breedId, qty)}
                            >
                              {!hasRoom
                                ? spaceLeft === 0
                                  ? 'Barn full'
                                  : `Need ${qty} spaces`
                                : `Adopt ${qty > 1 ? `×${qty}` : ''} · ${cost} coins`}
                            </TactileButton>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  <div
                    className="rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-card)',
                    }}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className="w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'rgba(59, 130, 166, 0.35)',
                        }}
                      >
                        <MascotAvatar who="dog" coat={COLLIE} size={42} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display font-bold text-base">
                            Border Collie Herding Dog
                          </h3>
                          <span
                            className="rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums"
                            style={{
                              backgroundColor: 'rgba(59, 130, 166, 0.12)',
                              color: '#3B82A6',
                            }}
                          >
                            {farm.sheepdogs}/{MAX_SHEEPDOGS}
                          </span>
                        </div>
                        <p
                          className="text-xs font-medium mt-1"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Orbits your herd on the pasture and adds +15% to all grazing coins.
                          First dog also unlocks Noodle as your study companion.
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 sm:w-44">
                      {dogCost === null ? (
                        <div className="rounded-full py-2 text-center text-xs font-semibold bg-[#2F8F63]/12 text-[#2F8F63]">
                          Max dogs adopted
                        </div>
                      ) : (
                        <TactileButton
                          size="sm"
                          color={farm.coins >= dogCost ? 'blue' : 'neutral'}
                          fullWidth
                          disabled={farm.coins < dogCost}
                          onClick={onBuySheepdog}
                        >
                          Adopt · {dogCost} coins
                        </TactileButton>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ==================== BUILDINGS (Infrastructure) ==================== */}
            {section === 'buildings' && (
              <motion.div
                key="sec-buildings"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="space-y-4"
              >
                <div>
                  <h2 className="font-display text-lg font-bold">Buildings</h2>
                  <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Upgrade your hilltop structures to expand herd capacity and multiply yields
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {infraOrder.map((id) => {
                    const meta = INFRASTRUCTURE_CATALOG[id]
                    const level = farm.upgrades[id] ?? 0
                    const nextCost = getUpgradeCost(id, farm)
                    const isMax = nextCost === null
                    const canAfford = !isMax && farm.coins >= nextCost

                    return (
                      <div
                        key={id}
                        className="rounded-2xl border p-4 flex flex-col justify-between gap-3.5"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-card)',
                        }}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5">
                              <span
                                className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                                style={{ backgroundColor: 'var(--bg-card)' }}
                              >
                                {meta.emoji}
                              </span>
                              <div>
                                <div className="font-display font-bold text-[15px]">
                                  {meta.name}
                                </div>
                                <div
                                  className="text-[11px] font-medium"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {meta.effectLabel(level)}
                                </div>
                              </div>
                            </div>
                            <span
                              className="text-[11px] font-semibold tabular-nums"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              Lv.{level}/{meta.maxLevel}
                            </span>
                          </div>

                          <div className="flex gap-1 my-2.5">
                            {Array.from({ length: meta.maxLevel }).map((_, i) => (
                              <div
                                key={i}
                                className="h-1.5 flex-1 rounded-full"
                                style={{
                                  backgroundColor:
                                    i < level ? '#2F8F63' : 'var(--border-card)',
                                }}
                              />
                            ))}
                          </div>

                          {!isMax && (
                            <div className="text-[11px] font-semibold text-[#2F8F63]">
                              Next: {meta.nextEffectLabel(level + 1)}
                            </div>
                          )}
                        </div>

                        {isMax ? (
                          <div className="rounded-full py-2 text-center text-xs font-semibold bg-[#2F8F63]/12 text-[#2F8F63]">
                            Fully upgraded
                          </div>
                        ) : (
                          <TactileButton
                            size="sm"
                            color={canAfford ? 'orange' : 'neutral'}
                            fullWidth
                            disabled={!canAfford}
                            onClick={() => onUpgradeInfra(id)}
                          >
                            {level === 0 ? 'Build' : 'Upgrade'} · {nextCost} coins
                          </TactileButton>
                        )}
                      </div>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {/* ==================== LANDSCAPE (Scenery) ==================== */}
            {section === 'landscape' && (
              <motion.div
                key="sec-landscape"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="space-y-4"
              >
                <div>
                  <h2 className="font-display text-lg font-bold">Landscape</h2>
                  <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Add natural features across the valley for permanent coin multipliers
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {FARM_DECOR_CATALOG.map((item) => {
                    const owned = farm.decor.includes(item.id)
                    const canAfford = !owned && farm.coins >= item.cost

                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border p-4 flex flex-col justify-between gap-3"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: owned ? 'rgba(47, 143, 99, 0.35)' : 'var(--border-card)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <span
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                              style={{ backgroundColor: 'var(--bg-card)' }}
                            >
                              {item.emoji}
                            </span>
                            <div>
                              <div className="font-display font-bold text-[15px] leading-tight">
                                {item.name}
                              </div>
                              <div className="text-[11px] font-semibold text-[#2F8F63] mt-0.5">
                                +{item.bonusPct}% farm coins
                              </div>
                            </div>
                          </div>
                        </div>

                        {owned ? (
                          <div className="rounded-full py-2 text-center text-xs font-semibold bg-[#2F8F63]/12 text-[#2F8F63] inline-flex items-center justify-center gap-1.5">
                            <Check className="w-3.5 h-3.5" />
                            Placed
                          </div>
                        ) : (
                          <TactileButton
                            size="sm"
                            color={canAfford ? 'purple' : 'neutral'}
                            fullWidth
                            disabled={!canAfford}
                            onClick={() => onBuyDecor(item.id)}
                          >
                            Place · {item.cost} coins
                          </TactileButton>
                        )}
                      </div>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {/* ==================== ECONOMY SUMMARY ==================== */}
            {section === 'economy' && (
              <motion.div
                key="sec-economy"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="space-y-4"
              >
                <div>
                  <h2 className="font-display text-lg font-bold">Economy breakdown</h2>
                  <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Live grazing yield and multiplier bonuses across your estate
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div
                    className="rounded-2xl border p-4"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-card)' }}
                  >
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Total yield
                    </div>
                    <div className="font-display text-2xl font-bold tabular-nums mt-1 text-[#2F8F63]">
                      +{rates.effectiveCoinsPerMin}
                    </div>
                    <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      coins per focused minute
                    </div>
                  </div>

                  <div
                    className="rounded-2xl border p-4"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-card)' }}
                  >
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Total multiplier
                    </div>
                    <div className="font-display text-2xl font-bold tabular-nums mt-1">
                      ×{rates.multiplier.toFixed(2)}
                    </div>
                    <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      base {rates.baseCoinsPerMin} coins/min
                    </div>
                  </div>

                  <div
                    className="rounded-2xl border p-4"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-card)' }}
                  >
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Lifetime coins
                    </div>
                    <div className="font-display text-2xl font-bold tabular-nums mt-1 inline-flex items-center gap-1.5 text-[#B47818] dark:text-[#F0C165]">
                      <Coins className="w-4 h-4 text-[#D4912A]" />
                      {Math.floor(farm.lifetimeCoins)}
                    </div>
                    <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      +{rates.completionBonusBase} base harvest bonus
                    </div>
                  </div>
                </div>

                <div
                  className="rounded-2xl border divide-y"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-card)' }}
                >
                  {[
                    { label: 'Herding dogs', value: `+${rates.dogBonusPct}%`, sub: `${farm.sheepdogs} patrolling` },
                    { label: 'Windmill', value: `+${rates.windmillBonusPct}%`, sub: `Lv.${farm.upgrades.windmill ?? 0}` },
                    { label: 'Golden haystack', value: `+${rates.haystackBonusPct}%`, sub: `Lv.${farm.upgrades.haystack ?? 0}` },
                    { label: 'Landscape scenery', value: `+${rates.decorBonusPct}%`, sub: `${farm.decor.length} placed` },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between px-4 py-3 text-sm"
                      style={{ borderColor: 'var(--border-card)' }}
                    >
                      <div>
                        <span className="font-semibold">{row.label}</span>
                        <span className="ml-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                          {row.sub}
                        </span>
                      </div>
                      <span className="font-display font-bold tabular-nums text-[#2F8F63]">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </div>
  )
}
