import { useCallback, useEffect, useState } from 'react'
import type { AppPage } from '../types/pomodoro'

const PAGE_TO_HASH: Record<AppPage, string> = {
  focus: '#focus',
  pasture: '#pasture',
  progress: '#progress',
  customize: '#settings',
}

function readPage(): AppPage {
  const match = Object.entries(PAGE_TO_HASH).find(([, hash]) => hash === window.location.hash)
  return (match?.[0] as AppPage | undefined) ?? 'focus'
}

/** Keeps the page in the URL, so refresh and the back button behave. */
export function useHashPage(): [AppPage, (next: AppPage) => void] {
  const [page, setPage] = useState<AppPage>(readPage)

  useEffect(() => {
    const sync = () => setPage(readPage())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  const goTo = useCallback((next: AppPage) => {
    window.location.hash = PAGE_TO_HASH[next]
  }, [])

  return [page, goTo]
}
