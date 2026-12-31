import { createContext, useContext, type ReactNode } from 'react'
import { useClock } from '../../hooks/useClock'
import { clock } from '../intake/desk'
import { timer } from './careState'

const Seconds = createContext(0)

// One server clock for the whole grid, including beds revealed by a filter.
export function BoardTime({ server, children }: { server: number; children: ReactNode }) {
  return <Seconds.Provider value={useClock(server)}>{children}</Seconds.Provider>
}

export function BoardClock({ until }: { until?: number }) {
  const now = useContext(Seconds)
  return <strong>{until == null ? clock(now) : timer(until, now)}</strong>
}
