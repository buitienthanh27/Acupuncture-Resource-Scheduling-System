import { expect, it, vi } from 'vitest'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import type { MachineUseFact, RecordPeriodSnapshot } from '../../src/backend/application/contracts/reporting.js'
import type { MachinePriceRequest } from '../../src/backend/application/contracts/resources.js'
import { allowed, type Permission, type Role } from '../../src/backend/domain/identity/permissions.js'
import { machineValueLines } from '../../src/backend/application/use-cases/reporting/machine-values.js'
import { affectedPeriods } from '../../src/backend/application/use-cases/reporting/period-corrections.js'

const tx = {} as TransactionContext
const snapshot = { epoch: 'active', revision: '9007199254740993' }
const event = {
  ...snapshot,
  patientId: 'p',
  courseId: 'c',
  visitId: 'v',
  sessionId: 's',
  version: 4,
  executionId: 'exec',
  from: '2026-12-07',
  to: '2026-12-08'
}
const period: RecordPeriodSnapshot = {
  epoch: 'active',
  revision: '9007199254740992',
  patientId: 'p',
  courseId: 'c',
  id: 'first',
  periodVersion: 2,
  start: '2026-12-01',
  end: '2026-12-07'
}

it('POS-26-S2 invalidates both saved periods, even backwards, once per snapshot, without acknowledging a download', () => {
  const next = { ...period, id: 'second', start: '2026-12-08', end: '2026-12-14', periodVersion: 3 }
  const versions = [
    period,
    next,
    { ...period, patientId: 'other' },
    { ...period, courseId: 'other' },
    { ...period, epoch: 'old' },
    { ...period, revision: event.revision },
    { ...period, revision: '9007199254740994' },
    { ...period, start: '2026-12-15', end: '2026-12-21' }
  ]
  const original = structuredClone(versions)
  for (const input of [event, { ...event, from: event.to, to: event.from }, event]) {
    expect(affectedPeriods(input, versions)).toEqual([period, next])
  }
  expect(affectedPeriods({ ...event, to: event.from }, versions)).toEqual([period])
  expect(versions).toEqual(original)
  expect(() => affectedPeriods({ ...event, to: '2026-02-30' }, versions)).toThrow('INVALID_DATE')
  expect(() => affectedPeriods(event, [{ ...period, periodVersion: 0 }])).toThrow('STALE_REVISION')
})

const use: MachineUseFact = {
  ...snapshot,
  useId: 'u',
  executionId: 'e',
  evidenceId: 'segment',
  machineId: 'm',
  actualStart: 100,
  completedAt: 200,
  pricing: { kind: 'SEPARATE', priceId: 'price', version: 2 }
}
function sources(uses: MachineUseFact[], roles: Role[] = ['OWNER'], enabled = true) {
  const access = vi.fn(async (_tx: TransactionContext, _actor: string, permission: Permission) => {
    if (!allowed(roles, permission)) throw new Error('FORBIDDEN')
    return { sessionId: 's' }
  })
  const read = vi.fn(async () => ({
    epoch: snapshot.epoch,
    version: 4,
    services: enabled,
    allocation: false,
    days: 7,
    dedicated: true,
    qr: false,
    drafts: false,
    history: false,
    simulation: false,
    basis: 'CALENDAR' as const,
    periodVersion: 1
  }))
  const machineUses = vi.fn(async () => uses)
  const machinePrices = vi.fn(async (_tx: TransactionContext, pins: readonly MachinePriceRequest[]) =>
    pins.map((pin) => ({ ...pin, amountVnd: '0' }))
  )
  return { access, settings: { read }, facts: { machineUses }, prices: { machinePrices } }
}

it('POS-31-S1/S2 counts proven uses, never participants, stops at the saved price, distinguishes zero and missing', async () => {
  const d = sources([
    use,
    { ...use },
    { ...use, useId: 'included', pricing: { kind: 'INCLUDED' } },
    { ...use, useId: 'missing', pricing: { kind: 'MISSING' } },
    { ...use, useId: 'running', completedAt: null }
  ])
  const load = () => machineValueLines(d, tx, 'actor', snapshot)
  const lines = await load()
  expect(lines).toMatchObject([
    { kind: 'MACHINE', useId: 'u', amountVnd: '0' },
    { useId: 'missing', amountVnd: null }
  ])
  expect(await load()).toEqual(lines)
  expect(d.access).toHaveBeenCalledWith(tx, 'actor', 'reports:service-values:read', false)
  expect(d.facts.machineUses).toHaveBeenCalledWith(tx, snapshot)
  expect(d.prices.machinePrices).toHaveBeenCalledWith(tx, [
    { useId: 'u', actualStart: 100, priceId: 'price', version: 2, machineId: 'm' }
  ])
  expect(await machineValueLines(sources([use], ['ADMIN']), tx, 'actor', snapshot)).toEqual([lines[0]])
})

it('POS-31-S2 checks permission and the switch before clinical data or price access', async () => {
  for (const d of [sources([use], []), sources([use], ['TEAM_LEAD']), sources([use], ['ADMIN'], false)]) {
    await expect(machineValueLines(d, tx, 'other', snapshot)).rejects.toThrow('FORBIDDEN')
    expect(d.facts.machineUses).not.toHaveBeenCalled()
    expect(d.prices.machinePrices).not.toHaveBeenCalled()
  }
})

it('POS-31-S2 rejects mixed evidence and rejects missing, duplicated or substituted price versions', async () => {
  for (const bad of [
    { epoch: 'old' },
    { revision: 'other' },
    { evidenceId: '' },
    { machineId: 'different' },
    { actualStart: 110 },
    { executionId: 'other' },
    { pricing: { kind: 'MISSING' as const } }
  ]) {
    const d = sources([use, { ...use, ...bad }])
    await expect(machineValueLines(d, tx, 'actor', snapshot)).rejects.toThrow(/HISTORY_REVIEW|STALE_REVISION/)
    expect(d.prices.machinePrices).not.toHaveBeenCalled()
  }
  const pin = { useId: 'u', actualStart: 100, priceId: 'price', version: 2, machineId: 'm', amountVnd: '500' }
  for (const rows of [
    [],
    [pin, pin],
    [{ ...pin, version: 3 }],
    [{ ...pin, actualStart: 101 }],
    [{ ...pin, machineId: 'other' }]
  ]) {
    const d = sources([use])
    d.prices.machinePrices.mockResolvedValue(rows)
    await expect(machineValueLines(d, tx, 'actor', snapshot)).rejects.toThrow('STALE_REVISION')
  }
})
