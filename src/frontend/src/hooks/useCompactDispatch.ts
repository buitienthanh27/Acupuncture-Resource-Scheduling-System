import { useSyncExternalStore } from 'react'

function breakpoint(width: number) {
  const compact = () => window.matchMedia?.('(max-width:' + width + 'px)')
  const snapshot = () => compact()?.matches ?? false
  function subscribe(update: () => void) {
    const match = compact()
    match?.addEventListener?.('change', update)
    return () => match?.removeEventListener?.('change', update)
  }

  return { subscribe, snapshot }
}
const tablet = breakpoint(940)
const mobile = breakpoint(520)
export default function useCompactDispatch(singleColumn = false) {
  const media = singleColumn ? mobile : tablet
  return useSyncExternalStore(media.subscribe, media.snapshot)
}
