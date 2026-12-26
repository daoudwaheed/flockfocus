import { motion } from 'framer-motion'
import { useEffect, useRef, type RefObject } from 'react'
import { createSnow } from '../utils/snowEngine'

interface SnowLayerProps {
  /** Snow piles up on the `data-snow` elements in here. */
  scopeRef: RefObject<HTMLElement | null>
  fullScreen: boolean
  dark: boolean
  calm: boolean
  scale: number
}

export function SnowLayer({ scopeRef, fullScreen, dark, calm, scale }: SnowLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const snowRef = useRef<ReturnType<typeof createSnow> | null>(null)

  useEffect(() => {
    const snow = createSnow(canvasRef.current!)
    snowRef.current = snow
    return snow.destroy
  }, [])

  useEffect(() => {
    snowRef.current?.set({ scope: scopeRef.current, fullScreen, dark, calm, scale })
  }, [scopeRef, fullScreen, dark, calm, scale])

  // Above the card and its buttons, below the header and open menus
  return (
    <motion.div
      aria-hidden
      className="fixed inset-0 z-20 pointer-events-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </motion.div>
  )
}
