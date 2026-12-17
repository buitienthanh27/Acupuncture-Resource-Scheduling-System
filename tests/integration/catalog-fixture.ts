import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { Pool } from 'pg'
import { PgUnitOfWork } from '../../src/backend/shared/infrastructure/pg-unit-of-work.js'
import { testDatabase } from './provider.js'
import { initializeCatalog } from '../../src/backend/modules/resources-catalog/infrastructure/migrations/initialize.js'

const directory = 'src/backend/modules/resources-catalog/infrastructure/migrations/'

export function fixture() {
  const schema = 'oc02_' + randomUUID().replaceAll('-', '')
  const dataset = randomUUID()
  const epoch = randomUUID()
  const pool = new Pool({ ...testDatabase(process.env), options: '-c search_path=' + schema + ',public',
    connectionTimeoutMillis: 3000, statement_timeout: 5000 })
  const tx = new PgUnitOfWork(pool)
  async function create() {
    const migration = await readFile(directory + '010_resources_catalog.sql', 'utf8')
    const seed = await readFile('tests/integration/fixtures/oc02-demo.sql', 'utf8')
    await tx.run(async ctx => {
      const db = tx.resolve(ctx)
      await db.query('CREATE SCHEMA ' + schema)
      await initializeCatalog(db, migration, dataset, epoch)
      await db.query(seed)
    })
  }
  async function close() {
    try { await pool.query('DROP SCHEMA IF EXISTS ' + schema + ' CASCADE') }
    finally { await pool.end() }
  }
  return { schema, dataset, epoch, pool, tx, create, close }
}
