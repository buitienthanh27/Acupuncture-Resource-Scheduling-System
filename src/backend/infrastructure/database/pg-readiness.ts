import type { Pool } from 'pg'
import type { Probe } from '../../application/use-cases/system/readiness.js'

// A late checkout must be returned even if the request has already timed out.
export function pgReadiness(pool: Pick<Pool, 'connect'>): Probe {
  return async (signal) => {
    if (signal.aborted) return false
    const client = await pool.connect()
    if (signal.aborted) {
      client.release()
      return false
    }
    let released = false
    const discard = () => {
      if (released) return
      released = true
      client.release(true)
    }
    client.on('error', discard)
    signal.addEventListener('abort', discard, { once: true })
    try {
      const result = await client.query<{ ok: number }>('SELECT 1 AS ok')
      return !released && result.rows[0]?.ok === 1
    } catch {
      discard()
      return false
    } finally {
      signal.removeEventListener('abort', discard)
      client.off('error', discard)
      if (!released) client.release()
    }
  }
}
