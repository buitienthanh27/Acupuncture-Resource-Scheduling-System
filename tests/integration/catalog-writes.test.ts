import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { composeCatalog } from '../../src/backend/bootstrap/resources.js'
import { PgCatalogScope } from '../../src/backend/infrastructure/repositories/resources/pg-catalog.js'
import type { Revision } from '../../src/backend/domain/resources/versions.js'
import type { DutyLoad } from '../../src/backend/application/contracts/resources.js'
import { fixture } from './catalog-fixture.js'
import { initializeCatalog } from '../../src/backend/infrastructure/database/initialize-catalog.js'

const { pool, dataset, epoch, tx, create, close } = fixture()
const actor = randomUUID()
const load: DutyLoad = { actual: 0, monitors: 0, plannedIds: [], busy: [] }
const record = vi.fn(async () => {})
const publish = vi.fn()
const bindings = {
  datasetId: dataset,
  security: { require: async () => {}, claim: async () => null, remember: async () => {}, record },
  clinical: {
    responsibilities: async () => load,
    machineOccupied: async () => false,
    affectedOrders: async () => ['ORDER']
  },
  publish,
  notifyFailure: vi.fn()
}
const { handlers: api, ports } = composeCatalog(tx, bindings)
const repo = new PgCatalogScope(tx.resolve)
const state = () => tx.run((ctx) => repo.forTransaction(ctx).operations(false))
const user = async () => ({
  actor,
  epoch,
  key: randomUUID(),
  reason: 'test',
  expectedConfigVersion: (await state()).configVersion
})
const roster = () => tx.run((ctx) => ports.roster(ctx))
const revisions = (kind: Revision['kind']) => tx.run((ctx) => repo.forTransaction(ctx).revisions(kind))
const approve = (draft: Revision, replaces: string | null = null) => ({
  id: draft.id,
  code: draft.code,
  rowVersion: draft.rowVersion,
  action: 'publish' as const,
  approver: 'Mẫu',
  affected: ['ORDER'],
  replaces
})
beforeAll(create)
afterAll(close)

it('CAT-01/02 saves new bed, swaps fixed device and preserves both historic ranges', async () => {
  const input = { create: { name: 'Test', code: 'G10', kind: 'TREATMENT_BED' as const, zone: 'X', sortOrder: 12 } }
  await api.beds.execute(await user(), input)
  const { beds, machines } = await roster()
  const bed = beds.find((b) => b.code === 'G03')!
  const old = machines.find((m) => m.code === 'M03')!
  const next = machines.find((m) => m.code === 'M10')!
  expect(old.location).toBe(bed.id)
  await api.mount.execute(await user(), {
    bedId: bed.id,
    expectedVersion: bed.version,
    remove: old.id,
    install: next.id
  })
  const history = await tx.run((ctx) => repo.forTransaction(ctx).assignments(bed.id, null))
  expect(history).toHaveLength(2)
  expect(history[0]!.end).toBe(history[1]!.start)
  expect((await roster()).machines.find((m) => m.id === next.id)?.location).toBe(bed.id)
  const added = beds.find((b) => b.code === 'G10')!
  await tx.run((ctx) => ports.applyBedState(ctx, added.id, 1, 'RESERVED'))
  await api.beds.execute(await user(), { id: added.id, expectedVersion: 2, patch: {}, admin: 'RETIRED' })
  expect((await roster()).beds.find((b) => b.id === added.id)?.admin).toBe('DRAINING')
  await api.machines.execute(await user(), { id: old.id, expectedVersion: 2, patch: {}, admin: 'RETIRED' })
  expect((await roster()).machines.find((m) => m.id === old.id)?.admin).toBe('RETIRED')
  expect(await tx.run((ctx) => repo.forTransaction(ctx).assignments(null, old.id))).toHaveLength(1)
})

it('CAT-03/06 locks employee, preserves actual work, finalizes pending only after handoff', async () => {
  const person = (await roster()).employees[0]!
  const id = person.id
  await api.duty.execute(await user(), { id, expectedVersion: 1, targetStatus: 'ON_DUTY' })
  load.actual = load.monitors = 2
  load.plannedIds = ['reserved']
  const result = await api.limit.execute(await user(), { id, expectedVersion: 2, limit: 1 })
  expect(result.value).toMatchObject({ overloaded: true, recheck: ['reserved'] })
  const input = { id, targetStatus: 'ON_BREAK' as const, expectedVersion: 3 }
  const outcomes = await Promise.allSettled([
    api.duty.execute(await user(), input),
    api.duty.execute(await user(), input)
  ])
  expect(outcomes.filter((o) => o.status === 'fulfilled')).toHaveLength(1)
  expect(outcomes.find((o) => o.status === 'fulfilled')).toMatchObject({ value: { pending: true } })
  expect(outcomes.find((o) => o.status === 'rejected')).toMatchObject({ reason: { code: 'STALE_REVISION' } })
  const duty = await tx.run((ctx) => ports.readDuty(ctx, id))
  expect(duty.employee.pending).toBe('ON_BREAK')
  expect(duty.employee.duty).toBe('ON_DUTY')
  const finish = () => tx.run((ctx) => ports.finalizePending(ctx, id, 4, actor, 'fixture handoff'))
  await expect(finish()).rejects.toThrow('HANDOFF_REQUIRED')
  load.actual = load.monitors = 0
  expect((await finish()).duty).toBe('ON_BREAK')
  expect((await roster()).employees.find((e) => e.id === id)?.pending).toBeNull()
  const procedureId = (await revisions('procedures'))[0]!.procedureId!
  const q = { id, procedureId, start: 100, end: 200, skills: ['DIRECT' as const], expectedVersion: 5 }
  await api.qualifications.execute(await user(), q)
  await api.qualifications.execute(await user(), { ...q, expectedVersion: 6, start: 200, end: null })
  const terms = await tx.run((ctx) => repo.forTransaction(ctx).qualifications(id, procedureId))
  expect(terms).toHaveLength(2)
  expect(terms[0]?.skills).toEqual(['DIRECT'])
})

it('CAT-04 publishes procedures and package versions, enforces pairing and immutability', async () => {
  const procedures = await revisions('procedures')
  for (const row of procedures) await api.procedures.execute(await user(), approve(row))
  const [a, b] = procedures
  expect(await tx.run((ctx) => ports.procedurePair(ctx, a!.procedureId!, a!.id, false))).toBe(true)
  expect(await tx.run((ctx) => ports.procedurePair(ctx, b!.procedureId!, a!.id, true))).toBe(false)
  const one = (await revisions('packages')).find((r) => r.code === 'PKG_ECM')!
  await api.packages.execute(await user(), approve(one))
  const data = {
    name: 'Test',
    defaultSessions: 14,
    concurrentPairs: [],
    procedureIds: [a!.procedureId!, b!.procedureId!]
  }
  await api.packages.execute(await user(), { code: one.code, data })
  const draft = (await revisions('packages')).find((r) => r.code === one.code && r.version === 2)!
  const left = await user(),
    right = await user()
  const race = await Promise.allSettled([left, right].map((u) => api.packages.execute(u, approve(draft, one.id))))
  expect(race.filter((o) => o.status === 'fulfilled')).toHaveLength(1)
  const rows = (await revisions('packages')).filter((r) => r.code === one.code)
  expect(rows.find((r) => r.status === 'ACTIVE')?.data).toMatchObject(data)
  expect(rows.find((r) => r.status === 'SUPERSEDED')?.data).toEqual(one.data)
  await expect(pool.query('DELETE FROM service_package_items WHERE package_id=$1', [one.id])).rejects.toMatchObject({
    code: '23514'
  })
})

it('CAT-07 keeps the old diagnosis on rollback and rejects concurrent publication', async () => {
  const dx = api['diagnosis-codes']
  const code = 'DX-TEST'
  const draft = async (name: string) => {
    await dx.execute(await user(), { code, data: { name } })
    return (await revisions('diagnosis-codes')).find((r) => r.status === 'DRAFT')!
  }
  const first = await draft('Original')
  await dx.execute(await user(), approve(first))
  const when = (await state()).now
  const second = await draft('Revision')
  const version = (await state()).configVersion
  const successCount = publish.mock.calls.length
  record.mockRejectedValueOnce(new Error('audit unavailable'))
  const input = approve(second, first.id)
  await expect(dx.execute(await user(), input)).rejects.toThrow('audit unavailable')
  expect(publish).toHaveBeenCalledTimes(successCount)
  expect((await state()).configVersion).toBe(version)
  expect(await tx.run((ctx) => ports.activeDiagnosis(ctx, first.id))).toBe(true)
  const users = await Promise.all([user(), user()])
  const race = await Promise.allSettled(users.map((u) => dx.execute(u, input)))
  expect(race.filter((o) => o.status === 'fulfilled')).toHaveLength(1)
  expect((await tx.run((ctx) => ports.diagnosisAt(ctx, code, when)))?.id).toBe(first.id)
  await dx.execute(await user(), { ...input, action: 'retire', rowVersion: 2 })
  expect(await tx.run((ctx) => ports.activeDiagnosis(ctx, second.id))).toBe(false)
  expect(await tx.run((ctx) => ports.diagnosisAt(ctx, code, null))).toBeNull()
})

it('CAT-05/09 preserves thresholds and backup config while changing priority', async () => {
  expect((await tx.run((ctx) => ports.configuration(ctx))).policy).toBeNull()
  const one = (await revisions('policies'))[0]!
  if (one.kind !== 'policies') throw Error('bad seed')
  await api.policies.execute(await user(), approve(one))
  let previous: Revision = one
  for (const [uses, returnDays, reviewAfter] of [
    [25, 5, 50],
    [18, 9, 35]
  ] as const) {
    await api.policies.execute(await user(), { code: one.code, data: { ...one.data, uses, returnDays, reviewAfter } })
    const next = (await revisions('policies')).find((r) => r.status === 'DRAFT')!
    await api.policies.execute(await user(), approve(next, previous.id))
    previous = next
  }
  expect((await tx.run((ctx) => ports.configuration(ctx))).policy).toMatchObject({
    uses: 18,
    returnDays: 9,
    reviewAfter: 35
  })
  const policies = await revisions('policies')
  expect(policies.filter((p) => p.status === 'ACTIVE')).toHaveLength(1)
  expect(policies.find((p) => p.id === one.id)?.data).toEqual(one.data)
  const before = await state()
  await tx.run((ctx) => repo.forTransaction(ctx).backupLimit(30, 1))
  await tx.run((ctx) => ports.requireAutoConfirmation(ctx))
  const after = await state()
  expect(after).toMatchObject({
    configVersion: before.configVersion,
    backupConfigVersion: 2,
    backupMinFreeGb: 30,
    autoResumeRequired: true
  })
  await api.preferences.execute(await user(), { ...before.preferences, tieBreakMode: 'BALANCE_LOAD' })
  expect(await state()).toMatchObject({
    configVersion: before.configVersion + 1,
    autoResumeRequired: true,
    preferences: { tieBreakMode: 'BALANCE_LOAD' },
    backupConfigVersion: 2
  })
})

it('CAT-08 serializes calendar writes, rejects wrong binding and keeps open snapshot through reconnect', async () => {
  const before = await state()
  const snapshot = {
    key: '2026-12-17/AM',
    start: before.now - 1000,
    end: before.now + 60000,
    cutoff: before.now + 30000,
    calendarVersion: 1,
    openedAt: before.now,
    openedBy: actor
  }
  await pool.query(
    "UPDATE clinic_operational_state SET active_window_key=$1,active_window_snapshot=$2,intake_gate_status='OPEN'",
    [snapshot.key, snapshot]
  )
  const input = { expectedVersion: 1, calendar: { ...before.calendar, cutoffBeforeEndMinutes: 25 } }
  const other = composeCatalog(tx, { ...bindings, datasetId: randomUUID() })
  await expect(other.handlers.calendar.execute(await user(), input)).rejects.toThrow('DATASET_MISMATCH')
  const users = await Promise.all([user(), user()])
  const previous = record.mock.calls.length
  const updates = await Promise.allSettled(users.map((u) => api.calendar.execute(u, input)))
  expect(updates.filter((o) => o.status === 'fulfilled')).toHaveLength(1)
  expect(record).toHaveBeenCalledTimes(previous + 1)
  expect(await state()).toMatchObject({ datasetId: dataset, snapshot, calendarVersion: 2, calendar: input.calendar })
  await expect(tx.run((ctx) => initializeCatalog(tx.resolve(ctx), '', randomUUID(), randomUUID()))).rejects.toThrow(
    'CATALOG_ALREADY_INITIALIZED'
  )
  const next = composeCatalog(tx, bindings)
  expect(await tx.run((ctx) => next.ports.datasetId(ctx))).toBe(dataset)
  const current = () => tx.run((ctx) => next.ports.current(ctx, true))
  expect(await current()).toMatchObject({
    autoResumeRequired: true,
    accepting: true,
    windowKey: snapshot.key,
    calendarVersion: 2
  })
  // INT-04/07/08 reads through the public port after the singleton lock.
  // A queued consumer must see the committed cutoff, not a pre-lock snapshot.
  const elapsed = { ...snapshot, cutoff: before.now }
  const consumer = Promise.withResolvers<void>()
  let queued: ReturnType<typeof current> | undefined
  await tx.run(async (ctx) => {
    await tx.resolve(ctx).query('UPDATE clinic_operational_state SET active_window_snapshot=$1', [elapsed])
    queued = tx.run((inner) => {
      const result = next.ports.current(inner, true)
      consumer.resolve()
      return result
    })
    await consumer.promise
  })
  expect(await queued).toMatchObject({ accepting: false, windowKey: snapshot.key, calendarVersion: 2 })
  const extension = { approvedAt: before.now, approvedBy: actor, reason: 'Test', until: snapshot.end }
  await pool.query('UPDATE clinic_operational_state SET active_window_snapshot=$1', [{ ...elapsed, extension }])
  expect(await current()).toMatchObject({ accepting: true, windowKey: snapshot.key, calendarVersion: 2 })
  await pool.query("UPDATE clinic_operational_state SET intake_gate_status='PAUSED'")
  expect(await current()).toMatchObject({ accepting: false, windowKey: snapshot.key })
})

it('CAT-04/09 accepts a new process, guards proposal versions and retires without replacing its identity', async () => {
  const code = 'TEST_DEVICE'
  const custom = {
    name: 'Prototype T',
    totalMinutes: 12,
    requiredDeviceType: 'TEST_A',
    steps: (['SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT'] as const).map((stepKind, i) => ({
      stepKind,
      stepOrder: i + 1,
      durationMinutes: 4,
      allowCloseoutHandoff: false
    }))
  }
  await api.procedures.execute(await user(), { code, data: custom })
  const first = (await revisions('procedures')).find((p) => p.code === code)!
  const edit = { code, id: first.id, rowVersion: 1, data: { ...custom, name: 'Test T' } }
  await api.procedures.execute(await user(), edit)
  await expect(api.procedures.execute(await user(), edit)).rejects.toThrow('STALE_REVISION')
  await api.procedures.execute(await user(), { ...approve(first), rowVersion: 2 })
  const uses = first.procedureId!
  await api.procedures.execute(await user(), { code, data: { ...custom, name: 'Test T2' } })
  const second = (await revisions('procedures')).find((p) => p.code === code && p.version === 2)!
  expect(second.procedureId).toBe(uses)
  await api.procedures.execute(await user(), approve(second, first.id))
  await expect(
    pool.query('UPDATE procedure_versions SET total_minutes=30 WHERE id=$1', [first.id])
  ).rejects.toMatchObject({ code: '23514' })
  const result = await api.procedures.execute(await user(), { ...approve(second), action: 'retire', rowVersion: 2 })
  expect(result.value).toMatchObject({ affected: ['ORDER'] })
  expect(await tx.run((ctx) => ports.procedurePair(ctx, uses, second.id, false))).toBe(false)
  expect(await tx.run((ctx) => ports.procedurePair(ctx, uses, first.id, true))).toBe(true)
  await expect(api.procedures.execute(await user(), { code, data: custom })).rejects.toThrow('RETIRED')
})

it('CAT-03 concurrent approval uses a locked employee version and the retained term covers the requested skill', async () => {
  const e = (await roster()).employees.at(-1)!
  const proc = (await revisions('procedures')).find((r) => r.status === 'ACTIVE')!
  const term = {
    id: e.id,
    expectedVersion: e.version,
    start: 100,
    end: null,
    procedureId: proc.procedureId!,
    skills: ['MACHINE_RUN' as const]
  }
  const commands = await Promise.all([user(), user()])
  const outcome = await Promise.allSettled(commands.map((u) => api.qualifications.execute(u, term)))
  expect(outcome.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
  expect(outcome.find((r) => r.status === 'rejected')).toMatchObject({ reason: { code: 'STALE_REVISION' } })
  expect(await tx.run((ctx) => ports.skills(ctx, e.id, term.procedureId))).toHaveLength(1)
})

it('CAT-09 racing preference changes apply once and do not overwrite backup or intake state', async () => {
  const current = await state()
  const users = await Promise.all([user(), user()])
  const results = await Promise.allSettled(
    users.map((u, i) => api.preferences.execute(u, { ...current.preferences, waitAlertMinutes: 40 + i }))
  )
  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
  expect(results.find((r) => r.status === 'rejected')).toMatchObject({ reason: { code: 'STALE_REVISION' } })
  expect(await state()).toMatchObject({
    configVersion: current.configVersion + 1,
    snapshot: current.snapshot,
    backupConfigVersion: current.backupConfigVersion,
    backupMinFreeGb: current.backupMinFreeGb
  })
})
