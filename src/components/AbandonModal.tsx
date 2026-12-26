import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Check, Play } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { LeaveIntent } from '../types/pomodoro'
import { formatDuration } from '../utils/formatTime'
import { TactileButton } from './TactileButton'

interface AbandonModalProps {
  intent: LeaveIntent | null
  elapsedSec: number
  onAbandon: () => void
  onKeep: () => void
  onKeepGoing: () => void
  /** Closes the dialog and puts the timer back as it was. */
  onCancel: () => void
}

export function AbandonModal({
  intent,
  elapsedSec,
  onAbandon,
  onKeep,
  onKeepGoing,
  onCancel,
}: AbandonModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCancelRef = useRef(onCancel)
  useEffect(() => {
    onCancelRef.current = onCancel
  }, [onCancel])

  const open = intent !== null

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const buttons = () =>
      Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button') ?? [])
    buttons()[0]?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCancelRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = buttons()
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      previouslyFocused?.focus?.()
    }
  }, [open])

  const elapsed = formatDuration(elapsedSec)
  const keepLabel =
    intent?.kind === 'reset' ? `Save ${elapsed} and reset` : `Save ${elapsed} and take a break`

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          onClick={onCancel}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-title"
            aria-describedby="leave-description"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 450, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="surface-card w-full max-w-sm p-6 text-center space-y-4"
          >
            <div>
              <h3 id="leave-title" className="font-display text-xl font-bold">
                You focused for {elapsed}
              </h3>
              <p
                id="leave-description"
                className="text-sm font-medium mt-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                What should happen to this session?
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <TactileButton color="green" fullWidth onClick={onKeepGoing}>
                <Play className="w-4 h-4 fill-current" />
                Keep going
              </TactileButton>
              <TactileButton color="neutral" fullWidth onClick={onKeep}>
                <Check className="w-4 h-4 stroke-[2.5]" />
                {keepLabel}
              </TactileButton>
              <button
                type="button"
                onClick={onAbandon}
                className="inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold cursor-pointer text-[#C24B3A] dark:text-[#E88565]"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Abandon and count as wasted
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
