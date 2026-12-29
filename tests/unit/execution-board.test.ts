import { it, expect, vi } from 'vitest'
import { ReadDispatchBoard } from '../../src/backend/application/use-cases/scheduling/board.js'
import { readInputs } from '../../src/backend/application/use-cases/scheduling/inputs.js'
import { fixture } from './scheduling-fixture.js'

vi.mock('../../src/backend/application/use-cases/scheduling/inputs.js', () => ({ readInputs: vi.fn() }))
it('EXE-01/05 checks scope before reading, projects only desk fields and refuses a mismatched snapshot', async () => {
  const snapshot = fixture([])
  vi.mocked(readInputs).mockResolvedValue({ snapshot, programs: [] } as Awaited<ReturnType<typeof readInputs>>)
  const desk = { recovery: false, revision: snapshot.revision, epoch: snapshot.epoch }
  const requireScope = vi.fn().mockRejectedValueOnce(new Error('denied'))
  const tx = {},
    run = vi.fn((fn) => fn(tx))
  const records = [
    { id: 'a', displayName: 'Test', internalCode: 'T', windowKey: snapshot.windowKey, phone: 'PRIVATE' },
    { id: 'past', displayName: 'PRIVATE', windowKey: 'past' }
  ]
  const orders = {
    windows: { current: () => ({ snapshot: {} }) },
    resources: {
      desk: () => desk,
      configuration: () => ({ preferences: {} }),
      roster: () => ({
        employees: [{ id: 'e', name: 'E', employment: 'ACTIVE', phone: 'PRIVATE', jobTitle: 'PRIVATE' }],
        beds: [],
        machines: []
      }),
      historyOptions: () => ({}),
      treatmentOptions: () => ({ methods: [] })
    },
    desk: { forTransaction: () => ({ queue: () => records }) }
  }
  const query = new ReadDispatchBoard(
    ...([
      { require: requireScope, reader: { runner: { run } } },
      { orders, clinical: { active: () => [] } },
      (x: unknown) => x,
      {}
    ] as unknown as ConstructorParameters<typeof ReadDispatchBoard>)
  )
  await expect(query.execute('a')).rejects.toThrow('denied')
  expect(run).not.toHaveBeenCalled()
  expect(requireScope).toHaveBeenCalledWith('a', 'board:read')
  const board = await query.execute('a')
  expect(board).toMatchObject({
    actorId: 'a',
    asOf: snapshot.asOf,
    revision: snapshot.revision,
    visits: [{ code: 'T' }]
  })
  expect(JSON.stringify(board)).not.toContain('PRIVATE')
  desk.revision = '0'
  await expect(query.execute('a')).rejects.toMatchObject({ code: 'STALE_REVISION' })
  desk.recovery = true
  await expect(query.execute('a')).rejects.toMatchObject({ code: 'RECOVERY_REQUIRED' })
})
