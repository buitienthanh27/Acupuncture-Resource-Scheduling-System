import { expect, it, vi } from 'vitest'
import type { TransactionContext as Tx } from '../../src/backend/domain/shared/transaction-context.js'
import type {
  EntryReceipt,
  LegacyAccess,
  LegacyEntryDependencies
} from '../../src/backend/application/ports/clinical/legacy-entry.js'
import { LegacyEntry } from '../../src/backend/application/use-cases/patients/legacy-entry.js'

const target = { patientId: 'patient', courseId: 'course', visitId: 'visit', day: '2026-12-22' }
const request = {
  ...target,
  key: 'k1',
  compared: true,
  expectedRecoveryEpoch: 'e',
  expectedConfigVersion: 1,
  sourceId: 'service1',
  field: 'method',
  revision: 'r1'
}

function fixture() {
  const tx = {} as Tx
  const access: LegacyAccess = {
    actorId: 'operator',
    position: 'RECORDS',
    epoch: 'e',
    configVersion: 1,
    now: 1234,
    readable: ['method', 'time'],
    confirmable: ['method', 'time']
  }
  const source = {
    ...target,
    items: [
      { sourceId: 'service1', field: 'method', revision: 'r1', value: 'method A' },
      {
        sourceId: 'service1',
        field: 'time',
        revision: 'r1',
        value: '08:10',
        intervals: [
          { start: 1, end: 2, employee: 'E01' },
          { start: 2, end: 3, employee: 'E02' },
          { start: 3, end: 4, employee: 'E01' }
        ]
      },
      { sourceId: 'service2', field: 'method', revision: 'r1', value: 'method A' },
      { sourceId: 'service1', field: 'hidden', revision: 'r1', value: 'restricted' }
    ]
  }
  const receipts: EntryReceipt[] = []
  const keys = new Map<string, { position: LegacyAccess['position']; receipt: EntryReceipt }>()
  const audit = vi.fn<LegacyEntryDependencies['audit']>().mockResolvedValue(undefined)
  const invalidate = vi.fn()
  let tail = Promise.resolve()
  const deps: LegacyEntryDependencies = {
    read: (fn) => fn(tx),
    uow: {
      run<T>(fn: (ctx: Tx) => Promise<T>) {
        // Model the serialized target lock and rollback without a database.
        const result = tail.then(async () => {
          const count = receipts.length
          try {
            return await fn(tx)
          } catch (error) {
            receipts.length = count
            throw error
          }
        })
        tail = result.then(
          () => {},
          () => {}
        )
        return result
      }
    },
    access: async (_, session) => (session === 'active' ? access : null),
    source: async () => source,
    latest: async (_, __, epoch) =>
      Array.from(
        new Map(receipts.filter((r) => r.epoch === epoch).map((r) => [r.sourceId + '/' + r.field, r])).values()
      ),
    claim: async (_, { actorId, key, position }) => {
      const saved = keys.get(actorId + '/' + key)
      if (saved && saved.position !== position) throw new Error('IDEMPOTENCY_KEY_REUSED')
      return saved?.receipt ?? null
    },
    append: async (_, receipt) => {
      receipts.push(receipt)
    },
    audit,
    remember: async (_, { actorId, key, position }, receipt) => {
      keys.set(actorId + '/' + key, { position, receipt })
    },
    invalidate
  }
  const use = new LegacyEntry(deps)
  const list = () => use.list('active', target)
  const confirm = (input: Partial<typeof request> = {}) => use.confirm('active', { ...request, ...input })
  return { source, access, receipts, keys, audit, invalidate, use, list, confirm }
}

it('POS-18-S5 keeps A → B → A segments together and masks staff when only time is readable', async () => {
  const f = fixture()
  f.access.readable = ['time', 'employee']
  expect((await f.list()).intervals?.service1).toEqual(f.source.items[1]?.intervals)
  f.access.readable = ['time']
  expect((await f.list()).intervals?.service1).toEqual([
    { start: 1, end: 2 },
    { start: 2, end: 3 },
    { start: 3, end: 4 }
  ])
  f.access.readable = ['method']
  expect(JSON.stringify(await f.list())).not.toContain('intervals')
})

it('POS-18-S5 manual comparison needs no clipboard permission, read and copy never attest', async () => {
  const f = fixture()
  const view = await f.list()
  expect(view.items.map((i) => i.status)).toEqual(['PENDING', 'PENDING', 'PENDING'])
  expect(JSON.stringify(view)).not.toContain('restricted')
  await expect(f.confirm({ compared: false })).rejects.toThrow('INVALID_DATA')
  await expect(f.confirm({ field: 'hidden' })).rejects.toThrow('FORBIDDEN')
  expect(f.receipts).toHaveLength(0)
  const untrusted = { ...request, clipboard: 'private', value: 'method A', actorId: 'impostor', recordedAt: 1 }
  const receipt = await f.use.confirm('active', untrusted)
  expect(receipt).toEqual({
    ...target,
    actorId: 'operator',
    position: 'RECORDS',
    epoch: 'e',
    recordedAt: 1234,
    sourceId: 'service1',
    field: 'method',
    revision: 'r1'
  })
  expect(f.receipts).toEqual([receipt])
  expect(f.audit.mock.calls[0]?.[1]).toEqual(receipt)
  expect([...f.keys.values()]).toEqual([{ position: 'RECORDS', receipt }])
  expect(f.invalidate.mock.calls).toEqual([[]])
})

it('POS-18-S5 corrections affect just one occurrence, including clearing a value, and preserve the old attestation', async () => {
  const f = fixture()
  const first = await f.confirm()
  await f.confirm({ key: 'k2', field: 'time' })
  await f.confirm({ key: 'k3', sourceId: 'service2' })
  expect((await f.list()).items.map((i) => i.status)).toEqual(['CONFIRMED', 'CONFIRMED', 'CONFIRMED'])
  Object.assign(f.source.items[0]!, { revision: 'r2', value: null })
  const corrected = await f.list()
  expect(corrected.items.map((i) => i.status)).toEqual(['RECHECK', 'CONFIRMED', 'CONFIRMED'])
  expect(corrected.items[0]).toMatchObject({ last: first, value: null })
  await expect(f.confirm()).rejects.toThrow('STALE_REVISION')
  await expect(f.confirm({ revision: 'r2' })).rejects.toThrow('IDEMPOTENCY_KEY_REUSED')
  f.access.now++
  await f.confirm({ revision: 'r2', key: 'k4' })
  expect((await f.list()).items[0]).toMatchObject({ status: 'CONFIRMED', last: { revision: 'r2', recordedAt: 1235 } })
  expect(f.receipts[0]).toEqual(first)
  expect(f.receipts).toHaveLength(4)
})

it('POS-18-S5 current assignment and field permissions are required even for retries', async () => {
  const f = fixture()
  await f.confirm()
  await expect(f.use.confirm('revoked', request)).rejects.toThrow('FORBIDDEN')
  await expect(f.use.list('revoked', target)).rejects.toThrow('FORBIDDEN')
  f.access.position = 'GUIDE'
  f.access.confirmable = []
  expect((await f.list()).items[0]?.canConfirm).toBe(false)
  await expect(f.confirm()).rejects.toThrow('FORBIDDEN')
  f.access.readable = []
  await expect(f.list()).rejects.toThrow('FORBIDDEN')
  expect(f.audit).toHaveBeenCalledTimes(1)
})

it('POS-18-S5 rejects mixed patients, courses, visits, dates, sources and stale versions', async () => {
  const f = fixture()
  for (const field of ['patientId', 'courseId', 'visitId', 'day']) {
    await expect(f.confirm({ [field]: field === 'day' ? '2026-12-23' : 'other' })).rejects.toThrow('WORK_NOT_FOUND')
  }
  await expect(f.confirm({ day: '2026-02-30' })).rejects.toThrow('INVALID_DATE')
  await expect(f.confirm({ sourceId: 'other' })).rejects.toThrow('FORBIDDEN')
  await expect(f.confirm({ expectedConfigVersion: 2 })).rejects.toThrow('STALE_REVISION')
  await expect(f.confirm({ expectedRecoveryEpoch: 'previous' })).rejects.toThrow('STALE_REVISION')
  f.source.items.push(f.source.items[0]!)
  await expect(f.list()).rejects.toThrow('STALE_REVISION')
  expect(f.receipts).toEqual([])
  expect(f.invalidate).not.toHaveBeenCalled()
})

it('POS-18-S5 retries and two desks produce one receipt and one audit per revision', async () => {
  const f = fixture()
  const [a, b, c] = await Promise.all([f.confirm(), f.confirm(), f.confirm({ key: 'another' })])
  expect([b, c]).toEqual([a, a])
  await expect(f.confirm({ field: 'time' })).rejects.toThrow('IDEMPOTENCY_KEY_REUSED')
  await expect(f.confirm({ key: 'another', field: 'time' })).rejects.toThrow('IDEMPOTENCY_KEY_REUSED')
  f.access.actorId = 'another operator'
  expect(await f.confirm()).toEqual(a)
  expect(await f.confirm()).toEqual(a)
  f.access.position = 'DOCTOR'
  await expect(f.confirm()).rejects.toThrow('IDEMPOTENCY_KEY_REUSED')
  expect(f.audit).toHaveBeenCalledTimes(1)
  expect(f.invalidate).toHaveBeenCalledTimes(1)
})

it('POS-18-S5 audit failure rolls back, and loss of the response after commit is safe to retry', async () => {
  const f = fixture()
  f.audit.mockRejectedValueOnce(new Error('audit failed'))
  await expect(f.confirm()).rejects.toThrow('audit failed')
  expect(f.receipts).toEqual([])
  expect(f.invalidate).not.toHaveBeenCalled()
  f.invalidate.mockImplementationOnce(() => {
    throw new Error('connection lost')
  })
  await expect(f.confirm()).rejects.toThrow('connection lost')
  expect(await f.confirm()).toEqual(f.receipts[0])
  expect(f.receipts).toHaveLength(1)
  expect(f.invalidate).toHaveBeenCalledTimes(1)
})
