import { Pool } from 'pg'
interface LocalDatabase {
  host: '127.0.0.1'
  port: number
  database: string
  user: string
  password: string
}

export const PROBE_MS = 3000

export function createPool(db: LocalDatabase, onIdleError: () => void) {
  const pool = new Pool({
    ...db,
    connectionTimeoutMillis: PROBE_MS,
    idleTimeoutMillis: 10_000,
    application_name: 'clinicflow',
    allowExitOnIdle: true,
  })
  pool.on('error', onIdleError)
  return pool
}
