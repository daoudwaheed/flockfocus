import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import type { MascotAlert } from '../types/pomodoro'
import { formatDuration } from '../utils/formatTime'

interface AlertToastProps {
  alert: MascotAlert | null
  onReclaim: (sec: number) => void
  onDismiss: () => void
}

/** Carries the companion's messages on pages where the companion is not visible. */
export function AlertToast({ alert, onReclaim, onDismiss }: AlertToastProps) {
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-20 md:bottom-6 z-40 px-4 flex justify-center pointer-events-none"
    >
      <AnimatePresence mode="wait">
        {alert && (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            className="surface-card-sm pointer-events-auto max-w-md pl-4 pr-2 py-2 flex items-center gap-2 text-[13px] font-semibold"
          >
            <span className="py-1">{alert.message}</span>
            {alert.reclaimableSec ? (
              <button
                type="button"
                onClick={() => onReclaim(alert.reclaimableSec!)}
                className="rounded-full bg-[#2F8F63] px-3 py-1 text-xs font-semibold text-white cursor-pointer shrink-0"
              >
                I was studying (+{formatDuration(alert.reclaimableSec)})
              </button>
            ) : null}
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss message"
              className="p-1.5 rounded-full cursor-pointer shrink-0"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
