import { createHash, randomUUID } from 'node:crypto'
import { PgRecoveryLedger } from '../../src/backend/infrastructure/repositories/identity/recovery.js'
import { PgRecoveryState } from '../../src/backend/infrastructure/repositories/resources/recovery.js'
import { PgRecordPeriods } from '../../src/backend/infrastructure/repositories/identity/record-periods.js'
import { PgReadSnapshotRunner } from '../../src/backend/infrastructure/database/pg-read-snapshot.js'
import { PgIdentityScope } from '../../src/backend/infrastructure/repositories/identity/identity.js'
import { RecordExports } from '../../src/backend/application/use-cases/reporting/record-exports.js'
import type { PeriodDependencies } from '../../src/backend/application/ports/reporting.js'
import { DomainError } from '../../src/backend/domain/shared/domain-error.js'
import type { Pool, PoolClient } from 'pg'
import { expect } from 'vitest'
import { composeRecordReconciliation } from '../../src/backend/bootstrap/legacy-entry.js'
import type { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { PgSettings } from '../../src/backend/infrastructure/repositories/resources/web-settings.js'
import { PgCatalogScope } from '../../src/backend/infrastructure/repositories/resources/pg-catalog.js'
import { addDays, clinicDate } from '../../src/backend/domain/shared/clinic-date.js'
import { categoryReview } from '../../src/backend/domain/clinical/category-review.js'

async function course(db: PoolClient, first: string) {
  const key = { patientId: randomUUID(), courseId: randomUUID() }
  await db.query("INSERT INTO patients(id,internal_code,display_name) VALUES ($1,$2,'Người bệnh thử')", [
    key.patientId,
    'R-' + key.patientId.slice(0, 8)
  ])
  await db.query(
    `INSERT INTO treatment_courses(id,patient_id,course_no,default_package_id,total_sessions,status,started_at)
    SELECT $1,$2,1,id,20,'ACTIVE',$3 FROM service_packages WHERE code='PKG_M'`,
    [key.courseId, key.patientId, first + 'T06:00:00+07:00']
  )
  return key
}

async function backfill(db: PoolClient, key: { patientId: string; courseId: string }, day: string, hour = 8) {
  const visitId = randomUUID(),
    session = randomUUID(),
    order = randomUUID(),
    item = randomUUID(),
    sourceId = randomUUID()
  const start = new Date(day + 'T' + String(hour).padStart(2, '0') + ':10:00+07:00')
  const end = new Date(+start + 20 * 60000)
  const {
    rows: [refs]
  } = await db.query(`SELECT e.id AS worker,p.id AS method,v.id AS version,u.id AS signer
    FROM employees e CROSS JOIN procedures p JOIN procedure_versions v ON v.procedure_id=p.id AND v.version_no=1
    CROSS JOIN users u WHERE p.code='MASSAGE' AND e.code='CF7-T1' AND u.username='doctor'`)
  await db.query(
    `INSERT INTO visits(id,patient_id,course_id,session_number_target,status,arrived_at,is_retroactive_backfill,
    checked_in_by_user_id,counted_in_course,course_counted_at)
    SELECT $1,$2,id,completed_sessions+1,'COMPLETED',$4,true,$5,true,$6 FROM treatment_courses WHERE id=$3`,
    [visitId, key.patientId, key.courseId, start, refs.signer, end]
  )
  await db.query(
    `INSERT INTO treatment_orders(id,visit_id,ordered_items,confirmed_by_user_id)
    VALUES($1,$2,$3,$4)`,
    [
      order,
      visitId,
      JSON.stringify([
        { procedureId: refs.method, procedureVersionId: refs.version, orderItemId: item, requestedOrder: 1 }
      ]),
      refs.signer
    ]
  )
  await db.query(
    `INSERT INTO treatment_sessions(id,visit_id,order_id,primary_employee_id,dispatch_source,
    actual_started_at,actual_treatment_end_at,status,treatment_outcome)
    VALUES($1,$2,$3,$4,'RETROACTIVE',$5,$6,'COMPLETED','NORMAL')`,
    [session, visitId, order, refs.worker, start, end]
  )
  await db.query(
    `INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,procedure_execution_id,
    order_item_id,method_snapshot,sequence_no,step_kind,historical_participants,status,actual_started_at,actual_ended_at,
    confirmed_by_user_id) VALUES(uuidv4(),$1,$2,$3,$4,$5,'{"name":"Thủ thuật thử"}',1,'HISTORICAL',$6,
    'COMPLETED',$7,$8,$9)`,
    [
      session,
      refs.method,
      refs.version,
      sourceId,
      item,
      JSON.stringify([{ employeeId: refs.worker, role: 'DIRECT' }]),
      start,
      end,
      refs.signer
    ]
  )
  await db.query('UPDATE treatment_courses SET completed_sessions=completed_sessions+1 WHERE id=$1', [key.courseId])
  return { target: { ...key, visitId, day }, sourceId, session }
}

export async function checkTreatmentDays(uow: PgUnitOfWork) {
  const { periods } = composeRecordReconciliation(
    uow,
    async () => null,
    () => {}
  )
  await uow.run(async (tx) => {
    const db = uow.resolve(tx),
      settings = new PgSettings(uow.resolve)
    await db.query('SAVEPOINT period_facts')
    const state = await new PgCatalogScope(uow.resolve).forTransaction(tx).operations(true)
    const base = clinicDate(state.now)
    const first = addDays(base, 1)
    const date = (day: number) => addDays(first, day - 1)
    const at = (day: number) => Date.parse(date(day) + 'T18:00:00+07:00')
    const key = await course(db, first)
    const category = { ...key, categoryId: 'group' }
    const review = (day: number) =>
      categoryReview(
        category,
        [{ ...category, primary: true, confirmedAt: at(1) }],
        { version: 1, mode: 'CATEGORY', reviewDay: 21 },
        at(day)
      )
    const visitDays = [1, 2, 4, 5, 6, 7, 8]
    for (const n of visitDays) await backfill(db, key, date(n))
    await backfill(db, key, date(2), 14)
    const calendar = { ...state.calendar, exceptions: [{ date: date(3), windows: [] }] }
    await new PgCatalogScope(uow.resolve).forTransaction(tx).calendar(calendar)
    for (const basis of ['CALENDAR', 'TREATMENT'] as const) {
      // Simulate each policy being in force before this synthetic course opens.
      await settings.save(tx, { ...(await settings.read(tx, true)), days: 7, basis })
      const list = async (day: number) => (await periods.periods(tx, key, at(day), [])).periods
      const due = basis === 'CALENDAR' ? 7 : 8
      expect(await list(due - 1)).toEqual([])
      const [window] = await list(8)
      expect(window).toMatchObject({
        start: first,
        end: date(due),
        status: 'DUE',
        policy: { days: 7, basis },
        missing: []
      })
      expect(window!.presentDays).toEqual(visitDays.filter((n) => n <= due).map(date))
      expect(window!.services.map((s) => clinicDate(s.completedAt))).toEqual(
        [1, 2, 2, 4, 5, 6, 7, 8].filter((n) => n <= due).map(date)
      )
      expect(await list(8)).toEqual([window])
      expect(review(20).status).toBe('CURRENT')
      expect(review(21).status).toBe('DUE')
    }
    const before = (await periods.periods(tx, key, at(8), [])).periods[0]!
    await backfill(db, key, date(3))
    const pinned = (await periods.periods(tx, key, at(8), [before])).periods[0]!
    expect(pinned.end).toBe(date(8))
    expect(pinned.services).toHaveLength(9)
    expect(pinned.services.filter((s) => clinicDate(s.completedAt) === date(3))).toHaveLength(1)
    expect((await periods.periods(tx, key, at(8), [])).periods[0]!.end).toBe(date(7))
    await expect(periods.periods(tx, { ...key, patientId: randomUUID() }, at(8), [])).rejects.toThrow('WORK_NOT_FOUND')
    await db.query('ROLLBACK TO period_facts')
  })
}

export async function legacyTarget(pool: Pool) {
  const day = '2025-03-06'
  const client = await pool.connect()
  try {
    return await backfill(client, await course(client, day), day)
  } finally {
    client.release()
  }
}

export async function checkLegacyReceipts(uow: PgUnitOfWork, pool: Pool) {
  const day = '2025-03-02'
  const client = await pool.connect()
  const seed = async () => {
    try {
      const key = await course(client, day)
      const first = await backfill(client, key, day)
      const second = await backfill(client, key, day, 13)
      return { first, second }
    } finally {
      client.release()
    }
  }
  const { first, second } = await seed()
  const { target, sourceId } = first
  const {
    rows: [who]
  } = await pool.query("SELECT id FROM users WHERE username='records'")
  const fields = ['method', 'time', 'employee']
  let allowed = true,
    notices = 0
  const { legacy } = composeRecordReconciliation(
    uow,
    async (_, session, subject) =>
      allowed && session === 'authorized' && subject.patientId === target.patientId
        ? { actorId: who.id, position: 'RECORDS', readable: fields, confirmable: ['method', 'time'] }
        : null,
    () => notices++
  )
  const list = () => legacy.list('authorized', target)
  const initial = await list()
  const command = {
    ...target,
    sourceId,
    key: randomUUID(),
    expectedRecoveryEpoch: initial.epoch,
    expectedConfigVersion: initial.configVersion,
    compared: true,
    revision: '1',
    field: 'time'
  }
  const save = () => legacy.confirm('authorized', command)
  expect(initial.items).toHaveLength(3)
  expect(initial.items.find((row) => row.field === 'employee')).toMatchObject({ value: 'CF7-T1', canConfirm: false })
  await expect(legacy.confirm('authorized', { ...command, field: 'employee' })).rejects.toThrow('FORBIDDEN')
  await expect(legacy.confirm('authorized', { ...command, sourceId: second.sourceId })).rejects.toThrow('FORBIDDEN')
  await expect(legacy.confirm('authorized', { ...command, courseId: randomUUID() })).rejects.toThrow('WORK_NOT_FOUND')
  await expect(legacy.confirm('authorized', { ...command, day: '2025-03-03' })).rejects.toThrow('FORBIDDEN')
  const count = async () =>
    (await pool.query('SELECT * FROM legacy_entry_receipts WHERE visit_id=$1', [target.visitId])).rows
  expect(await count()).toEqual([])
  await pool.query(
    "ALTER TABLE audit_logs ADD CONSTRAINT fail_legacy_audit CHECK(action_code<>'LEGACY_ENTRY_CONFIRMED') NOT VALID"
  )
  try {
    await expect(save()).rejects.toThrow('fail_legacy_audit')
  } finally {
    await pool.query('ALTER TABLE audit_logs DROP CONSTRAINT fail_legacy_audit')
  }
  expect(await count()).toEqual([])
  expect(notices).toBe(0)
  const [receipt, retry, other] = await Promise.all([
    save(),
    save(),
    legacy.confirm('authorized', { ...command, key: randomUUID() })
  ])
  expect([retry, other]).toEqual([receipt, receipt])
  expect(await count()).toHaveLength(1)
  expect(notices).toBe(1)
  await expect(legacy.confirm('authorized', { ...command, field: 'method' })).rejects.toThrow('IDEMPOTENCY_KEY_REUSED')
  await expect(legacy.confirm('authorized', { ...command, expectedRecoveryEpoch: randomUUID() })).rejects.toThrow(
    'STALE_REVISION'
  )
  const audit = (
    await pool.query("SELECT after_state FROM audit_logs WHERE entity_id=$1 AND action_code='LEGACY_ENTRY_CONFIRMED'", [
      target.visitId
    ])
  ).rows
  expect(audit).toMatchObject([{ after_state: { code: 'time', executionId: sourceId, position: 'RECORDS', day } }])
  const keys = (await pool.query('SELECT response_body FROM idempotency_keys WHERE key=$1', [command.key])).rows
  expect(JSON.stringify([audit, keys, await count()])).not.toContain('08:10:00')
  expect((await list()).items.find((row) => row.field === 'time')).toMatchObject({ status: 'CONFIRMED', last: receipt })
  const otherVisit = await legacy.list('authorized', second.target)
  expect(otherVisit.items.every((row) => row.status === 'PENDING')).toBe(true)
  await uow.run(async (tx) => {
    await backfill(uow.resolve(tx), target, '2025-03-03')
  })
  expect((await list()).items.find((row) => row.field === 'time')?.status).toBe('CONFIRMED')
  allowed = false
  await expect(save()).rejects.toThrow('FORBIDDEN')
  await expect(list()).rejects.toThrow('FORBIDDEN')
  await expect(
    uow.run((tx) => uow.resolve(tx).query('DELETE FROM legacy_entry_receipts WHERE visit_id=$1', [target.visitId]))
  ).rejects.toThrow(/permission denied/)
}

export async function checkPeriodRace(uow: PgUnitOfWork, pool: Pool) {
  const seed = await pool.connect()
  const day = '2025-01-01'
  async function prepare() {
    try {
      const key = await course(seed, day)
      const move = await backfill(seed, key, '2025-01-07')
      await backfill(seed, key, '2025-01-09')
      await seed.query("UPDATE treatment_courses SET status='COMPLETED',completed_at=$2 WHERE id=$1", [
        key.courseId,
        '2025-01-10T12:00:00+07:00'
      ])
      const actor = (await seed.query("SELECT id FROM users WHERE username='records'")).rows[0].id as string
      return { actor, key, move }
    } finally {
      seed.release()
    }
  }
  const { actor, key, move } = await prepare()
  const catalog = new PgCatalogScope(uow.resolve)
  const scope = new PgIdentityScope(uow.resolve, async (tx, lock) => {
    const state = await catalog.forTransaction(tx).operations(lock)
    return { id: state.datasetId, recovery: state.recovery, epoch: state.epoch }
  })
  const { periods } = composeRecordReconciliation(
    uow,
    async () => null,
    () => {}
  )
  const archive = new PgRecordPeriods(uow.resolve)
  const reader = new PgReadSnapshotRunner(uow)
  let allowed = true,
    sessionId = randomUUID(),
    failAudit = false
  // The permission boundary, encoder and save proof are test adapters for this PG suite.
  const d: PeriodDependencies = {
    uow,
    archive,
    clinical: periods,
    read: (fn) => reader.runWithLocks(fn),
    id: randomUUID,
    sha256: (bytes) => createHash('sha256').update(bytes).digest('hex'),
    state: (tx, lock) => catalog.forTransaction(tx).operations(lock),
    authorize: async (_tx, user, course) => {
      if (!allowed || user !== actor || course.courseId !== key.courseId || course.patientId !== key.patientId)
        throw new DomainError('FORBIDDEN')
      return { sessionId }
    },
    trustedPeriodSave: (input) => input.proof === 'test-only',
    record: async (tx, event) => {
      await scope.forTransaction(tx).audit(event, [])
      if (failAudit) throw Error('ROLLBACK')
    },
    write: async (content) => new TextEncoder().encode(JSON.stringify(content))
  }
  const service = new RecordExports(d)
  const signal = new AbortController().signal
  const list = () => service.list(actor, key)
  const [a, b] = await list()
  expect(a).toMatchObject({ start: day, end: '2025-01-07', status: 'DUE', delivery: 'READY' })
  expect(b).toMatchObject({ start: '2025-01-08', end: '2025-01-10', status: 'FINAL', delivery: 'READY' })
  const request = (period: NonNullable<typeof a>) => ({
    ...key,
    epoch: period.epoch,
    contentId: period.contentId,
    start: period.start,
    end: period.end,
    requestId: randomUUID()
  })
  const one = request(a!),
    two = request(b!)
  failAudit = true
  await expect(service.issue(actor, one, signal)).rejects.toThrow('ROLLBACK')
  failAudit = false
  expect(await uow.run((tx) => archive.byRequest(tx, actor, one.requestId))).toBeNull()
  const [issued, again] = await Promise.all([service.issue(actor, one, signal), service.issue(actor, one, signal)])
  expect(again.exportId).toBe(issued.exportId)
  const final = await service.issue(actor, two, signal)
  expect((await list()).map((p) => p.delivery)).toEqual(['AWAITING_CONFIRMATION', 'AWAITING_CONFIRMATION'])
  expect(await service.download(actor, key, final.exportId, signal)).toEqual(final)
  const confirm = (f: typeof final) =>
    service.confirm(actor, key, { exportId: f.exportId, sha256: f.sha256, proof: 'test-only' })
  await Promise.all([confirm(issued), confirm(issued), confirm(final)])
  expect((await list()).map((p) => p.delivery)).toEqual(['SAVED', 'SAVED'])
  const pause = Promise.withResolvers<void>(),
    proceed = Promise.withResolvers<void>()
  const slow = new RecordExports({
    ...d,
    write: async (content, signal) => {
      pause.resolve()
      await proceed.promise
      return d.write(content, signal)
    }
  })
  const racing = request(a!)
  const stale = slow.issue(actor, racing, signal)
  await Promise.race([pause.promise, stale])
  try {
    // A second transaction commits a change crossing the boundary while the file is encoded.
    await uow.run(async (tx) => {
      const client = uow.resolve(tx)
      const { epoch } = await catalog.forTransaction(tx).operations(true)
      const revision = (
        await client.query(
          'UPDATE clinic_operational_state SET board_revision=board_revision+1 WHERE id=1 RETURNING board_revision::text AS revision'
        )
      ).rows[0].revision
      const updated = await client.query(
        `UPDATE treatment_session_steps SET actual_started_at=actual_started_at+interval '1 day',
        actual_ended_at=actual_ended_at+interval '1 day' WHERE procedure_execution_id=$1 AND session_id=$2`,
        [move.sourceId, move.session]
      )
      expect(updated.rowCount).toBe(1)
      await scope.forTransaction(tx).audit(
        {
          actor,
          at: 0,
          entityType: 'session',
          entity: move.session,
          event: 'EXECUTION_CORRECT',
          reason: 'Thử đính chính qua kỳ',
          before: null,
          after: {
            periodCorrection: {
              ...key,
              epoch,
              revision,
              visitId: move.target.visitId,
              sessionId: move.session,
              executionId: move.sourceId,
              version: 2,
              from: '2025-01-07',
              to: '2025-01-08'
            }
          }
        },
        []
      )
    })
  } finally {
    proceed.resolve()
  }
  await expect(stale).rejects.toThrow('STALE_REVISION')
  expect(await uow.run((tx) => archive.byRequest(tx, actor, racing.requestId))).toBeNull()
  const revised = await list()
  expect(revised.map((p) => [p.delivery, p.services.length])).toEqual([
    ['REISSUE', 0],
    ['REISSUE', 2]
  ])
  expect(await service.download(actor, key, issued.exportId, signal)).toEqual(issued)
  await expect(confirm(issued)).rejects.toThrow('STALE_REVISION')
  const newer = await service.issue(actor, request(revised[1]!), signal)
  expect((await list()).map((p) => p.delivery)).toEqual(['REISSUE', 'REISSUE'])
  await confirm(newer)
  expect((await list()).map((p) => p.delivery)).toEqual(['REISSUE', 'SAVED'])
  // A desk with list and download permissions can compare both versions, without issue access.
  const downloads = new RecordExports({
    ...d,
    authorize: async (tx, user, course, action, lock) => {
      const session = await d.authorize(tx, user, course, action, lock)
      if (action !== 'LIST' && action !== 'DOWNLOAD') throw new DomainError('FORBIDDEN')
      return { ...session, files: { issue: false, download: true } }
    }
  })
  const withDownloads = () => downloads.list(actor, key)
  expect(await withDownloads()).toMatchObject([
    { canIssue: false, file: { id: issued.exportId, current: false } },
    { canIssue: false, file: { id: newer.exportId, current: true, previousId: final.exportId } }
  ])
  expect(await downloads.download(actor, key, final.exportId, signal)).toEqual(final)
  expect(await downloads.download(actor, key, newer.exportId, signal)).toEqual(newer)
  await expect(downloads.issue(actor, request(revised[1]!), signal)).rejects.toThrow('FORBIDDEN')
  expect((await list()).every((period) => !period.file)).toBe(true)
  allowed = false
  await expect(service.download(actor, key, final.exportId, signal)).rejects.toThrow('FORBIDDEN')
  allowed = true
  sessionId = randomUUID()
  expect((await withDownloads()).every((period) => !period.file)).toBe(true)
  await expect(service.download(actor, key, final.exportId, signal)).rejects.toThrow('FORBIDDEN')
  const counts = await pool.query(
    `SELECT count(*) AS files,count(s.file_id) AS saved
    FROM record_period_files f LEFT JOIN record_period_saves s ON s.file_id=f.id WHERE course_id=$1`,
    [key.courseId]
  )
  expect(counts.rows[0]).toEqual({ files: '3', saved: '3' })
  // Stay in one rolled-back transaction. The shared suite retains its original epoch and active sessions.
  const approver = (await pool.query("SELECT user_id FROM user_roles WHERE role_code='OWNER'")).rows[0]
    .user_id as string
  const rollback = new Error('ROLL_BACK_REHEARSAL')
  await expect(
    uow.run(async (tx) => {
      const ledger = new PgRecoveryLedger(uow.resolve),
        resources = new PgRecoveryState(uow.resolve)
      const restored = new RecordExports({ ...d, read: (work) => work(tx), uow: { run: (work) => work(tx) } })
      for (const pass of [1, 2]) {
        const state = await catalog.forTransaction(tx).operations(true)
        const marker = {
          datasetId: state.datasetId,
          epoch: randomUUID(),
          point: state.now - 1000,
          startedAt: state.now
        }
        await resources.pause(tx, marker.epoch, marker.point)
        await ledger.begin(tx, marker, state.epoch)
        await expect(restored.list(actor, key)).rejects.toThrow('RECOVERY_REQUIRED')
        await resources.release(tx, approver)
        // A cleared flag alone is not authority to inherit old metadata.
        await expect(restored.list(actor, key)).rejects.toThrow('RECOVERY_REQUIRED')
        await ledger.record(tx, approver, marker.epoch, 'RECOVERY_RELEASED', 'Thử phục hồi', { pass })
        const rows = await restored.list(actor, key)
        expect(rows.map((p) => p.delivery)).toEqual(['REISSUE', 'SAVED'])
        expect(rows.every((p) => p.epoch === marker.epoch)).toBe(true)
        expect(rows[1]!.contentId).not.toBe(revised[1]!.contentId)
        await expect(restored.download(actor, key, final.exportId, signal)).rejects.toThrow('FORBIDDEN')
        await expect(restored.issue(actor, one, signal)).rejects.toThrow('STALE_REVISION')
        await expect(archive.reconciledEpochs(tx, state.epoch)).rejects.toThrow('RECOVERY_REQUIRED')
      }
      const previous = await catalog.forTransaction(tx).operations(true)
      const legacy = randomUUID()
      await resources.pause(tx, legacy, previous.now - 1000)
      await resources.release(tx, approver)
      await ledger.record(tx, approver, legacy, 'RECOVERY_RELEASED', 'Thiếu dữ liệu liên kết', {})
      await expect(restored.list(actor, key)).rejects.toThrow('RECOVERY_REQUIRED')
      // A subsequent valid restore must not make the broken legacy chain usable.
      const next = {
        datasetId: previous.datasetId,
        epoch: randomUUID(),
        point: previous.now - 500,
        startedAt: previous.now
      }
      await resources.pause(tx, next.epoch, next.point)
      await ledger.begin(tx, next, legacy)
      await resources.release(tx, approver)
      await ledger.record(tx, approver, next.epoch, 'RECOVERY_RELEASED', 'Thử phục hồi từ bản thiếu liên kết', {})
      await expect(restored.list(actor, key)).rejects.toThrow('RECOVERY_REQUIRED')
      throw rollback
    })
  ).rejects.toBe(rollback)
  await expect(
    uow.run((tx) => uow.resolve(tx).query('DELETE FROM record_period_files WHERE id=$1', [final.exportId]))
  ).rejects.toThrow(/permission denied/)
}
