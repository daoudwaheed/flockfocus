/** Android browsers expose Notification but throw when a page constructs one. */
export function notificationsSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    !/Android/i.test(navigator.userAgent)
  )
}

export function notificationsBlocked(): boolean {
  return notificationsSupported() && Notification.permission === 'denied'
}

/** Must be called from a click, or the browser will not show its prompt. */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!notificationsSupported()) return false
  if (Notification.permission === 'granted') return true
  try {
    return (await Notification.requestPermission()) === 'granted'
  } catch {
    return false
  }
}

/** Only notifies when the user is looking at something else. */
export function notifyIfAway(title: string, body: string) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return
  if (!document.hidden && document.hasFocus()) return
  try {
    const note = new Notification(title, {
      body,
      icon: `${import.meta.env.BASE_URL}favicon.svg`,
      tag: 'flockfocus-phase',
    })
    note.onclick = () => {
      window.focus()
      note.close()
    }
  } catch {
    // The chime and tab title still signal the change
  }
}
