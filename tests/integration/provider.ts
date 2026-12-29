import { settings } from '../../src/backend/config/settings.js'
import { Pool } from 'pg'

export function testDatabase(env: NodeJS.ProcessEnv) {
  const { db } = settings(env)
  if (
    !db ||
    db.database !== 'clinicflow_test' ||
    db.database !== env.CLINICFLOW_TEST_DB ||
    db.user !== 'clinicflow_dev' ||
    !env.CLINICFLOW_DB_PORT
  ) {
    throw new Error('Not Run: expected explicitly configured local test database')
  }
  return db
}

// Driver-only probe. Never use the application readiness function here.
export async function verifyProvider(env: NodeJS.ProcessEnv) {
  const pool = new Pool({ ...testDatabase(env), max: 1, query_timeout: 3000, connectionTimeoutMillis: 3000 })
  try {
    const result = await pool.query({
      text: "SELECT 1 AS ok, current_setting('server_version_num')::int AS version"
    })
    const row = result.rows[0]
    return row?.ok === 1 && row.version >= 180000 && row.version < 190000
  } catch {
    throw new Error('Failed: PostgreSQL provider connection or query')
  } finally {
    await pool.end()
  }
}
