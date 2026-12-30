import { createHash } from 'node:crypto'
import { strFromU8, unzipSync } from 'fflate'
import { expect, it, vi } from 'vitest'
import { KpiWorkbook } from '../../src/backend/infrastructure/excel/daily-workbook.js'
import { api, auth, db, id, operator, sessionFor } from './clinic-api.js'
import { advance, reserve, simulateTime } from './execution-fixture.js'
import { employee } from './scheduling-fixture.js'
import { PgReadSnapshotRunner } from '../../src/backend/infrastructure/database/pg-read-snapshot.js'
import { PgClinicalMetrics } from '../../src/backend/infrastructure/repositories/clinical/metrics.js'
import { PgCapacityHistory } from '../../src/backend/infrastructure/repositories/resources/capacity-history.js'
import { PgReportTimeline } from '../../src/backend/infrastructure/repositories/identity/report-timeline.js'

const url = '/api/v1/reports/kpis',
  audit = '/api/v1/audit-logs'
const period = () => ({
  from: new Date(Date.now() - 86400000).toISOString(),
  to: new Date(Date.now() + 86400000).toISOString()
})

it('RPT-01 uses actual phases and completion, not reservations, monitors or pending cleanup', async () => {
  const { steps, command, sessionId } = await reserve()
  simulateTime()
  const desk = await sessionFor('desk65', 'TEAM_LEAD')
  const report = async () =>
    (
      await desk(api.get(url).query(period()))
        .expect('Cache-Control', /no-store/)
        .expect(200)
    ).body
  expect(await report()).toMatchObject({ actual: { normal: 0 }, directUse: { numerator: 0 }, bedUse: { numerator: 0 } })
  let version = 1
  for (const step of steps) {
    await command(step + 'start', version++, { employeeId: employee }).expect(200)
    advance(3)
    await command(step + 'complete', version++, { employeeId: employee }).expect(200)
  }
  await command('finish-treatment', version).expect(200)
  const body = await report()
  expect(body).toMatchObject({
    actual: { normal: 1 },
    history: { normal: 0 },
    wait: { sample: 1 },
    simulation: null,
    missing: { bedTimeline: true, conflicts: true },
    bedUse: { percent: null },
    timezone: 'Asia/Ho_Chi_Minh'
  })
  expect(body.live.guidance).toBeNull() // No visit assignments in the pre-web schema.
  expect(Object.values(body.actual.methods)).toEqual([1])
  expect(body.directUse.numerator).toBeGreaterThanOrEqual(6)
  expect(body.directUse.numerator).toBeLessThan(6.5)
  expect(body.bedUse.numerator).toBeGreaterThanOrEqual(9)
  expect(JSON.stringify(body)).not.toContain(sessionId)
  expect(JSON.stringify(body)).not.toContain(employee)
  await db.pool.query("UPDATE patients SET display_name='NEVER_INCLUDE_PATIENT'")
  const xlsx = await desk(api.get(url + '.xlsx').query(period()))
    .buffer(true)
    .parse((stream, done) => {
      const parts: Buffer[] = []
      stream.on('data', (chunk) => parts.push(chunk))
      stream.on('end', () => done(null, Buffer.concat(parts)))
      stream.on('error', done)
    })
    .expect('Cache-Control', /no-store/)
    .expect('Content-Disposition', /ClinicFlow-KPI.xlsx/)
    .expect(200)
  const files = unzipSync(xlsx.body)
  const xml = Object.values(files)
    .map((x) => strFromU8(x))
    .join('')
  expect(xml).not.toContain('Đang hướng dẫn')
  expect(xml).toContain('Lượt tiếp nhận')
  expect(xml).toContain('Bệnh nhân riêng biệt')
  expect(xml).toContain('Đã phân chờ bắt đầu')
  expect(xml).toContain('Thủ thuật 2')
  expect(xml).toContain('Chưa đủ dữ liệu')
  expect(xml).toContain('Asia/Ho_Chi_Minh')
  expect(xml).not.toMatch(/NEVER_INCLUDE_PATIENT|employeeCode|patientName|<f>|[a-f0-9]{8}-[a-f0-9]{4}-/i)
  const event = await db.pool.query(
    "SELECT after_state FROM audit_logs WHERE action_code='KPI_EXPORT_ISSUED' AND entity_id=$1",
    [xlsx.headers['x-export-id']]
  )
  expect(event.rows[0].after_state).toMatchObject({ sha256: createHash('sha256').update(xlsx.body).digest('hex') })

  // POS-23-S1/S4: change a free bed and correct a completion between snapshot reads.
  const added = id()
  await db.pool.query(
    `INSERT INTO beds(id,code,display_name,station_kind)
    VALUES($1,'KPI-FREE','KPI test','TREATMENT_BED')`,
    [added]
  )
  const before = await report()
  expect(before.arrivals).toBe(1)
  expect(before.patients).toBe(1)
  expect(before.live.asOf).toBe(before.generatedAt)
  const original = PgClinicalMetrics.prototype.read
  const intercept = vi.spyOn(PgClinicalMetrics.prototype, 'read').mockImplementationOnce(async function (
    this: PgClinicalMetrics,
    tx,
    w,
    key
  ) {
    const facts = await original.call(this, tx, w, key)
    await db.pool.query(
      `WITH changed AS (UPDATE beds SET operational_status='RESERVED' WHERE id=$1)
      UPDATE treatment_sessions SET dispatch_explanation=jsonb_set(dispatch_explanation,'{execution,correctedEnd}',to_jsonb($3::bigint))
      WHERE id=$2`,
      [added, sessionId, w.to + 60000]
    )
    return facts
  })
  try {
    const during = await report()
    expect(during.live.beds).toEqual(before.live.beds)
    expect(during.actual.normal).toBe(1)
    const after = await report()
    expect(after.actual.normal).toBe(0)
    expect(after.live.beds.ready).toBe(before.live.beds.ready - 1)
    expect(after.live.beds.reserved).toBe(before.live.beds.reserved + 1)
    expect(after.live.beds.treating).toBe(before.live.beds.treating)
  } finally {
    intercept.mockRestore()
    await db.pool.query(
      "UPDATE treatment_sessions SET dispatch_explanation=dispatch_explanation #- '{execution,correctedEnd}' WHERE id=$1",
      [sessionId]
    )
    await db.pool.query('DELETE FROM beds WHERE id=$1', [added])
  }
})

it('RPT-01 requires sign-in and an explicit local date or zoned interval, rejects caller source data', async () => {
  await api.get(url).query(period()).expect(401)
  await api
    .get(url + '.xlsx')
    .query(period())
    .expect(401)
  await auth(api.get(url + '.xlsx').query({ ...period(), patientId: id() })).expect(422)
  const date = '2026-12-18'
  const { body } = await auth(api.get(url).query({ date })).expect(200)
  expect(body.window).toMatchObject({
    from: Date.parse('2026-12-17T17:00:00Z'),
    to: Date.parse('2026-12-18T17:00:00Z')
  })
  for (const query of [
    { date, simulation: 'test' },
    { from: period().to, to: period().from },
    { from: date, to: date },
    { date: '2026-02-30' }
  ])
    await auth(api.get(url).query(query)).expect(422)
})

it('SEC-03 audit is for management only, with a stable cursor, metadata allowlist and no free text', async () => {
  const admin = await sessionFor('audit65', 'ADMIN')
  const desk = await sessionFor('desk66', 'TEAM_LEAD')
  const query = { ...period(), action: 'REPORT_TEST', actorId: operator, entityType: 'test', limit: 1 }
  const data = {
    version: 3,
    password: 'DO_NOT_SEND',
    phone: 'DO_NOT_SEND',
    evidence: 'DO_NOT_SEND',
    roles: ['OWNER', 'DO_NOT_SEND']
  }
  await db.pool.query(
    `INSERT INTO audit_logs(id,actor_user_id,action_code,entity_type,entity_id,before_state,after_state,reason)
    SELECT unnest($1::uuid[]),$2,'REPORT_TEST','test','DO_NOT_SEND',$3,$3,'DO_NOT_SEND'`,
    [[id(), id()], operator, data]
  )
  await api.get(audit).query(query).expect(401)
  await desk(api.get(audit).query(query)).expect(403)
  await auth(api.get(audit).query({ ...query, limit: 101 })).expect(422)
  const first = (
    await auth(api.get(audit).query(query))
      .expect('Cache-Control', /no-store/)
      .expect(200)
  ).body
  expect(first.items).toHaveLength(1)
  expect(first.items[0]).toMatchObject({
    actor: operator,
    reference: null,
    after: { version: 3, roles: ['OWNER'], hasEvidence: true }
  })
  expect(first.next).toBe(first.items[0].id)
  const last = (await admin(api.get(audit).query({ ...query, after: first.next })).expect(200)).body
  expect(last.items).toHaveLength(1)
  expect(last.items[0].id).not.toBe(first.next)
  expect(last.next).toBeNull()
  expect(JSON.stringify([first, last])).not.toMatch(/DO_NOT_SEND|phone|password/)
})

it('RPT-01 a duty change committed between readers only appears in the next report', async () => {
  const snapshots = new PgReadSnapshotRunner(db.tx)
  const metrics = new PgClinicalMetrics(db.tx.resolve)
  const capacity = new PgCapacityHistory(db.tx.resolve)
  const history = new PgReportTimeline(db.tx.resolve)
  const person = id(),
    window = { from: Date.now() - 86400000, to: Date.now() + 86400000, asOf: Date.now() }
  await snapshots.run(async (ctx) => {
    const tx = snapshots.transaction(ctx)
    const state = await db.tx
      .resolve(tx)
      .query("SELECT current_setting('transaction_read_only') AS ro,current_setting('transaction_isolation') AS level")
    expect(state.rows[0]).toEqual({ ro: 'on', level: 'repeatable read' })
    const facts = await metrics.read(tx, window)
    await db.pool.query(
      `INSERT INTO audit_logs(id,action_code,entity_type,entity_id,after_state)
      VALUES($1,'DUTY_STATUS_CHANGED','catalog',$2,$3)`,
      [id(), person, { employee: { id: person, version: 2, duty: 'OFF_DUTY' } }]
    )
    await capacity.capacityHistory(tx, window.from, window.to)
    const result = await history.timeline(
      tx,
      window,
      facts.visits.map((v) => v.visit)
    )
    expect(result.employees.some((e) => e.id === person)).toBe(false)
  })
  const fresh = await snapshots.run((ctx) => history.timeline(snapshots.transaction(ctx), window, []))
  expect(fresh.employees.find((e) => e.id === person)?.duty).toBe('OFF_DUTY')
})

it('SEC-03 KPI export discards generated bytes on stale data or revoked access', async () => {
  const desk = await sessionFor('checkkpi65', 'TEAM_LEAD')
  const writer = vi.spyOn(KpiWorkbook.prototype, 'write')
  const count = async () =>
    Number((await db.pool.query("SELECT count(*) FROM audit_logs WHERE action_code='KPI_EXPORT_ISSUED'")).rows[0].count)
  const before = await count()
  try {
    writer.mockImplementationOnce(async () => {
      await db.pool.query('UPDATE clinic_operational_state SET board_revision=board_revision+1')
      return new Uint8Array([1])
    })
    await desk(api.get(url + '.xlsx').query(period()))
      .expect(409)
      .expect('Content-Type', /json/)
    writer.mockImplementationOnce(async () => {
      await db.pool.query("UPDATE users SET is_active=false WHERE username='checkkpi65'")
      return new Uint8Array([1])
    })
    await desk(api.get(url + '.xlsx').query(period()))
      .expect(401)
      .expect('Content-Type', /json/)
    expect(await count()).toBe(before)
  } finally {
    writer.mockRestore()
  }
})
