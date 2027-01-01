// OC-07 8.12 / 8.25. Disposable PostgreSQL 18 and loopback web only.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { startLocalWeb } from '../web.mjs'
import { sandbox } from './database.mjs'
import { PgUnitOfWork } from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { seedHiddenValues, verifyHiddenValues, verifyMidnightReport } from './restore-values.mjs'
import { reportReference, seedReportSample, verifyReportRows } from './report-sample.mjs'

async function together(tasks) {
  const results = await Promise.allSettled(tasks)
  const failed = results.find((item) => item.status === 'rejected')
  if (failed) throw failed.reason
  return results.map((item) => item.value)
}

function summarize(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const quantile = (q) => Math.round(sorted[Math.ceil(q * sorted.length) - 1])
  return { count: sorted.length, p50: quantile(0.5), p95: quantile(0.95), max: quantile(1) }
}

export async function writeLoad(backup, verifyCommitted, { paced = false, record } = {}) {
  let db, sample, expected
  const site = await startLocalWeb({
    port: 0,
    dispatch: true,
    createDb: async () => (db = await sandbox()),
    async prepareSample(pool) {
      sample = await seedReportSample(pool)
      // Use yesterday for the two service values. Today's operational reports stay independent.
      await pool.query('UPDATE clinic_operational_state SET service_values_enabled=false WHERE id=1')
      expected = await seedHiddenValues(pool)
      await verifyHiddenValues(new PgUnitOfWork(pool), expected)
      await pool.query('UPDATE clinic_operational_state SET service_values_enabled=true WHERE id=1')
    }
  })
  const timings = new Map()
  const measure = (name, start) => {
    if (!timings.has(name)) timings.set(name, [])
    timings.get(name).push(performance.now() - start)
  }
  const query = async (sql, values) => (await db.pool.query(sql, values)).rows
  async function login(username) {
    const headers = {
      Origin: site.origin,
      'Content-Type': 'application/json',
      'X-ClinicFlow-Protocol': '1',
      'X-ClinicFlow-Dataset': db.datasetId
    }
    const api = async (path, body, key, forbidden = false) => {
      const start = performance.now()
      const response = await fetch(site.origin + '/api/v1/' + path, {
        method: body ? 'POST' : 'GET',
        headers: key ? { ...headers, 'Idempotency-Key': key } : headers,
        body: body && JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(15000)
      })
      const data = await response.json()
      if (path === 'auth/login') {
        headers.Cookie = response.headers
          .getSetCookie()
          .map((s) => s.split(';')[0])
          .join('; ')
        headers['X-CSRF-Token'] = data.csrfToken
      }
      if (path.startsWith('reports/')) assert.match(response.headers.get('cache-control') ?? '', /no-store/)
      const label = body?.command?.action ?? path.split('?')[0]
      measure(label + '/' + response.status, start)
      if (forbidden) {
        assert.equal(response.status, 403)
        assert.deepEqual(Object.keys(data).sort(), ['error', 'requestId'])
        assert.equal(typeof data.requestId, 'string')
        assert.deepEqual(data.error, { code: 'FORBIDDEN', message: 'Chưa thể tạo báo cáo.', details: [] })
        return
      }
      if (response.status === 409 && key) return { conflict: data.error.code }
      assert.equal(response.status, 200, label + ' ' + (data.error?.code ?? response.status))
      return data
    }
    await api('auth/login', { username, password: site.password })
    return api
  }

  try {
    const { source, paths } = await reportReference(db.pool, sample.course, sample.today)
    const pricePath = 'reports/services?' + new URLSearchParams({ from: expected.day, to: expected.day })
    // On a shared host, stagger authentication and batches, never the two contenders.
    const users = ['reception', 'nurse', 'dispatch', 'proxy', 'owner', 'leader']
    const [a, b, desk, other, owner, leader] = await together(
      users.map(async (user, i) => {
        if (paced) await delay((i + 1) * 1200)
        return login(user)
      })
    )
    const initial = await a('flow')
    assert.equal(initial.imageAccess, false)
    await leader(pricePath, undefined, undefined, true)
    const baseReport = (await owner(pricePath)).report
    verifyMidnightReport(baseReport, expected)
    const send = (api, command, key) =>
      api('flow', { expectedRecoveryEpoch: initial.epoch, expectedConfigVersion: initial.configVersion, command }, key)
    const read = async (api, stable = false) => {
      const [day, list, detail, kpi, values] = await together([
        ...[paths.day, paths.list, paths.detail, paths.kpi].map((path) => api(path)),
        api === owner ? owner(pricePath) : leader(pricePath, undefined, undefined, true)
      ])
      if (api === owner) assert.deepEqual(values.report, baseReport)
      // Writes may advance the board between independent reads. Only compare
      // revisions at a quiet checkpoint. Always compare the actual execution rows.
      if (stable) {
        const [state] = await query('SELECT board_revision::text AS board FROM clinic_operational_state WHERE id=1')
        verifyReportRows({ day, list, detail, kpi }, source, state)
      } else {
        assert.deepEqual(day.rows, detail.executions)
        assert.deepEqual(list.rows, [detail.course])
        assert.deepEqual(
          day.rows.map((r) => r.procedureExecutionId),
          source.map((r) => r.execution)
        )
        assert.ok(kpi.revision)
      }
    }
    const audit = async () =>
      query(`SELECT action_code, count(*)::int AS n FROM audit_logs
      WHERE action_code IN ('WEB_CHECK_IN','WEB_CREATE_PATIENT','WEB_ALLOCATE') GROUP BY action_code ORDER BY action_code`)
    const initialAudit = await audit()
    const count = (rows, event) => rows.find((row) => row.action_code === 'WEB_' + event)?.n ?? 0
    const checkAudit = async (event, n) =>
      assert.equal(count(await audit(), event) - count(initialAudit, event), n, event)
    await read(owner, true)
    const conflicts = []
    const backupPid = async () => (await query('SELECT pid FROM pg_stat_progress_basebackup'))[0]?.pid
    async function race(left, right, command) {
      const requests = [left, right].map((api) => {
        const key = randomUUID()
        return () => send(api, command, key)
      })
      const [results] = await together([together(requests.map((op) => op())), read(owner), read(leader)])
      const winner = results.findIndex((r) => !r.conflict && !r.value?.existing)
      assert.ok(winner >= 0)
      const second = results[1 - winner]
      if (command.action === 'CHECK_IN') {
        // Both desks get the visit. The second must explicitly identify it as existing.
        assert.equal(second.value?.existing, true)
        assert.equal(second.value.visitId, results[winner].value.visitId)
      } else {
        assert.equal(second.conflict, 'STALE_REVISION')
        conflicts.push(second.conflict)
      }
      assert.deepEqual(await together(requests.map((op) => op())), results)
      return results[winner]
    }
    let overlap = 0
    const exercise = async () => {
      const board = await desk('flow')
      const { revision, proposal, immediate } = board.plan
      const first = immediate[0]
      assert.ok(first, 'Need an eligible bed in the fixture')
      await race(desk, other, { action: 'ALLOCATE', revision, proposal, singleVisit: first.visit })
      await checkAudit('ALLOCATE', 1)
      const held = () =>
        query(
          `SELECT t.id, t.bed_id, t.visit_id, t.status, r.reservation_phase
        FROM treatment_sessions t JOIN resource_reservations r ON r.session_id=t.id
        WHERE r.resource_id=$1 AND r.resource_kind='BED' AND r.status='ACTIVE'
        ORDER BY r.reservation_phase`,
          [first.bed]
        )
      const before = await held()
      assert.deepEqual(
        before.map((r) => r.reservation_phase),
        ['ACTUAL', 'PLANNED']
      )
      assert.equal(new Set(before.map((r) => r.id)).size, 1)
      assert.ok(before.every((r) => r.status === 'RESERVED' && r.visit_id === first.visit && r.bed_id === first.bed))

      const code = 'LOAD-' + randomUUID().slice(0, 8).toUpperCase()
      const patients = new Map()
      const create = async (api, i) => {
        const command = {
          action: 'CREATE_PATIENT',
          displayName: 'Mẫu thử ' + i,
          internalCode: code + '-' + i,
          birthYear: 1992
        }
        const key = randomUUID()
        const [saved, replay] = await together([send(api, command, key), send(api, command, key)])
        assert.ok(saved.value?.id)
        assert.deepEqual(replay, saved)
        patients.set(saved.value.id, command.internalCode)
        return saved.value
      }
      const [patient] = await together([create(a, 0), create(b, 1), read(owner), read(leader)])
      const arrived = await race(a, b, {
        action: 'CHECK_IN',
        patientId: patient.id,
        patientVersion: patient.version,
        courseId: null,
        courseVersion: null,
        windowKey: initial.windowKey,
        present: true
      })
      const visits = await query('SELECT id FROM visits WHERE patient_id=$1', [patient.id])
      assert.deepEqual(visits, [{ id: arrived.value.visitId }])
      for (let i = 2; i < 20; i += 2) {
        const during = backup && (await backupPid())
        await together([create(a, i), create(b, i + 1), read(owner), read(leader)])
        if (during && during === (await backupPid())) overlap++
        await delay(paced ? 1500 : 100)
      }
      assert.equal(patients.size, 20)
      const rows = await query('SELECT id, internal_code FROM patients WHERE internal_code LIKE $1', [code + '-%'])
      assert.deepEqual(new Map(rows.map((r) => [r.id, r.internal_code])), patients)
      await checkAudit('CREATE_PATIENT', 20)
      await checkAudit('CHECK_IN', 2)
      await checkAudit('ALLOCATE', 1)
      assert.deepEqual(await held(), before)
      await read(leader, true)
      verifyMidnightReport((await owner(pricePath)).report, expected)
    }
    const start = performance.now()
    if (backup) {
      const [result] = await together([backup(), exercise()])
      assert.equal(result.status, 'CREATED')
    } else await exercise()
    for (const [name, values] of timings) record?.('writes/' + name, values)
    console.info(
      '8.12 writes',
      JSON.stringify({
        elapsedMs: Math.round(performance.now() - start),
        conflicts,
        backup: !!backup,
        overlap,
        samples: Object.fromEntries([...timings].map(([k, values]) => [k, summarize(values)]))
      })
    )
    if (backup) assert.ok(overlap > 0, 'NO_WRITES_DURING_BASE_BACKUP')
    if (verifyCommitted) await verifyCommitted(db.pool)
  } finally {
    await site.close()
  }
}
