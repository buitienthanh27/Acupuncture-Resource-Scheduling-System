import { useEffect, useState } from 'react'
import { healthy } from './health'

type Connection = 'checking' | 'connected' | 'unavailable' | 'retrying'

export function useConnection() {
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<Connection>('checking')
  useEffect(() => {
    const request = new AbortController()
    const timer = setTimeout(() => {
      request.abort()
      setStatus('unavailable')
    }, 3000)
    void healthy(request.signal)
      .catch(() => false)
      .then((ok) => {
        clearTimeout(timer)
        if (!request.signal.aborted) setStatus(ok ? 'connected' : 'unavailable')
      })
    return () => {
      clearTimeout(timer)
      request.abort()
    }
  }, [attempt])

  function retry() {
    if (status !== 'unavailable') return
    setStatus('retrying')
    setAttempt(attempt + 1)
  }
  return { status, retry }
}
