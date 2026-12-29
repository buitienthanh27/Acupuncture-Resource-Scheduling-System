import { createContext, useContext, useLayoutEffect } from 'react'

export type State = 'clean' | 'editing' | 'writing'
export const Draft = createContext<((state: State) => void) | null>(null)

// Only page-level edits need a route blocker. Native drawers already own their dismissal.
export function useDraft(dirty: boolean, busy: boolean) {
  const report = useContext(Draft)
  useLayoutEffect(() => {
    report?.(busy ? 'writing' : dirty ? 'editing' : 'clean')
    return () => report?.('clean')
  }, [dirty, busy, report])
}
