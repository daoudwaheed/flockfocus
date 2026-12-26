import type {
  CompanionSpecies,
  FarmDecorId,
  FarmState,
  InfrastructureId,
  SheepBreedId,
} from '../types/pomodoro'

export interface SheepBreedMeta {
  id: SheepBreedId
  name: string
  tagline: string
  baseCost: number
  costStep: number
  coinsPerMin: number
  woolFill: string
  woolShade: string
  skinFill: string
  accent: string
  sizeScale: number
  badge: string
}

export const SHEEP_BREEDS: Record<SheepBreedId, SheepBreedMeta> = {
  lamb: {
    id: 'lamb',
    name: 'Cloud Lamb',
    tagline: 'Small, bouncy, quick to adopt',
    baseCost: 25,
    costStep: 4,
    coinsPerMin: 3,
    woolFill: '#FFFDF8',
    woolShade: '#EDE3D3',
    skinFill: '#353136',
    accent: '#D97B6C',
    sizeScale: 0.78,
    badge: 'Starter Pick',
  },
  woolly: {
    id: 'woolly',
    name: 'Meadow Sheep',
    tagline: 'Fluffy white wool & dark hooves',
    baseCost: 50,
    costStep: 8,
    coinsPerMin: 6,
    woolFill: '#FFFDF9',
    woolShade: '#E7DCC8',
    skinFill: '#2E2A30',
    accent: '#2F8F63',
    sizeScale: 1,
    badge: 'Classic',
  },
  merino: {
    id: 'merino',
    name: 'Merino Scholar',
    tagline: 'Extra thick cozy cream fleece',
    baseCost: 130,
    costStep: 18,
    coinsPerMin: 14,
    woolFill: '#FFF7E4',
    woolShade: '#E5D3B3',
    skinFill: '#362D29',
    accent: '#3B82A6',
    sizeScale: 1.12,
    badge: 'High Yield',
  },
  golden: {
    id: 'golden',
    name: 'Golden Fleece',
    tagline: 'Legendary shimmering pasture star',
    baseCost: 340,
    costStep: 45,
    coinsPerMin: 32,
    woolFill: '#FFE994',
    woolShade: '#E8B838',
    skinFill: '#332920',
    accent: '#D4912A',
    sizeScale: 1.16,
    badge: 'Rare',
  },
}

export const SHEEP_NAMES = [
  'Woolly',
  'Mochi',
  'Cloud',
  'Clover',
  'Marshmallow',
  'Bramble',
  'Nimbus',
  'Sprout',
  'Pebble',
  'Cotton',
  'Daisy',
  'Waffles',
  'Truffle',
  'Pudding',
  'Biscuit',
  'Maple',
  'Acorn',
  'Fluffy',
]

export interface InfrastructureMeta {
  id: InfrastructureId
  name: string
  emoji: string
  description: string
  maxLevel: number
  costs: number[] // cost to upgrade TO level (index 0 => lv 1, index 1 => lv 2...)
  effectLabel: (level: number) => string
  nextEffectLabel: (nextLevel: number) => string
}

export const INFRASTRUCTURE_CATALOG: Record<InfrastructureId, InfrastructureMeta> = {
  barn: {
    id: 'barn',
    name: 'Red Study Barn',
    emoji: '🏠',
    description: 'Expands cozy pasture shelter so more sheep can graze together.',
    maxLevel: 5,
    costs: [0, 110, 240, 450, 780],
    effectLabel: (lv) => `Holds up to ${getFlockCapacity(lv)} sheep`,
    nextEffectLabel: (lv) => `Capacity → ${getFlockCapacity(lv)} sheep`,
  },
  windmill: {
    id: 'windmill',
    name: 'Breezy Windmill',
    emoji: '🌬️',
    description: 'Spins over the hills, multiplying every sheep’s grazing coins.',
    maxLevel: 5,
    costs: [95, 210, 380, 620, 960],
    effectLabel: (lv) =>
      lv === 0 ? 'Not built yet' : `+${lv * 20}% all grazing coins`,
    nextEffectLabel: (lv) => `+${lv * 20}% all grazing coins`,
  },
  pond: {
    id: 'pond',
    name: 'Clover Pond',
    emoji: '💧',
    description: 'Fresh spring water gives huge harvest bonuses when finishing Focus.',
    maxLevel: 5,
    costs: [80, 175, 320, 520, 820],
    effectLabel: (lv) =>
      lv === 0 ? 'Not built yet' : `+${lv * 25} 🪙 focus harvest bonus`,
    nextEffectLabel: (lv) => `+${lv * 25} 🪙 per completed Focus`,
  },
  haystack: {
    id: 'haystack',
    name: 'Golden Haystack',
    emoji: '🌾',
    description: 'Sweet golden hay boosts overall coin yield across the entire farm.',
    maxLevel: 4,
    costs: [120, 260, 460, 760],
    effectLabel: (lv) =>
      lv === 0 ? 'Not built yet' : `+${lv * 15}% global farm bonus`,
    nextEffectLabel: (lv) => `+${lv * 15}% global farm bonus`,
  },
}

export interface FarmDecorMeta {
  id: FarmDecorId
  name: string
  emoji: string
  cost: number
  bonusPct: number
  description: string
}

export const FARM_DECOR_CATALOG: FarmDecorMeta[] = [
  {
    id: 'flowerbed',
    name: 'Wildflower Patch',
    emoji: '🌼',
    cost: 40,
    bonusPct: 5,
    description: 'Daisies & lavender blooms on the pasture (+5% coins).',
  },
  {
    id: 'orchard',
    name: 'Apple Orchard',
    emoji: '🍎',
    cost: 90,
    bonusPct: 8,
    description: 'Lush apple trees shading the ridge (+8% coins).',
  },
  {
    id: 'beehives',
    name: 'Honey Beehives',
    emoji: '🐝',
    cost: 150,
    bonusPct: 10,
    description: 'Cozy wooden hives with buzzing bees (+10% coins).',
  },
  {
    id: 'well',
    name: 'Stone Wishing Well',
    emoji: '🪣',
    cost: 220,
    bonusPct: 12,
    description: 'Sparkling meadow well bringing good study luck (+12% coins).',
  },
  {
    id: 'campfire',
    name: 'Cozy Study Campfire',
    emoji: '🔥',
    cost: 280,
    bonusPct: 15,
    description: 'Warm glowing logs & study bench by the fence (+15% coins).',
  },
]

export interface CompanionCatalogMeta {
  id: CompanionSpecies
  name: string
  role: string
  emoji: string
  unlockCost: number
  description: string
}

export const COMPANION_CATALOG: CompanionCatalogMeta[] = [
  {
    id: 'sheep',
    name: 'Woolly',
    role: 'Meadow Sheep',
    emoji: '🐑',
    unlockCost: 0,
    description: 'Your fluffy white-wool, charcoal-faced study buddy!',
  },
  {
    id: 'sheepdog',
    name: 'Biscuit',
    role: 'Border Collie',
    emoji: '🐕',
    unlockCost: 140,
    description: 'Loyal farm sheepdog! Adopting a dog on the pasture also unlocks him.',
  },
  {
    id: 'lamb',
    name: 'Pippin',
    role: 'Baby Lamb',
    emoji: '🤍',
    unlockCost: 90,
    description: 'Extra-bouncy little lamb with giant starry eyes & bell charm.',
  },
  {
    id: 'barnowl',
    name: 'Clover',
    role: 'Barn Owl',
    emoji: '🦉',
    unlockCost: 220,
    description: 'Wise night-owl living in the loft of your red study barn.',
  },
]

export const SHEEPDOG_COSTS = [120, 240, 420, 680, 1050, 1600]
export const MAX_SHEEPDOGS = 6

export function createInitialFarmState(): FarmState {
  const now = Date.now()
  return {
    coins: 65,
    lifetimeCoins: 65,
    sheep: [
      { id: 'starter-woolly', breed: 'woolly', name: 'Woolly', adoptedAt: now },
      { id: 'starter-mochi', breed: 'lamb', name: 'Mochi', adoptedAt: now },
      { id: 'starter-cloud', breed: 'woolly', name: 'Cloud', adoptedAt: now },
    ],
    sheepdogs: 0,
    upgrades: {
      barn: 1,
      windmill: 0,
      pond: 0,
      haystack: 0,
    },
    decor: [],
    unlockedCompanions: ['sheep'],
  }
}

export function getFlockCapacity(barnLevel: number): number {
  const capacities = [12, 12, 28, 50, 80, 120]
  return capacities[Math.max(1, Math.min(5, barnLevel))] ?? 12
}

export function getSheepCost(breed: SheepBreedId, farm: FarmState): number {
  const meta = SHEEP_BREEDS[breed]
  const ownedCount = farm.sheep.filter((s) => s.breed === breed).length
  const adjustedCount = breed === 'woolly' ? Math.max(0, ownedCount - 2) : breed === 'lamb' ? Math.max(0, ownedCount - 1) : ownedCount
  return meta.baseCost + adjustedCount * meta.costStep
}

export function getBulkSheepCost(
  breed: SheepBreedId,
  count: number,
  farm: FarmState
): number {
  const meta = SHEEP_BREEDS[breed]
  const ownedCount = farm.sheep.filter((s) => s.breed === breed).length
  const baseAdjusted =
    breed === 'woolly'
      ? Math.max(0, ownedCount - 2)
      : breed === 'lamb'
        ? Math.max(0, ownedCount - 1)
        : ownedCount
  let total = 0
  for (let i = 0; i < count; i++) {
    total += meta.baseCost + (baseAdjusted + i) * meta.costStep
  }
  return total
}

export function getSheepdogCost(farm: FarmState): number | null {
  if (farm.sheepdogs >= MAX_SHEEPDOGS) return null
  return SHEEPDOG_COSTS[farm.sheepdogs] ?? null
}

export function getUpgradeCost(
  id: InfrastructureId,
  farm: FarmState
): number | null {
  const meta = INFRASTRUCTURE_CATALOG[id]
  const current = farm.upgrades[id] ?? 0
  if (current >= meta.maxLevel) return null
  return meta.costs[current] ?? null
}

export function calculateFarmRates(farm: FarmState): {
  baseCoinsPerMin: number
  multiplier: number
  effectiveCoinsPerMin: number
  coinsPerSec: number
  dogBonusPct: number
  windmillBonusPct: number
  haystackBonusPct: number
  decorBonusPct: number
  completionBonusBase: number
} {
  const baseCoinsPerMin = farm.sheep.reduce(
    (sum, s) => sum + (SHEEP_BREEDS[s.breed]?.coinsPerMin ?? 6),
    0
  )
  const dogBonusPct = farm.sheepdogs * 15
  const windmillBonusPct = (farm.upgrades.windmill ?? 0) * 20
  const haystackBonusPct = (farm.upgrades.haystack ?? 0) * 15
  const decorBonusPct = farm.decor.reduce((sum, id) => {
    const item = FARM_DECOR_CATALOG.find((d) => d.id === id)
    return sum + (item?.bonusPct ?? 0)
  }, 0)

  const multiplier =
    1 + (dogBonusPct + windmillBonusPct + haystackBonusPct + decorBonusPct) / 100
  const effectiveCoinsPerMin = Math.round(baseCoinsPerMin * multiplier * 10) / 10
  const coinsPerSec = (baseCoinsPerMin * multiplier) / 60
  const completionBonusBase = 25 + (farm.upgrades.pond ?? 0) * 25

  return {
    baseCoinsPerMin,
    multiplier,
    effectiveCoinsPerMin,
    coinsPerSec,
    dogBonusPct,
    windmillBonusPct,
    haystackBonusPct,
    decorBonusPct,
    completionBonusBase,
  }
}

export function calculateSessionHarvestBonus(
  focusedSec: number,
  farm: FarmState
): number {
  const rates = calculateFarmRates(farm)
  // Scales nicely for both Turbo Demo (15s) and full 25-50m Pomodoro blocks
  const durationFactor = Math.max(0.55, Math.min(2.4, focusedSec / (15 * 60)))
  const raw = rates.completionBonusBase * durationFactor * (1 + rates.haystackBonusPct / 100)
  return Math.max(15, Math.round(raw))
}
