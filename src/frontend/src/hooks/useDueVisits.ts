import { useEffect, useState } from 'react'
import type { Station } from '../features/clinical/types'

// Move only the queue markers at a deadline. The server still owns actual completion.
export default function useDueVisits(station: Station | undefined) {
  const server = station?.now ?? 0
  const timers = station?.timers
  const [clock, tick] = useState({ server, now: server })
  useEffect(() => {
    if (!timers?.length) return
    const start = performance.now()
    let timeout: number | undefined
    const sync = () => {
      window.clearTimeout(timeout)
      const now = server + performance.now() - start
      tick({ server, now })
      const next = timers.reduce((at, t) => (t.end > now ? Math.min(at, t.end) : at), Infinity)
      if (Number.isFinite(next)) timeout = window.setTimeout(sync, Math.min(2147483647, Math.ceil(next - now)))
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [timers, server])
  const now = clock.server === server ? clock.now : server
  const due = new Map<string, NonNullable<Station['timers']>>()
  for (const timer of timers ?? []) {
    if (timer.paused || timer.end > now) continue
    const group = due.get(timer.visitId) ?? []
    group.push(timer)
    due.set(timer.visitId, group)
  }
  return due
}
