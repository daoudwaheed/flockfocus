import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}

/** How much a box of this size can grow and still fit the window. Never shrinks it. */
export function useFitScale(active: boolean, width: number, height: number): number {
  return useSyncExternalStore(subscribe, () => {
    if (!active) return 1
    const fit = Math.min(window.innerWidth / width, window.innerHeight / height)
    return Math.round(Math.min(2, Math.max(1, fit)) * 100) / 100
  })
}
