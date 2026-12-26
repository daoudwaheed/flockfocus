/**
 * Runs `onTick` every `intervalMs`, including while the tab is in the background.
 *
 * Browsers slow page timers down to as little as once a minute in hidden tabs, which
 * would make the end-of-session chime late. Timers inside a worker keep their pace.
 */
export function startTicker(onTick: () => void, intervalMs: number): () => void {
  let intervalId: number | null = null
  let worker: Worker | null = null
  let workerUrl: string | null = null

  const stopWorker = () => {
    worker?.terminate()
    worker = null
    if (workerUrl) URL.revokeObjectURL(workerUrl)
    workerUrl = null
  }

  const fallBackToPageTimer = () => {
    stopWorker()
    if (intervalId === null) intervalId = window.setInterval(onTick, intervalMs)
  }

  try {
    const source = `setInterval(() => postMessage(0), ${intervalMs})`
    workerUrl = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    worker = new Worker(workerUrl)
    worker.onmessage = onTick
    worker.onerror = fallBackToPageTimer
  } catch {
    fallBackToPageTimer()
  }

  return () => {
    stopWorker()
    if (intervalId !== null) clearInterval(intervalId)
    intervalId = null
  }
}
