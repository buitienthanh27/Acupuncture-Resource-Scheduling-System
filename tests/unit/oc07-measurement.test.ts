import { it, expect } from 'vitest'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import { ConfirmVisitMeasurement } from '../../src/backend/application/use-cases/patients/measure-visit.js'

it('POS-09-S2 locks the current window, rejects missing rights and stale input, records only once in the caller transaction', async () => {
  const tx = {} as TransactionContext
  const actor = {
    accountId: 'user',
    employeeId: 'staff',
    stationId: 'desk',
    position: 'RECEPTION',
    canMeasure: true
  } as const
  const input = { key: 'k', visitId: 'v', version: 2, expectedRecoveryEpoch: 'e', expectedConfigVersion: 1 }
  const writes: string[] = []
  const command = new ConfirmVisitMeasurement({
    async state(t) {
      expect(t).toBe(tx)
      return { epoch: 'e', configVersion: 1, recovery: false, now: 100, snapshot: { start: 0, end: 101, key: 'A' } }
    },
    clinical: {
      async lock(t, who, id, window) {
        expect(t).toBe(tx)
        expect([who, id, window]).toEqual([actor, 'v', 'A'])
        return { id, version: 2, measured: false, patientId: 'p', arrivedAt: 75 }
      },
      async save(t, value) {
        expect(t).toBe(tx)
        expect(value).toMatchObject({
          actorId: 'user',
          employeeId: 'staff',
          measuredAt: 100,
          systolic: null,
          diastolic: null
        })
        writes.push('save')
      }
    },
    async claim(t) {
      expect(t).toBe(tx)
      return null
    },
    async advance(t) {
      expect(t).toBe(tx)
      writes.push('revision')
      return { configVersion: 1, revision: '3' }
    },
    async audit(t) {
      expect(t).toBe(tx)
      writes.push('audit')
    },
    async remember(t) {
      expect(t).toBe(tx)
      writes.push('remember')
    }
  })
  await expect(command.execute(tx, { ...actor, canMeasure: false }, input)).rejects.toThrow('FORBIDDEN')
  await expect(command.execute(tx, actor, { ...input, version: 1 })).rejects.toThrow('STALE_REVISION')
  await expect(command.execute(tx, actor, { ...input, expectedConfigVersion: 2 })).rejects.toThrow('STALE_REVISION')
  expect(writes).toEqual([])
  expect(await command.execute(tx, actor, input)).toMatchObject({
    changed: true,
    receipt: { revision: '3', value: { measured: true, version: 3 } }
  })
  expect(writes).toEqual(['save', 'revision', 'audit', 'remember'])
})
