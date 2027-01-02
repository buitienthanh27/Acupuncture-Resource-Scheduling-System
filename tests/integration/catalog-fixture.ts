import { readMigration } from '../migrations.js'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { Pool } from 'pg'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { testDatabase } from './provider.js'
import { initializeCatalog } from '../../src/backend/infrastructure/database/initialize-catalog.js'

export function fixture(max = 10) {
  const schema = 'oc02_' + randomUUID().replaceAll('-', '')
  const dataset = randomUUID()
  const epoch = randomUUID()
  const pool = new Pool({
    ...testDatabase(process.env),
    max,
    options: '-c search_path=' + schema + ',public',
    connectionTimeoutMillis: 3000,
    statement_timeout: 5000
  })
  const tx = new PgUnitOfWork(pool)
  async function create() {
    const migration = await readMigration('010_resources_catalog')
    const seed = await readFile('tests/integration/fixtures/oc02-demo.sql', 'utf8')
    await tx.run(async (ctx) => {
      const db = tx.resolve(ctx)
      await db.query('CREATE SCHEMA ' + schema)
      await initializeCatalog(db, migration, dataset, epoch)
      await db.query(seed)
    })
  }
  async function close() {
    try {
      if (process.env.CLINICFLOW_RELATION_COVERAGE === '1') {
        const { checkForeignKeys } = await import('./foreign-key-probes.js')
        await checkForeignKeys(pool, schema)
      }
    } finally {
      try {
        await pool.query('DROP SCHEMA IF EXISTS ' + schema + ' CASCADE')
      } finally {
        await pool.end()
      }
    }
  }
  return { schema, dataset, epoch, pool, tx, create, close }
}
