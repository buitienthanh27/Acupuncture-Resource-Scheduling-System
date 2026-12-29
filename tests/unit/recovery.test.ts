import { it, expect, vi } from 'vitest'
import { randomUUID, createHash } from 'node:crypto'
import type { RecoveryDependencies, RecoveryEvidence } from '../../src/backend/application/ports/recovery.js'
import { GetRecoveryReview, ReconcileRecovery } from '../../src/backend/application/use-cases/identity/recovery.js'
it('OPS-05 validates actual station changes, conflicting history and authority separately, even with identical counts', async () => {
  const datasetId = randomUUID(),
    epoch = randomUUID(),
    id = randomUUID()
  let owner = false,
    occupied = false
  const entries: { event: string; data: RecoveryEvidence }[] = [
    { event: 'RECOVERY_STARTED', data: { datasetId, epoch, startedAt: 200, point: 100 } }
  ]
  const release = vi.fn(),
    revoke = vi.fn()
  const state = { datasetId, epoch, now: 999999, revision: '10', recovery: true }
  const position = {
    position: 'DOCTOR',
    employeeId: id,
    medical: true,
    grants: ['REVIEW_CATEGORY'],
    template: 'Bàn khám',
    templateId: randomUUID(),
    version: 1,
    active: true,
    actions: ['REVIEW_CATEGORY']
  }
  const access = { username: 'review', employeeId: id, employee: 'NV01', inactive: false, positions: [position] }
  const deps: RecoveryDependencies = {
    uow: { run: async (work) => work({} as never) },
    state: async () => state,
    verify: async () => ({ id, owner }),
    digest: (s) => createHash('sha256').update(s).digest('hex'),
    resources: { stations: async () => [{ kind: 'BED', id, code: 'G07', state: 'READY' }], release, pause: vi.fn() },
    clinical: {
      inspect: async () => ({
        pending: [{ id, code: 'BN-A' }],
        holds: occupied ? [{ id, kind: 'BED', phase: 'ACTUAL' }] : [],
        sessions: 1,
        steps: 2
      })
    },
    ledger: {
      revoke,
      begin: vi.fn(),
      read: async () => ({
        entries,
        users: [{ id, name: 'Test', roles: ['TEAM_LEAD'], access }],
        reports: [{ day: '2026-12-01' }]
      }),
      record: async (_tx, _actor, _epoch, event, _reason, data) => {
        entries.push({ event, data })
      }
    }
  }
  const read = () => new GetRecoveryReview(deps).execute()
  const write = new ReconcileRecovery(deps)
  const record = async (key: string, match = true, evidence = 'Tại quầy') =>
    write.execute({ epoch, version: (await read()).version, reason: 'Đã kiểm', item: { key, match, evidence } })
  const submit = async () => write.execute({ epoch, version: (await read()).version, reason: 'Mở lại' })
  expect((await read()).rows.some((r) => r.category === 'USER')).toBe(false)
  await expect(record('USER-' + id)).rejects.toThrow('FORBIDDEN')
  await expect(record('HISTORY', true, ' ')).rejects.toThrow('INVALID_DATA')
  for (const r of (await read()).rows) await record(r.key, r.category !== 'PATIENT')
  await expect(submit()).rejects.toThrow('RECOVERY_UNRESOLVED')
  owner = true
  await record('USER-' + id)
  await expect(submit()).rejects.toThrow('RECOVERY_UNRESOLVED')
  await record('PATIENT-' + id)
  occupied = true
  await expect(submit()).rejects.toThrow('RECOVERY_UNRESOLVED')
  expect(release).not.toHaveBeenCalled()
  await record('BED-' + id)
  for (const edit of [
    () => {
      position.grants = ['COMPLETE_RECORD']
    },
    () => {
      position.actions = ['COMPLETE_RECORD']
    },
    () => {
      position.active = false
    },
    () => {
      position.employeeId = randomUUID()
    }
  ]) {
    const prior = await read()
    edit()
    await expect(write.execute({ epoch, version: prior.version, reason: 'Bản cũ' })).rejects.toThrow('STALE_REVISION')
    await expect(submit()).rejects.toThrow('RECOVERY_UNRESOLVED')
    expect((await read()).blocked).toBe(1)
    await record('USER-' + id)
  }
  expect((await read()).rows.find((r) => r.category === 'USER')?.value).toContain('sai liên kết nhân viên')
  await expect(submit()).resolves.toMatchObject({ released: true, elapsed: 999799 })
  expect(release).toHaveBeenCalledOnce()
  expect(revoke).toHaveBeenCalledOnce()
})
