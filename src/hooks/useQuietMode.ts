import { useEffect, useState } from 'react'

const WAKE_EVENTS = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'] as const

/** True once `active` has been on for a while with no input. Any input ends it. */
export function useQuietMode(active: boolean, delayMs = 5000): boolean {
  const [quiet, setQuiet] = useState(false)

  useEffect(() => {
    if (!active) return
    let timeoutId = window.setTimeout(() => setQuiet(true), delayMs)
    const wake = () => {
      setQuiet(false)
      clearTimeout(timeoutId)
      timeoutId = window.setTimeout(() => setQuiet(true), delayMs)
    }
    WAKE_EVENTS.forEach((name) => window.addEventListener(name, wake, { passive: true }))
    return () => {
      clearTimeout(timeoutId)
      WAKE_EVENTS.forEach((name) => window.removeEventListener(name, wake))
      setQuiet(false)
    }
  }, [active, delayMs])

  return quiet
}
