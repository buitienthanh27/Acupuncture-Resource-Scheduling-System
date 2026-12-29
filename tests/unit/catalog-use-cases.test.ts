import { expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { harness } from './catalog-harness.js'
import { ResourcePorts } from '../../src/backend/application/use-cases/resources/read-catalog.js'

it('CAT-01/02 allows managed resources, blocks stale edits and conflicts before writes', async () => {
  const { api, who, permissions, bed, repo, machine } = harness()
  permissions.add('resources:manage')
  const change = { id: bed.id, expectedVersion: 1, patch: {}, admin: 'RETIRED' as const }
  expect((await api.beds.execute(who(), change)).value).toMatchObject({ admin: 'DRAINING' })
  await expect(api.beds.execute(who(), { ...change, expectedVersion: 9 })).rejects.toThrow('STALE_REVISION')
  await api.beds.execute(who(), {
    create: { code: 'G10', name: 'Bed', kind: 'TREATMENT_BED', zone: 'A', sortOrder: 10 }
  })
  await api.machines.execute(who(), {
    create: { code: 'M', name: 'Portable', device: 'CUSTOM', mobility: 'PORTABLE_POOL' }
  })
  await expect(
    api.mount.execute(who(), { bedId: bed.id, expectedVersion: 1, remove: null, install: machine.id })
  ).rejects.toThrow('RESOURCE_CONFLICT')
  expect(repo.assign).not.toHaveBeenCalled()
  bed.state = 'READY'
  await api.mount.execute(who(), { bedId: bed.id, expectedVersion: 1, remove: null, install: machine.id })
  expect(repo.assign).toHaveBeenCalledTimes(1)
  await expect(
    api.mount.execute(who(), { bedId: bed.id, expectedVersion: 1, remove: machine.id, install: null })
  ).rejects.toThrow('STALE_REVISION')
  expect(repo.closeAssignment).not.toHaveBeenCalled()
})

it('CAT-03/06 uses employee lock before querying load, requires independent permissions and notifies after commit', async () => {
  const { api, deps, who, permissions, employee, events, load, repo } = harness()
  const target = { id: employee.id, expectedVersion: 1 }
  await expect(api.limit.execute(who(), { ...target, limit: 2 })).rejects.toThrow('FORBIDDEN')
  expect(repo.saveEmployee).not.toHaveBeenCalled()
  permissions.add('employees:duty')
  load.actual = load.monitors = 2
  const pending = await api.duty.execute(who(), { ...target, targetStatus: 'OFF_DUTY' })
  expect(pending.value).toMatchObject({
    status: 'HANDOFF_REQUIRED',
    recheck: ['unstarted'],
    employee: { duty: 'ON_DUTY', pending: 'OFF_DUTY' }
  })
  expect(events.slice(-6)).toEqual(['employees', 'clinical', 'singleton', 'audit', 'commit', 'publish'])
  permissions.add('employees:approve-monitor-limit')
  expect((await api.limit.execute(who(), { ...target, limit: 1 })).value).toMatchObject({ overloaded: true })
  permissions.add('qualifications:approve')
  await api.qualifications.execute(who(), {
    ...target,
    start: 1,
    end: 3,
    procedureId: randomUUID(),
    skills: ['DIRECT']
  })
  expect(repo.qualify).toHaveBeenCalledOnce()
  permissions.add('resources:manage')
  expect((await api.employees.execute(who(), { ...target, patch: {}, employment: 'INACTIVE' })).value).toMatchObject({
    employee: { employment: 'INACTIVE', pending: 'OFF_DUTY' }
  })
  const ports = new ResourcePorts(deps)
  const duty = await deps.uow.run((ctx) => ports.readDuty(ctx, employee.id))
  expect(duty.load.busy).toEqual(load.busy)
})

it('CAT-04/05/07/09 separates draft and approval, preserves logical identity and historic diagnosis evidence', async () => {
  const { api, actor, who, permissions, revisions, repo } = harness()
  permissions.add('clinical:draft')
  const dx = api['diagnosis-codes']
  await dx.execute(who(), { code: 'DX-T', data: { name: 'Test' } })
  const id = revisions[0]!.id
  const approval = {
    action: 'publish' as const,
    approver: 'Mẫu',
    affected: ['00000000-0000-4000-8000-000000000001'],
    id,
    code: 'DX-T',
    rowVersion: 1,
    replaces: null
  }
  await expect(dx.execute(who(), approval)).rejects.toThrow('FORBIDDEN')
  permissions.add('clinical:approve')
  await dx.execute(who(), approval)
  await dx.execute(who(), { ...approval, action: 'retire' })
  permissions.add('history:verify')
  expect(await api.read.execute(actor, { history: 'diagnosis-codes', code: 'DX-T', at: null })).toBeNull()
  expect(await api.read.execute(actor, { history: 'employees', code: 'E', at: 1 })).toMatchObject({ code: 'E' })
  const procedure = {
    code: 'CUSTOM',
    data: {
      name: 'New device',
      requiredDeviceType: 'D2',
      totalMinutes: 6,
      steps: (['SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT'] as const).map((stepKind, i) => ({
        stepKind,
        durationMinutes: 2,
        allowCloseoutHandoff: false,
        stepOrder: i + 1
      }))
    }
  }
  await api.procedures.execute(who(), procedure)
  const v1 = revisions.at(-1)!
  await api.procedures.execute(who(), { ...approval, code: procedure.code, id: v1.id })
  await api.procedures.execute(who(), { ...procedure, data: { ...procedure.data, name: 'Edited' } })
  expect(revisions.at(-1)?.procedureId).toBe(v1.procedureId)
  await api.packages.execute(who(), {
    code: 'P',
    data: { name: 'T', procedureIds: [v1.procedureId!], defaultSessions: 12, concurrentPairs: [] }
  })
  expect(revisions.at(-1)?.data).toMatchObject({ sequence: 'FIXED' })
  const cfg = {
    code: 'DEFAULT',
    data: {
      uses: 25,
      returnDays: 5,
      reviewAfter: 50,
      between: 1,
      cleanup: 2,
      move: 1,
      transition: 1,
      budgetMs: 250,
      candidates: 10,
      exam: 5,
      horizon: 60,
      concurrentPairs: []
    }
  }
  await api.policies.execute(who(), cfg)
  await expect(api.policies.execute(who(), { ...cfg, data: { ...cfg.data, cleanup: 0 } })).rejects.toThrow()
  expect(repo.saveRevision).toHaveBeenCalled()
})

it('CAT-08/09 rejects stale calendar, keeps replay idempotent and fails closed on recovery', async () => {
  const { api, permissions, who, state, repo } = harness()
  permissions.add('operating-calendar:manage')
  permissions.add('dispatch:preferences')
  const input = { expectedVersion: 1, calendar: state.calendar }
  await api.calendar.execute(who(), input)
  await expect(api.calendar.execute(who(), { ...input, expectedVersion: 2 })).rejects.toThrow('STALE_REVISION')
  expect(repo.calendar).toHaveBeenCalledOnce()
  const key = who()
  const first = await api.preferences.execute(key, state.preferences)
  expect(await api.preferences.execute(key, state.preferences)).toEqual(first)
  expect(repo.preferences).toHaveBeenCalledOnce()
  permissions.clear()
  await expect(api.preferences.execute(key, state.preferences)).rejects.toThrow('FORBIDDEN')
  state.recovery = true
  await expect(api.preferences.execute(key, state.preferences)).rejects.toThrow('RECOVERY_REQUIRED')
})
