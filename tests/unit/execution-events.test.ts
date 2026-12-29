import { afterEach, expect, it, vi } from 'vitest'
import type { Request, Response } from 'express'
import { BoardEvents, type State, type BoardSignal } from '../../src/backend/presentation/routers/board-events.js'

afterEach(() => vi.useRealTimers())
const state: State = {
  user: 'u',
  session: 's',
  boardRevision: '9007199254740993',
  recoveryEpoch: 'epoch1',
  serverTime: 11
}
async function connect(read: () => Promise<State>, last?: string, slow = false) {
  const events = new BoardEvents()
  const data: BoardSignal[] = []
  const end = vi.fn(),
    destroy = vi.fn()
  const res = {
    locals: { hash: 'secret' },
    setHeader: vi.fn(),
    once: vi.fn(),
    end,
    destroy,
    write(message: string) {
      data.push(JSON.parse(message.split('data: ')[1]!))
      return !slow
    }
  }
  await events.subscribe(read)({ get: () => last } as unknown as Request, res as unknown as Response, vi.fn())
  return { events, data, end, destroy }
}
it('EXE-06 no replay after restart, coalesce invalidations during a read, disconnect on epoch change', async () => {
  vi.useFakeTimers()
  let value = state
  const signal = Promise.withResolvers<State>()
  const read = vi
    .fn(async () => value)
    .mockResolvedValueOnce(state)
    .mockReturnValueOnce(signal.promise)
  const { events, data, end } = await connect(read, '9007199254740994')
  expect(data[0]).toEqual({
    type: 'resync_required',
    boardRevision: state.boardRevision,
    recoveryEpoch: 'epoch1',
    serverTime: 11
  })
  events.publish()
  events.publish()
  events.publish()
  value = { ...state, boardRevision: '9007199254740995' }
  signal.resolve({ ...state, boardRevision: '9007199254740994' })
  await vi.advanceTimersByTimeAsync(1)
  expect(data.map((x) => x.boardRevision)).toEqual(['9007199254740993', '9007199254740994', '9007199254740995'])
  value = { ...state, recoveryEpoch: 'epoch2', boardRevision: '1' }
  await vi.advanceTimersByTimeAsync(5000)
  expect(end).toHaveBeenCalledOnce()
  expect(data).toHaveLength(3)
  const next = await connect(read, '9007199254740995')
  expect(next.data[0]).toMatchObject({ type: 'resync_required', boardRevision: '1', recoveryEpoch: 'epoch2' })
  next.events.close()
})
it('EXE-05/06 slow clients, changed desk identity and revoked sessions stop delivery', async () => {
  vi.useFakeTimers()
  const slow = await connect(async () => state, undefined, true)
  expect(slow.destroy).toHaveBeenCalledOnce()
  slow.events.publish()
  expect(slow.data).toHaveLength(1)
  const { events, data, end } = await connect(
    vi.fn(async () => ({ ...state, user: 'different' })).mockResolvedValueOnce(state)
  )
  events.publish()
  await vi.advanceTimersByTimeAsync(1)
  expect(end).toHaveBeenCalledOnce()
  expect(data).toHaveLength(1)
  const other = await connect(async () => state)
  other.events.revoke('u', 's')
  other.events.publish()
  expect(other.end).toHaveBeenCalledOnce()
  expect(other.data).toHaveLength(1)
})

it('EXE-06 catches a commit between the first read and attaching the stream', async () => {
  const events = new BoardEvents()
  const write = vi.fn(() => true)
  const first = Promise.withResolvers<State>()
  const opening = events.subscribe(
    vi.fn(async () => ({ ...state, boardRevision: '9007199254740994' })).mockReturnValueOnce(first.promise)
  )(
    { get: () => undefined } as unknown as Request,
    { locals: { hash: 'h' }, once: vi.fn(), setHeader: vi.fn(), end: vi.fn(), write } as unknown as Response,
    vi.fn()
  )
  events.publish()
  first.resolve(state)
  await opening
  events.close()
  expect(write).toHaveBeenCalledTimes(2)
  expect(write).toHaveBeenLastCalledWith(expect.stringContaining('9007199254740994'))
})

it('SEC-04 rechecks a quiet stream every second and sends nothing after loss of access', async () => {
  vi.useFakeTimers()
  const read = vi
    .fn(async () => state)
    .mockResolvedValueOnce(state)
    .mockRejectedValueOnce(new Error('revoked'))
  const { end, data } = await connect(read)
  await vi.advanceTimersByTimeAsync(999)
  expect(read).toHaveBeenCalledOnce()
  await vi.advanceTimersByTimeAsync(1)
  expect(end).toHaveBeenCalledOnce()
  await vi.advanceTimersByTimeAsync(5000)
  expect(read).toHaveBeenCalledTimes(2)
  expect(data).toHaveLength(1)
})
