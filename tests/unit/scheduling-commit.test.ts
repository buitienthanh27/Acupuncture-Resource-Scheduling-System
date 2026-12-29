import { expect, it, vi } from 'vitest'
import {
  allocateGroup,
  CommitDispatch,
  lockQueue,
  type WriteDependencies,
  type DispatchCommand
} from '../../src/backend/application/use-cases/scheduling/commit.js'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import { solve } from '../../src/backend/domain/scheduling/solve.js'
import { demand, fixture } from './scheduling-fixture.js'

const user = { actor: 'owner', epoch: 'epoch', reason: 'Phân công', key: 'once', expectedConfigVersion: 1 }
const tx = {} as TransactionContext
const s = fixture([demand('P1'), demand('P2')])
const input: DispatchCommand = {
  operation: 'COMMIT',
  source: 'MANUAL_OVERRIDE',
  mode: s.mode,
  windowKey: s.windowKey,
  revision: s.revision,
  asOf: s.asOf,
  expected: s.queue.map((v) => ({
    visit: v.id,
    version: v.version,
    courseVersion: v.courseVersion,
    orderId: v.orderId,
    orderVersion: v.orderVersion
  })),
  schedule: solve({ ...s, queue: [s.queue[1]!] }).schedule,
  exceptions: []
}

it('DSP-06/13/14 locks before rechecking, rejects a changed queue and persists one earlier/later pair', async () => {
  const lock = vi.fn(),
    lockAndRead = vi.fn(),
    current = vi.fn(),
    reserve = vi.fn().mockResolvedValue('session')
  const deps = {
    clinical: { waiting: () => s.queue },
    allocations: { lock, reserve },
    orders: { windows: { current }, resources: { lockAndRead, procedurePair: () => true, applyBedState: vi.fn() } }
  } as unknown as WriteDependencies
  await lockQueue(deps, tx, input)
  expect(lock).toHaveBeenCalledWith(tx, s.queue)
  expect(lockAndRead).toHaveBeenCalledWith(tx, { beds: ['G1'], employees: ['A'], machines: [] })
  expect(lock.mock.invocationCallOrder[0]).toBeLessThan(lockAndRead.mock.invocationCallOrder[0]!)
  expect(lockAndRead.mock.invocationCallOrder[0]).toBeLessThan(current.mock.invocationCallOrder[0]!)
  const apply = () => allocateGroup(deps, tx, input, s, user.actor, user.reason)
  await expect(
    allocateGroup(deps, tx, input, { ...s, queue: [...s.queue, demand('P3')] }, user.actor, user.reason)
  ).rejects.toThrow('STALE_REVISION')
  await expect(apply()).rejects.toThrow('QUEUE_PRIORITY')
  expect(reserve).not.toHaveBeenCalled()
  const exception = { earlier: 'P1', later: 'P2', reason: 'Đã đối chiếu' }
  await allocateGroup(deps, tx, { ...input, exceptions: [exception] }, s, user.actor, user.reason)
  expect(reserve).toHaveBeenCalledTimes(1)
  expect(reserve).toHaveBeenCalledWith(
    tx,
    expect.objectContaining({ bypasses: [{ earlier: 'P1', reason: exception.reason }] })
  )
})

it('DSP-06 retries the entire command on serialization and deadlock only, keeping the key and avoiding duplicate events', async () => {
  const receipt = { value: { assigned: [] }, revision: '2', configVersion: 1, pending: false }
  const claim = vi
    .fn()
    .mockRejectedValueOnce({ code: '40001' })
    .mockRejectedValueOnce({ code: '40P01' })
    .mockResolvedValue(receipt)
  const run = vi.fn((work: (context: TransactionContext) => Promise<unknown>) => work(tx))
  const publish = vi.fn()
  const deps = {
    orders: { uow: { run }, windows: { current: () => s }, security: { claim, require: vi.fn() }, publish }
  } as unknown as WriteDependencies
  const commit = new CommitDispatch(deps)
  expect(await commit.execute(user, input)).toEqual(receipt)
  expect(run).toHaveBeenCalledTimes(3)
  for (const call of claim.mock.calls) expect(call[1]).toMatchObject({ key: 'once', payload: input })
  claim.mockRejectedValue({ code: '40001' })
  await expect(commit.execute(user, input)).rejects.toThrow('RETRY_REQUIRED')
  expect(run).toHaveBeenCalledTimes(6)
  claim.mockRejectedValue({ code: '23P01' })
  await expect(commit.execute(user, input)).rejects.toThrow('RESOURCE_CONFLICT')
  expect(run).toHaveBeenCalledTimes(7)
  expect(publish).not.toHaveBeenCalled()
})
