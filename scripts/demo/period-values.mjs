// OC-07 8.20. Price only the two procedures in the isolated CF7-12 rehearsal.
import assert from 'node:assert/strict'
import { composeServiceCapture } from '../../dist/backend/bootstrap/service-capture.js'
import { clinicDate } from '../../dist/backend/domain/shared/clinic-date.js'

export async function seedPeriodValues(uow, tx, courseId, firstDay) {
  const client = uow.resolve(tx)
  // The fixture inserts three prior visits directly. Use the same ledger entry point as execution.
  const prices = await client.query(
    `INSERT INTO service_prices(id,kind,procedure_id,version,effective,amount_vnd,created_by)
     SELECT uuidv4(),'PROCEDURE',p.id,1,tstzrange($1::timestamptz,NULL,'[)'),
       CASE p.code WHEN 'MASSAGE' THEN 80000 ELSE 90000 END,u.id
     FROM procedures p CROSS JOIN users u
     WHERE p.code IN ('MASSAGE','ELECTRO_ACUPUNCTURE') AND u.username='owner'
       AND current_schema() ~ '^cf_demo_[0-9a-f]{32}$'`,
    [firstDay + 'T00:00:00+07:00']
  )
  assert.equal(prices.rowCount, 2)
  const { rows } = await client.query(
    `SELECT t.id, st.procedure_execution_id AS execution
     FROM visits v JOIN treatment_sessions t ON t.visit_id=v.id
     JOIN treatment_session_steps st ON st.session_id=t.id
     WHERE v.course_id=$1 AND t.status='COMPLETED' AND st.status='COMPLETED'`,
    [courseId]
  )
  assert.equal(rows.length, 3)
  const record = composeServiceCapture(uow.resolve)
  for (const row of rows) await record(tx, { kind: 'PROCEDURE', sessionId: row.id, ids: [row.execution] })
}

// This fixture has two fixed tariffs, policy A and no handoff within a phase.
// Derive the expected split from completed phases, never from the report itself.
export function checkPeriodAttribution(report, details, phases) {
  const shares = new Map()
  for (const detail of details) {
    const actual = phases.filter((phase) => phase.execution === detail.id)
    assert.ok(actual.length > 0)
    const { method, title } = actual[0]
    assert.ok(actual.every((phase) => phase.method === method && phase.worker))
    assert.ok(['MASSAGE', 'ELECTRO_ACUPUNCTURE'].includes(method))
    const amount = method === 'MASSAGE' ? 80000n : 90000n
    assert.equal(detail.service, title)
    assert.equal(detail.amountVnd, String(amount))
    assert.equal(detail.held, undefined)
    const workers = [...new Set(actual.map((phase) => phase.worker))].sort()
    assert.deepEqual([...detail.people].sort(), workers)
    assert.deepEqual([...detail.recipients].sort(), workers)
    assert.equal(amount % BigInt(workers.length), 0n)
    for (const worker of workers) shares.set(worker, (shares.get(worker) ?? 0n) + amount / BigInt(workers.length))
  }
  assert.equal(report.people.length, shares.size)
  assert.deepEqual(new Map(report.people.map((p) => [p.employeeId, BigInt(p.procedureVnd)])), shares)
}

export async function verifyPeriodValues(owner, periods, amounts, phases) {
  const keys = new Set()
  let sum = 0n
  for (const [index, period] of periods.entries()) {
    const report = await owner.values(period.start, period.end)
    const expected = new Map(period.services.map((s) => [s.id, clinicDate(s.completedAt)]))
    assert.equal(expected.size, period.services.length)
    const details = report.details.filter((row) => expected.has(row.id))
    assert.equal(details.length, expected.size)
    checkPeriodAttribution(report, details, phases)
    const actual = details.reduce((total, row) => {
      assert.ok(!keys.has(row.id), 'Duplicate execution across periods')
      keys.add(row.id)
      assert.equal(row.day, expected.get(row.id))
      assert.ok(row.amountVnd !== null, 'Missing procedure price')
      return total + BigInt(row.amountVnd)
    }, 0n)
    assert.equal(actual, amounts[index])
    assert.deepEqual(report.byKind.PROCEDURE, {
      count: expected.size,
      priced: expected.size,
      missing: 0,
      knownVnd: actual.toString()
    })
    sum += actual
  }
  assert.equal(keys.size, 5)
  assert.equal(sum, 410000n)
  return keys
}
