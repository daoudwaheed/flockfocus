import type { CompanionId } from '../../types/pomodoro'
import { getCoat, type Coat } from '../../utils/companions'
import { CompanionArt } from './CompanionArt'

interface MascotAvatarProps {
  who: CompanionId
  coat?: Coat
  size?: number
}

/** Where each head sits on the stage: left, top and width. */
const HEADS: Record<CompanionId, [number, number, number]> = {
  sheep: [54, 46, 112],
  dog: [48, 38, 124],
  owl: [48, 32, 124],
  cat: [52, 32, 116],
  frog: [48, 40, 124],
  capybara: [54, 24, 112],
  goose: [24, 16, 106],
  snail: [24, 44, 174],
}

/** A still portrait of a companion. */
export function MascotAvatar({ who, coat, size = 44 }: MascotAvatarProps) {
  const [x, y, w] = HEADS[who]
  return (
    <svg
      width={size}
      height={size}
      viewBox={`${x} ${y} ${w} ${w}`}
      className="mascot-still shrink-0"
      aria-hidden
    >
      <CompanionArt who={who} coat={coat ?? getCoat(who, undefined)} mood="idle" portrait hat="none" neck="none" />
    </svg>
  )
}
