import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { FarmState } from '../types/pomodoro'
import { formatMinutes, plural } from '../utils/progressStats'
import { Dialog } from './Dialog'
import { TactileButton } from './TactileButton'

interface DeleteProgressDialogProps {
  open: boolean
  recordedDays: number
  focusSec: number
  farm: FarmState
  isTimerActive: boolean
  onDelete: (withPasture: boolean) => void
  onCancel: () => void
}

export function DeleteProgressDialog({
  open,
  recordedDays,
  focusSec,
  farm,
  isTimerActive,
  onDelete,
  onCancel,
}: DeleteProgressDialogProps) {
  const isEmpty = recordedDays === 0
  const description = isEmpty
    ? 'No sessions are recorded, but you can still start your pasture over.'
    : `${plural(recordedDays, 'day')} and ${formatMinutes(focusSec)} of focus will be gone for good, with your streak, discoveries and personal bests.${
        isTimerActive ? ' The timer stops too.' : ''
      }`

  // On the body, so nothing on the page can sit on top of it
  return createPortal(
    <Dialog open={open} title="Delete all progress?" description={description} onCancel={onCancel}>
      <Choices farm={farm} isEmpty={isEmpty} onDelete={onDelete} onCancel={onCancel} />
    </Dialog>,
    document.body
  )
}

/** Lives inside the dialog, so the box is unticked every time it opens. */
function Choices({
  farm,
  isEmpty,
  onDelete,
  onCancel,
}: {
  farm: FarmState
  isEmpty: boolean
  onDelete: (withPasture: boolean) => void
  onCancel: () => void
}) {
  const [withPasture, setWithPasture] = useState(false)

  return (
    <div className="flex flex-col gap-2 pt-1">
      <label className="flex items-start gap-2.5 text-left mb-3 rounded-2xl p-3.5 cursor-pointer"
        style={{ backgroundColor: 'var(--bg-card-subtle)' }}>
        <input
          type="checkbox"
          checked={withPasture}
          onChange={(e) => setWithPasture(e.target.checked)}
          className="mt-0.5 w-4 h-4 shrink-0 cursor-pointer accent-[#D95D4B]"
        />
        <span className="text-sm font-semibold">
          Start my pasture over too
          <span
            className="block text-xs font-medium mt-0.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            You lose your {farm.sheep.length} sheep, {Math.floor(farm.coins).toLocaleString('en-US')}{' '}
            coins, upgrades and companions
          </span>
        </span>
      </label>
      <TactileButton
        color="red"
        fullWidth
        disabled={isEmpty && !withPasture}
        onClick={() => onDelete(withPasture)}
      >
        <Trash2 className="w-4 h-4" />
        {isEmpty ? 'Delete pasture' : withPasture ? 'Delete progress and pasture' : 'Delete all progress'}
      </TactileButton>
      <TactileButton color="neutral" fullWidth onClick={onCancel}>
        Cancel
      </TactileButton>
    </div>
  )
}
