import { useSyncExternalStore } from 'react'

const compact = () => window.matchMedia?.('(max-width:940px)')
const snapshot = () => compact()?.matches ?? false
function subscribe(update: () => void) {
  const match = compact()
  match?.addEventListener?.('change', update)
  return () => match?.removeEventListener?.('change', update)
}

export default function useCompactDispatch() {
  return useSyncExternalStore(subscribe, snapshot)
}
