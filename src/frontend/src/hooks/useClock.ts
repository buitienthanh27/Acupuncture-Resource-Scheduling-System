import { useEffect, useState } from 'react'

// Each new GET provides the clock anchor. Never count ticks or write an automatic completion.
export function useClock(server: number, period = 1000) {
  const [clock, update] = useState({ server, now: server })
  useEffect(() => {
    const start = performance.now()
    function sync() {
      update({ server, now: server + performance.now() - start })
    }
    const timer = window.setInterval(sync, period)
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [server, period])
  return clock.server === server ? clock.now : server
}

export function duration(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':')
}
