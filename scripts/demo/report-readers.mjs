// Synthetic report projections only. No access to runtime tables, authentication or clinical writes.
import assert from 'node:assert/strict'
import { Pool } from 'pg'
import { PgReadSnapshotRunner } from '../../dist/backend/infrastructure/database/pg-read-snapshot.js'
import { PgUnitOfWork } from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { PgTreatmentExecutionReader } from '../../dist/backend/infrastructure/repositories/clinical/reporting.js'

const readers = 20
const waves = 5
function distribution(ms) {
  const sorted = ms.toSorted((a, b) => a - b)
  const at = (p) => Number(sorted[Math.ceil(p * sorted.length) - 1].toFixed(2))
  return { samples: ms.length, p50: at(0.5), p95: at(0.95), max: at(1) }
}

export async function runReportReaders({ db, schema, writer, range, results }) {
  assert.match(schema, /^cf_report_[a-f0-9]{32}$/)
  const pool = new Pool({
    ...db,
    max: readers,
    connectionTimeoutMillis: 15000,
    options:
      '-c search_path=' + schema + ',pg_catalog -c statement_timeout=30000 -c idle_in_transaction_session_timeout=45000'
  })
  const work = new PgUnitOfWork(pool)
  const snapshots = new PgReadSnapshotRunner(work)
  const reader = new PgTreatmentExecutionReader(work.resolve)
  const before = Object.fromEntries(results.map(({ name, old }) => [name, old]))
  const durations = { summary: [], discharge: [], day: [], total: [] }
  async function batch(barrier, measure = false) {
    const start = performance.now()
    const rows = await snapshots.run(async (ctx) => {
      const tx = snapshots.transaction(ctx)
      if (barrier) await barrier(work.resolve(tx))
      async function timed(name, fn) {
        const since = performance.now()
        const value = await fn()
        if (measure) durations[name].push(performance.now() - since)
        return value
      }
      const summary = await timed('summary', () => reader.dischargeActivity(tx, range))
      const discharge = await timed('discharge', () => reader.discharges(tx, range, 50, 50))
      const day = await timed('day', () => reader.participants(tx, { date: range.from }, 1000))
      return { summary: summary.sort((a, b) => a.at - b.at), discharge, day }
    })
    if (measure) durations.total.push(performance.now() - start)
    return rows
  }

  const clients = new Set()
  const ready = Promise.withResolvers()
  const release = Promise.withResolvers()
  const barrier = async (client) => {
    const {
      rows: [row]
    } = await client.query('SELECT pg_backend_pid() AS pid, current_schema() AS scope, pg_current_snapshot()')
    assert.equal(row.scope, schema)
    clients.add(row.pid)
    if (clients.size === readers) ready.resolve()
    await release.promise
  }
  const waiting = Array.from({ length: readers }, () => batch(barrier))
  // Release all readers on either a failed connection or a writer error.
  for (const pending of waiting) pending.catch(ready.reject)
  const timeout = setTimeout(() => ready.reject(new Error('READERS_NOT_READY')), 30000)
  try {
    await ready.promise
    const pending = before.discharge.find((row) => !row.discharged)
    assert.ok(pending)
    // Move a 00:05 finish back six minutes and record a waiting discharge on the following day.
    // One SQL statement commits both fixture changes after every read snapshot has begun.
    const { rows } = await writer.query(
      `WITH moved AS (
        UPDATE ${schema}.treatment_sessions SET dispatch_explanation=jsonb_build_object('execution',
          jsonb_build_object('stepEnds',jsonb_build_object(id::text,extract(epoch FROM '2026-03-29 23:59+07'::timestamptz)*1000)))
        WHERE id=md5('25345')::uuid AND dispatch_explanation IS NULL RETURNING id
      ), closed AS (
        UPDATE ${schema}.treatment_courses SET discharge_recorded_at='2026-03-31 08:00+07'
        WHERE id=$1 AND discharge_recorded_at IS NULL RETURNING id
      ) SELECT moved.id FROM moved CROSS JOIN closed`,
      [pending.courseId]
    )
    assert.equal(rows.length, 1)
    release.resolve()
    for (const old of await Promise.all(waiting)) assert.deepEqual(old, before)
    const after = await batch()
    const count = (rows) => rows.reduce((sum, row) => sum + row.waiting + row.discharged, 0)
    assert.equal(count(after.summary), count(before.summary) - 1)
    assert.equal(after.discharge.length, 50)
    assert.ok(!after.discharge.some((r) => r.courseId === pending.courseId))
    assert.equal(after.day.length, before.day.length - 1)
    assert.deepEqual(
      after.day,
      before.day.filter((r) => r.sessionId !== rows[0].id)
    )
    const previous = await work.run((tx) => reader.participants(tx, { date: '2026-03-29' }, 1000))
    assert.equal(previous.filter((r) => r.sessionId === rows[0].id).length, 1)

    for (let wave = 0; wave < waves; wave++) {
      const all = await Promise.all(Array.from({ length: readers }, () => batch(null, true)))
      for (const result of all) assert.deepEqual(result, after)
    }
    console.log(
      'snapshot',
      JSON.stringify({
        readers: clients.size,
        waves,
        day: [before.day.length, after.day.length],
        discharge: [count(before.summary), count(after.summary)]
      })
    )
    for (const [name, values] of Object.entries(durations))
      console.log(name, 'ms', JSON.stringify(distribution(values)))
  } finally {
    clearTimeout(timeout)
    release.resolve()
    await Promise.allSettled(waiting)
    await pool.end()
  }
}
