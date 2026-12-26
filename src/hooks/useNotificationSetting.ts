import { useState } from 'react'
import type { TimerSettings } from '../types/pomodoro'
import {
  notificationsBlocked,
  notificationsSupported,
  requestNotificationPermission,
} from '../utils/notifications'

export function useNotificationSetting(
  settings: TimerSettings,
  onUpdateSettings: (patch: Partial<TimerSettings>) => void
) {
  const [blocked, setBlocked] = useState(notificationsBlocked)
  const supported = notificationsSupported()

  const setEnabled = async (enabled: boolean) => {
    const granted = enabled && (await requestNotificationPermission())
    setBlocked(notificationsBlocked())
    onUpdateSettings({ notifications: granted ? 'on' : 'off' })
  }

  return {
    supported,
    blocked,
    enabled: supported && !blocked && settings.notifications === 'on',
    shouldOffer: supported && !blocked && settings.notifications === 'ask',
    setEnabled,
  }
}
