import type { CompanionId } from '../../types/pomodoro'
import './mascot.css'
import type { ArtProps } from './parts'
import { Capybara } from './characters/Capybara'
import { Cat } from './characters/Cat'
import { Dog } from './characters/Dog'
import { Frog } from './characters/Frog'
import { Goose } from './characters/Goose'
import { Owl } from './characters/Owl'
import { Sheep } from './characters/Sheep'
import { Snail } from './characters/Snail'

const CAST: Record<CompanionId, (props: ArtProps) => React.JSX.Element> = {
  sheep: Sheep,
  dog: Dog,
  owl: Owl,
  cat: Cat,
  frog: Frog,
  capybara: Capybara,
  goose: Goose,
  snail: Snail,
}

/** A companion in a pose, to be placed in a 220 × 220 svg. */
export function CompanionArt({ who, ...art }: ArtProps & { who: CompanionId }) {
  const Character = CAST[who]
  return <Character {...art} />
}
