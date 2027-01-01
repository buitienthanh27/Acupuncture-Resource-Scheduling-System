// Only the disposable restore drill imports this module. No connection to the live database.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { PgUnitOfWork } from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { PgServiceLedger } from '../../dist/backend/infrastructure/repositories/reporting/service-ledger.js'
import { PgServiceRates } from '../../dist/backend/infrastructure/repositories/resources/service-rates.js'
import { serviceCompletion } from '../../dist/backend/application/use-cases/reporting/service-completion.js'
import { PgSettings } from '../../dist/backend/infrastructure/repositories/resources/web-settings.js'
import { clinicDate } from '../../dist/backend/domain/shared/clinic-date.js'

export async function seedHiddenValues(pool) {
  const db = new PgUnitOfWork(pool)
  const ledger = new PgServiceLedger(db.resolve)
  const completion = serviceCompletion(
    new PgServiceRates(db.resolve, (tx, start) => ledger.policies(tx, start)),
    ledger
  )
  // Both handoffs finish on the previous local date, even when this drill starts at midnight.
  const midnight = Date.parse(clinicDate(Date.now()) + 'T00:00:00+07:00') - 86400000
  const minute = 60000
  return db.run(async (tx) => {
    const sql = db.resolve(tx)
    const {
      rows: [ids]
    } = await sql.query(`SELECT
      (SELECT id FROM procedures WHERE code='MOXIBUSTION') AS procedure,
      (SELECT id FROM users WHERE username='owner') AS actor,
      ARRAY(SELECT id FROM employees WHERE code IN ('CF7-T1','CF7-T2') ORDER BY code) AS staff,
      ARRAY(SELECT id FROM visits ORDER BY id LIMIT 2) AS visits,
      service_values_enabled AS enabled FROM clinic_operational_state WHERE id=1`)
    assert.equal(ids.enabled, false)
    assert.equal(ids.staff.length, 2)
    assert.equal(ids.visits.length, 2)
    assert.ok(ids.procedure)
    const inputs = []
    for (const index of [0, 1]) {
      const version = index + 1
      const amount = index ? '92000' : '81001'
      const mode = index ? 'C' : 'A'
      const lower = midnight + (index - 1) * 86400000
      const priceId = randomUUID()
      await sql.query(
        `INSERT INTO service_prices(id,kind,procedure_id,version,effective,amount_vnd,created_by)
        VALUES($1,'PROCEDURE',$2,$3,tstzrange($4,$5,'[)'),$6,$7)`,
        [priceId, ids.procedure, version, new Date(lower), index ? null : new Date(midnight), amount, ids.actor]
      )
      await sql.query(
        `INSERT INTO service_share_policies(version,mode,phases,changed_at,actor)
        VALUES($1,$2,$3,$4,$5)`,
        [version, mode, { [ids.procedure]: 'DIRECT' }, new Date(lower - 3600000), ids.actor]
      )
      // At 00:07 the two technicians switch visits without overlapping hands-on intervals.
      const [first, last] = index ? [...ids.staff].reverse() : ids.staff
      const handoff = midnight + 7 * minute
      const phaseId = randomUUID()
      const start = midnight - (1 - index) * minute
      const end = start + 20 * minute
      const source = {
        kind: 'PROCEDURE',
        id: randomUUID(),
        visitId: ids.visits[index],
        procedureId: ids.procedure,
        status: 'COMPLETED',
        actualStart: start,
        completedAt: end,
        primary: { phaseId, finishedBy: last },
        gaps: [],
        work: [
          { role: 'DIRECT', phaseId, employeeId: first, start, end: handoff },
          { role: 'DIRECT', phaseId, employeeId: last, start: handoff, end }
        ]
      }
      inputs.push({
        source,
        priceId,
        version,
        mode,
        amount,
        recipients: index ? [last] : [first, last],
        shares: index ? ['92000'] : ['40501', '40500']
      })
    }
    for (const { source } of inputs) await completion.completed(tx, source)
    await completion.completed(tx, inputs[0].source)
    return { day: clinicDate(midnight), inputs }
  })
}

export async function verifyHiddenValues(db, expected) {
  const ledger = new PgServiceLedger(db.resolve)
  const settings = new PgSettings(db.resolve)
  await db.run(async (tx) => {
    const flags = await settings.read(tx, false)
    assert.equal(flags.services, false)
    assert.equal(flags.allocation, true)
    for (const item of expected.inputs) {
      const { rows } = await db.resolve(tx).query(
        `SELECT basis,allocation,original_price,current_price,revision
        FROM service_value_entries WHERE kind='PROCEDURE' AND source_id=$1`,
        [item.source.id]
      )
      assert.equal(rows.length, 1)
      const [row] = rows
      assert.equal(row.revision, 1)
      assert.equal(row.original_price, item.priceId)
      assert.equal(row.current_price, item.priceId)
      assert.deepEqual(row.basis.source, item.source)
      assert.equal(row.basis.day, expected.day)
      assert.equal(row.basis.price.version, item.version)
      assert.equal(row.basis.price.amountVnd, item.amount)
      assert.equal(row.basis.policy.version, item.version)
      assert.equal(row.basis.policy.mode, item.mode)
      const [pinned] = await ledger.policies(tx, item.source.actualStart)
      assert.equal(pinned.version, item.version)
      assert.equal(pinned.phases[item.source.procedureId], 'DIRECT')
      assert.deepEqual(row.basis.recipients, item.recipients)
      assert.deepEqual(
        row.allocation.shares.map((s) => s.employeeId),
        item.recipients
      )
      assert.deepEqual(
        row.allocation.shares.map((s) => s.amountVnd),
        item.shares
      )
    }
  })
}

export async function reopenValues(db, expected, api, cookie) {
  const query = { from: expected.day, to: expected.day }
  const report = () => api.get('/api/v1/reports/services').set('Cookie', cookie).query(query)
  await report().expect(403)
  const settings = new PgSettings(db.resolve)
  await db.run(async (tx) => {
    const flags = await settings.read(tx, true)
    assert.equal(flags.services, false)
    await settings.save(tx, { ...flags, services: true })
  })
  const first = await report().expect(200)
  const second = await report().expect(200)
  const r = first.body.report
  assert.deepEqual(r, second.body.report)
  verifyMidnightReport(r, expected)
  console.log(
    '1.17 / 8.18 · restored hidden A and C at 23:59 and 00:00 with handoffs. Two reads, 173001, no repricing.'
  )
}

export function verifyMidnightReport(r, expected) {
  assert.deepEqual(r.totals, { count: 2, priced: 2, missing: 0, knownVnd: '173001' })
  assert.equal(r.details.length, 2)
  assert.equal(r.byKind.PROCEDURE.count, 2)
  assert.deepEqual(r.people.map((p) => p.totalVnd).sort(), ['132501', '40500'])
  assert.equal(r.unassignedVnd, '0')
  for (const item of expected.inputs) {
    const row = r.details.find((d) => d.id === item.source.id)
    assert.equal(row.amountVnd, item.amount)
    assert.equal(row.people.length, 2)
    assert.equal(row.recipients.length, item.recipients.length)
  }
}
