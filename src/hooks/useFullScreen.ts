import { useCallback, useEffect, useState } from 'react'

/**
 * Full-window view, plus the browser's own full screen where it has one.
 * The whole page goes full screen rather than one element, so dialogs and
 * confetti still show. iPhones have no such mode and get the full window.
 */
export function useFullScreen(allowed: boolean) {
  const [isFull, setIsFull] = useState(false)
  if (isFull && !allowed) setIsFull(false)

  useEffect(() => {
    if (!isFull) return
    const page = document.documentElement
    page.style.overflow = 'hidden'
    page.requestFullscreen?.().catch(() => {
      // Refused: the full-window view still works
    })

    const handleChange = () => {
      if (!document.fullscreenElement) setIsFull(false)
    }
    // The browser handles Esc itself once it is in full screen
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.fullscreenElement) return
      if (document.querySelector('[data-popover], [role="dialog"]')) return
      setIsFull(false)
    }
    document.addEventListener('fullscreenchange', handleChange)
    // Capture, so an open menu is still there to be seen when it closes on the same key
    document.addEventListener('keydown', handleKey, true)
    return () => {
      document.removeEventListener('fullscreenchange', handleChange)
      document.removeEventListener('keydown', handleKey, true)
      page.style.overflow = ''
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [isFull])

  const toggleFull = useCallback(() => setIsFull((on) => !on), [])
  return { isFull, toggleFull }
}
