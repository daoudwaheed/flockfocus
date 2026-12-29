import type { CompanionId } from '../types/pomodoro'

/** One set of colours for a character. */
export interface Coat {
  id: string
  label: string
  /** Fur, wool, feathers or skin. */
  main: string
  /** The same, one step darker, for whatever sits behind or in shadow. */
  shade: string
  /** Face, belly or muzzle. */
  soft: string
  /** Beak, shell, inner ears and the character's own props. */
  accent: string
  /** Legs and paws. */
  limb: string
  /** Eyes and mouth. Only set when the default would not show. */
  ink?: string
}

export interface Companion {
  id: CompanionId
  name: string
  role: string
  bio: string
  /** What it does while the timer runs. */
  focusAct: string
  cost: number
  /** Stands for the character where only text fits, such as the browser tab. */
  emoji: string
  /** The word that pops out when you pet it. */
  noise: string
  /** How lively it moves. 1 is average. */
  energy: number
  coats: [Coat, ...Coat[]]
}

export const COMPANIONS: Companion[] = [
  {
    id: 'sheep',
    name: 'Mallow',
    role: 'Sheep',
    bio: 'Professional daydreamer. Knits when it is time to concentrate.',
    focusAct: 'Knits a scarf, one row at a time',
    cost: 0,
    emoji: '🐑',
    noise: 'baa',
    energy: 0.85,
    coats: [
      { id: 'oat', label: 'Oat', main: '#FCE9CB', shade: '#EACB9B', soft: '#F3BE9C', accent: '#E8765A', limb: '#8A5F4E' },
      { id: 'blush', label: 'Blush', main: '#FBD8D0', shade: '#EEB5AB', soft: '#FBE6D4', accent: '#C9586B', limb: '#8C5558' },
      { id: 'mint', label: 'Mint', main: '#D6EBD6', shade: '#ACD0B2', soft: '#F5CDB0', accent: '#3F9A78', limb: '#5F7564' },
      { id: 'storm', label: 'Storm', main: '#7A7689', shade: '#5F5B6E', soft: '#F1C7AC', accent: '#F0A945', limb: '#474353' },
    ],
  },
  {
    id: 'frog',
    name: 'Pip',
    role: 'Frog',
    bio: 'Rainy-day DJ. Everything is better with a beat.',
    focusAct: 'Bobs along to quiet beats',
    cost: 90,
    emoji: '🐸',
    noise: 'ribbit',
    energy: 1.15,
    coats: [
      { id: 'clover', label: 'Clover', main: '#86C46F', shade: '#68A654', soft: '#E2F0C4', accent: '#EE8C5A', limb: '#68A654' },
      { id: 'lagoon', label: 'Lagoon', main: '#63B5B0', shade: '#479893', soft: '#D8F0E8', accent: '#F2B04C', limb: '#479893' },
      { id: 'sunny', label: 'Sunny', main: '#EDC54E', shade: '#D2A632', soft: '#FFF3CB', accent: '#4F9B8C', limb: '#D2A632' },
      { id: 'berry', label: 'Berry', main: '#DE8296', shade: '#C26379', soft: '#FCE1DF', accent: '#5F8FB8', limb: '#C26379' },
    ],
  },
  {
    id: 'dog',
    name: 'Noodle',
    role: 'Dog',
    bio: 'Your biggest fan. Has never once had a bad day.',
    focusAct: 'Balances a ball on its head, very seriously',
    cost: 140,
    emoji: '🐶',
    noise: 'woof',
    energy: 1.4,
    coats: [
      { id: 'caramel', label: 'Caramel', main: '#EBAA62', shade: '#CC8443', soft: '#FFF0D9', accent: '#E46F6F', limb: '#DB9850' },
      { id: 'cocoa', label: 'Cocoa', main: '#9A6A50', shade: '#744C38', soft: '#F3DCC3', accent: '#E8846F', limb: '#875A43' },
      { id: 'cream', label: 'Cream', main: '#F6DEB4', shade: '#DDB884', soft: '#FFF9EC', accent: '#E07F6B', limb: '#EBCB9B' },
      { id: 'slate', label: 'Slate', main: '#7F8A9C', shade: '#606B7E', soft: '#EDF0F2', accent: '#EC8571', limb: '#6F7A8D' },
    ],
  },
  {
    id: 'snail',
    name: 'Turbo',
    role: 'Snail',
    bio: 'The fastest in the garden, if you ask Turbo.',
    focusAct: 'Races, one careful centimetre at a time',
    cost: 160,
    emoji: '🐌',
    noise: 'zoom',
    energy: 0.6,
    coats: [
      { id: 'racer', label: 'Racer', main: '#F8D3A6', shade: '#E4B27E', soft: '#FFE9CC', accent: '#E66A50', limb: '#E4B27E' },
      { id: 'ocean', label: 'Ocean', main: '#CFE3E6', shade: '#A5C6CD', soft: '#EAF5F5', accent: '#4A8FB4', limb: '#A5C6CD' },
      { id: 'garden', label: 'Garden', main: '#E3E5B8', shade: '#C2C68A', soft: '#F6F6DC', accent: '#5F9C68', limb: '#C2C68A' },
      { id: 'grape', label: 'Grape', main: '#EBD3E2', shade: '#CFABC2', soft: '#F9ECF4', accent: '#8A6DBA', limb: '#CFABC2' },
    ],
  },
  {
    id: 'cat',
    name: 'Miso',
    role: 'Cat',
    bio: 'Reluctant supervisor. Not impressed, but still here.',
    focusAct: 'Types something it will not show you',
    cost: 200,
    emoji: '🐱',
    noise: 'mrrp',
    energy: 0.6,
    coats: [
      { id: 'soot', label: 'Soot', main: '#565064', shade: '#403B4D', soft: '#756E85', accent: '#F09A8E', limb: '#4A4558', ink: '#2A2633' },
      { id: 'ginger', label: 'Ginger', main: '#F0A05C', shade: '#D67F3B', soft: '#FFE8CC', accent: '#D9606A', limb: '#E48F4B' },
      { id: 'cream', label: 'Cream', main: '#F6E6CB', shade: '#DFC49B', soft: '#FFF8EA', accent: '#E58C86', limb: '#EAD4AF' },
      { id: 'fog', label: 'Fog', main: '#A7AEBF', shade: '#868EA2', soft: '#E9ECF2', accent: '#E58F99', limb: '#959DB0' },
    ],
  },
  {
    id: 'owl',
    name: 'Olive',
    role: 'Owl',
    bio: 'Night librarian. Knows everything except when to go to bed.',
    focusAct: 'Reads one more chapter',
    cost: 220,
    emoji: '🦉',
    noise: 'hoo',
    energy: 0.7,
    coats: [
      { id: 'dusk', label: 'Dusk', main: '#7F80BA', shade: '#61629C', soft: '#E6E3F5', accent: '#F2A23E', limb: '#F2A23E' },
      { id: 'barn', label: 'Barn', main: '#CF9762', shade: '#AD7442', soft: '#FFF0D8', accent: '#E5813A', limb: '#E5813A' },
      { id: 'moss', label: 'Moss', main: '#89A47C', shade: '#6A875E', soft: '#EBF1DC', accent: '#EBA243', limb: '#EBA243' },
      { id: 'snowy', label: 'Snowy', main: '#EDE6DA', shade: '#CDC2B0', soft: '#FFFCF5', accent: '#E9A13B', limb: '#E9A13B' },
    ],
  },
  {
    id: 'capybara',
    name: 'Yuzu',
    role: 'Capybara',
    bio: 'Completely unbothered. Carries a yuzu, no further questions.',
    focusAct: 'Meditates until the fruit floats',
    cost: 280,
    emoji: '🍊',
    noise: 'hm',
    energy: 0.45,
    coats: [
      { id: 'hazel', label: 'Hazel', main: '#C1926A', shade: '#A1734E', soft: '#DDB48E', accent: '#F6B22E', limb: '#A1734E' },
      { id: 'cocoa', label: 'Cocoa', main: '#8D6654', shade: '#6D4B3C', soft: '#B18A75', accent: '#F4A73A', limb: '#6D4B3C' },
      { id: 'sand', label: 'Sand', main: '#E3C294', shade: '#C59E6B', soft: '#F6E0BE', accent: '#EF9440', limb: '#C59E6B' },
      { id: 'dusk', label: 'Dusk', main: '#A58CA6', shade: '#856C87', soft: '#CDB9CC', accent: '#F5B544', limb: '#856C87' },
    ],
  },
  {
    id: 'goose',
    name: 'Gus',
    role: 'Goose',
    bio: 'Head of security. Armed with a pencil.',
    focusAct: 'Patrols with a pencil',
    cost: 340,
    emoji: '🦢',
    noise: 'HONK',
    energy: 1.1,
    coats: [
      { id: 'cloud', label: 'Cloud', main: '#F7EAD2', shade: '#DCC5A0', soft: '#FFF9EE', accent: '#F08B3C', limb: '#F08B3C' },
      { id: 'duckling', label: 'Duckling', main: '#FBD96E', shade: '#E3B53F', soft: '#FFF0BC', accent: '#EE7F3B', limb: '#EE7F3B' },
      { id: 'greylag', label: 'Greylag', main: '#B4ADA3', shade: '#8F877C', soft: '#DAD4CB', accent: '#EF8F4E', limb: '#EF8F4E' },
      { id: 'midnight', label: 'Midnight', main: '#545A70', shade: '#3D4256', soft: '#737A92', accent: '#F2A24B', limb: '#F2A24B', ink: '#FFF6E4' },
    ],
  },
]

const BY_ID = Object.fromEntries(COMPANIONS.map((c) => [c.id, c])) as Record<CompanionId, Companion>

export const getCompanion = (id: CompanionId): Companion => BY_ID[id]

export function getCoat(id: CompanionId, coatId: string | undefined): Coat {
  const { coats } = BY_ID[id]
  return coats.find((c) => c.id === coatId) ?? coats[0]
}

/** Who took over from the companions of earlier versions. */
const SUCCESSORS: Record<string, CompanionId> = {
  sheepdog: 'dog',
  barnowl: 'owl',
  // The lamb retired. Whoever paid for it gets the frog, which costs the same
  lamb: 'frog',
}

/** Reads a saved companion id, also one that no longer exists. */
export function toCompanionId(saved: unknown): CompanionId | null {
  if (typeof saved !== 'string') return null
  if (Object.hasOwn(BY_ID, saved)) return saved as CompanionId
  return SUCCESSORS[saved] ?? null
}
