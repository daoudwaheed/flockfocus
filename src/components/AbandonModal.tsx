import { AlertTriangle, Check, Play } from 'lucide-react'
import type { LeaveIntent } from '../types/pomodoro'
import { formatDuration } from '../utils/formatTime'
import { Dialog } from './Dialog'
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
  const elapsed = formatDuration(elapsedSec)
  const keepLabel =
    intent?.kind === 'reset' ? `Save ${elapsed} and reset` : `Save ${elapsed} and take a break`

  return (
    <Dialog
      open={intent !== null}
      title={`You focused for ${elapsed}`}
      description="What should happen to this session?"
      onCancel={onCancel}
    >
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
    </Dialog>
  )
}
