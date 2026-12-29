import { expect, it } from 'vitest'
import { allocate, forecast } from '../../src/backend/domain/scheduling/forecast.js'
import { bedBound, metrics } from '../../src/backend/domain/scheduling/simulation.js'
import { solve } from '../../src/backend/domain/scheduling/solve.js'
import type { Program } from '../../src/backend/domain/scheduling/model.js'
import {
  EvaluateDispatch,
  ForecastRemainingShiftCapacity
} from '../../src/backend/application/use-cases/scheduling/evaluate.js'
import {
  RunCapacitySimulation,
  ReadSimulationComparison
} from '../../src/backend/application/use-cases/scheduling/simulate.js'
import type { SchedulingDeps } from '../../src/backend/application/ports/clinical/scheduling.js'
import { accepting, openSnapshot } from '../../src/backend/domain/resources/calendar.js'
import { at, busy, demand, direct, electric, fixture, staff } from './scheduling-fixture.js'

const profile = { mix: [{ packageId: 'pkg', weight: 1 }], initialExamRatio: 0 }
const programs: Program[] = [
  { packageId: 'pkg', packageVersion: 1, items: [direct('heat')], packageFlexible: false, orderFlexible: false }
]

it('uses exact largest remainders and apportions rounded-up exams reproducibly', () => {
  const mix = [
    { packageId: 'Z', weight: 1 },
    { packageId: 'A', weight: 1 }
  ]
  const data = { mix, initialExamRatio: 0.4 }
  const expected = [
    { packageId: 'A', count: 3, exams: 2 },
    { packageId: 'Z', count: 2, exams: 1 }
  ]
  expect(allocate({ ...data, initialExamRatio: 0.41 }, 5)).toEqual(expected)
  expect(allocate(data, 5).map((r) => r.exams)).toEqual([1, 1])
  expect(allocate({ ...data, mix: [...mix].reverse() }, 5)).toEqual(allocate(data, 5))
  expect(() => allocate({ ...data, mix: [mix[0]!, mix[0]!] }, 1)).toThrow('INVALID_PROFILE')
  expect(() => allocate({ ...data, initialExamRatio: 2 }, 1)).toThrow('INVALID_PROFILE')
  for (let n = 0; n < 80; n++) {
    const rows = allocate(data, n)
    expect(rows.reduce((a, b) => a + b.count, 0)).toBe(n)
    expect(rows.reduce((a, b) => a + b.exams, 0)).toBe(Math.ceil(n * 0.4))
    expect(rows.every((r) => r.exams <= r.count)).toBe(true)
  }
})

it('FIX-SHIFT counts only incremental capacity, marks unknowns, and uses the full remaining shift', () => {
  const s = fixture()
  expect(forecast(s, profile, programs)).toMatchObject({ waiting: 1, feasible: 1, unserved: 0, additionalNew: 2 })
  expect(forecast({ ...s, queue: [] }, profile, programs).additionalNew).toBe(3)
  expect(forecast(fixture([], 170), profile, programs).additionalNew).toBe(10)
  const queue = Array.from({ length: 10 }, (_, i) => demand('P' + i, [direct('heat', i === 6 ? 160 : 15)]))
  for (const v of queue.slice(7)) v.guard = 'MISSING'
  const r = forecast(fixture(queue, 136), profile, programs)
  expect(r).toMatchObject({ waiting: 10, feasible: 6, unserved: 1, unknown: 3, additionalNew: 2, conditional: true })
  expect(JSON.parse(JSON.stringify(r))).toEqual(r)
})

it('distinguishes missing assumptions, the cutoff, insufficient beds and a required exam', () => {
  const s = fixture()
  expect(forecast(s, null, [])).toMatchObject({ status: 'NEEDS_PROFILE', additionalNew: null })
  expect(forecast({ ...s, effectiveCutoff: s.asOf }, profile, programs)).toMatchObject({
    status: 'INTAKE_CLOSED',
    feasible: 1,
    additionalNew: 0
  })
  expect(forecast({ ...s, beds: [] }, profile, programs).additionalNew).toBe(0)
  const exam = { ...profile, initialExamRatio: 1 }
  expect(forecast(s, exam, programs).additionalNew).toBe(0)
  const desk = { ...s.beds[0]!, kind: 'EXAM_DESK' as const, id: 'desk' }
  expect(forecast({ ...s, beds: [...s.beds, desk] }, exam, programs).additionalNew).toBe(1)
  expect(s.accepting).toBe(true)
})

it('does not pool residual minutes across shifts or count drain as within-H throughput', () => {
  expect(bedBound(9, [240, 210], 32)).toBe(117)
  expect(bedBound(9, [240, 210], 30)).toBe(135)
  const s = fixture()
  expect(metrics(s, solve(s, at(10)))).toMatchObject({ completedWithinH: 0, drainEnd: at(17) })
  const none = fixture([])
  none.beds = []
  expect(metrics(none, solve(none))).toMatchObject({ bedUtilization: null, meanServedWait: null })
})

function deps(): SchedulingDeps {
  let open = false
  return {
    require: async (actor) => {
      if (actor !== 'leader') throw Error('FORBIDDEN')
    },
    digest: (x) => 'hash:' + x.length,
    reader: {
      runner: {
        async run(read) {
          open = true
          try {
            return await read({} as never)
          } finally {
            open = false
          }
        }
      },
      read: async () => ({ snapshot: fixture(), programs })
    },
    executor: {
      async run(job) {
        expect(open).toBe(false)
        if (job.type === 'forecast')
          return { type: job.type, result: forecast(job.snapshot, job.profile, job.programs) }
        const result = solve(job.snapshot, job.type === 'simulate' ? job.horizon : undefined)
        return job.type === 'evaluate'
          ? { type: job.type, result }
          : { type: job.type, result, metrics: metrics(job.snapshot, result) }
      }
    }
  }
}

it('closes the consistent snapshot before CPU work, checks permissions and stops on abort', async () => {
  const d = deps(),
    control = new AbortController()
  const read = new EvaluateDispatch(d)
  const r = await read.execute('leader', control.signal)
  expect(r.expected[0]).toMatchObject({ visit: 'P1', version: 1, orderVersion: 1 })
  expect((await new ForecastRemainingShiftCapacity(d).execute('leader', profile, control.signal)).additionalNew).toBe(2)
  await expect(read.execute('other', control.signal)).rejects.toThrow('FORBIDDEN')
  control.abort()
  await expect(read.execute('leader', control.signal)).rejects.toThrow()
})

it('compares only paired runs with one extra resource and rejects a changed horizon or non-synthetic data', async () => {
  const s = fixture([demand(), demand('P2')], 17)
  s.beds = [...s.beds, { ...s.beds[0]!, id: 'G2' }]
  const scenario = { seed: 'pair', dataset: 'SYNTHETIC' as const, horizon: s.shiftEnd, snapshot: s }
  const run = new RunCapacitySimulation(deps()),
    compare = new ReadSimulationComparison()
  const signal = new AbortController().signal
  const a = await run.execute('leader', scenario, signal)
  const b = await run.execute(
    'leader',
    { ...scenario, snapshot: { ...s, employees: [staff('A'), staff('B')] } },
    signal
  )
  expect(compare.execute(a, b)).toMatchObject({ completedDelta: 1, waitingDelta: -17 * 60000 })
  expect(JSON.parse(JSON.stringify(b))).toEqual(b)
  expect(() => compare.execute(a, { ...b, manifest: { ...b.manifest, horizon: at(16) } })).toThrow('UNPAIRED_SCENARIOS')
  await expect(run.execute('leader', { ...scenario, dataset: 'ACTUAL' as never }, signal)).rejects.toThrow(
    'INVALID_SCENARIO'
  )
})

it.each(['CONTINUITY', 'BALANCE_LOAD'] as const)(
  'POS-19-S2/S3 keeps the same coverage and change count for online, forecast and simulation · %s',
  async (mode) => {
    for (const split of [true, false]) {
      const items = [direct('a'), direct('b'), direct('c')]
      const s = fixture([{ ...demand('X', items), prior: ['A'], previousPrimary: 'A' }])
      s.policy.tieBreakMode = mode
      s.employees = [staff('A', ['a', 'c']), staff('B', split ? ['a', 'b'] : ['a', 'b', 'c'])]
      const d = deps(),
        signal = new AbortController().signal
      d.reader.read = async () => ({ snapshot: s, programs: [] })
      const online = await new EvaluateDispatch(d).execute('leader', signal)
      const sim = await new RunCapacitySimulation(d).execute(
        'leader',
        { dataset: 'SYNTHETIC', seed: 'staff', snapshot: s, horizon: s.shiftEnd },
        signal
      )
      const predicted = await new ForecastRemainingShiftCapacity(d).execute('leader', null, signal)
      expect(online.schedule[0]?.parts.map((p) => p.employee)).toEqual(split ? ['B', 'B', 'A'] : ['B', 'B', 'B'])
      expect(sim.schedule).toEqual(online.schedule)
      for (const result of [online, predicted, sim]) {
        expect(result.preference).toBe(mode)
        expect(result.assignments).toMatchObject([{ visit: 'X', whole: !split, changes: split ? 1 : 0 }])
      }
    }
  }
)

it('uses the same duty, resources, skill and method gates in simulation, forecast and online', async () => {
  const s = fixture([demand('X', [direct('added', 13)])], 30)
  const run = new RunCapacitySimulation(deps())
  const verify = async (count: number) => {
    const a = solve(s)
    const b = forecast(s, null, [])
    const c = await run.execute(
      'leader',
      { dataset: 'SYNTHETIC', seed: 'scope', horizon: s.shiftEnd, snapshot: s },
      new AbortController().signal
    )
    expect([a.schedule.length, b.feasible, c.metrics.completedWithinH]).toEqual([count, count, count])
    expect(c.schedule).toEqual(a.schedule)
  }
  await verify(0)
  s.employees = [staff('A', ['added']), staff('B', ['added'])]
  await verify(1)
  s.policy.tieBreakMode = 'BALANCE_LOAD'
  s.employees = [{ ...s.employees[0]!, duty: 'ON_BREAK' }, s.employees[1]!]
  await verify(1)
  s.beds = [{ ...s.beds[0]!, admin: 'DRAINING' }]
  await verify(0)
  s.beds = []
  await verify(0)
})

it('handles the exact cutoff, extension without extra time, unknown and zero without changing intake', () => {
  const s = fixture([], 60)
  const oneSecondBefore = s.effectiveCutoff - 1000
  expect(forecast({ ...s, asOf: oneSecondBefore }, profile, programs).additionalNew).toBe(1)
  expect(forecast({ ...s, asOf: s.effectiveCutoff }, profile, programs).status).toBe('INTAKE_CLOSED')
  const extension = { ...s, asOf: at(44), effectiveCutoff: at(50) }
  expect(forecast(extension, profile, programs)).toMatchObject({ additionalNew: 0, shiftEnd: at(60) })
  expect(extension.accepting).toBe(true)
  expect(forecast({ ...s, queue: [{ ...demand(), guard: 'MISSING' }] }, null, [])).toMatchObject({
    waiting: 1,
    unknown: 1,
    feasible: 0,
    unserved: 0,
    additionalNew: null
  })
  expect(forecast({ ...s, queue: [{ ...demand(), windowKey: 'other' }] }, profile, programs).waiting).toBe(0)
})

it('FIX-SHIFT-01..04 uses the dated morning gate, preserves buffers, monitor approval and leaves later shifts closed', () => {
  const atLocal = (t: string) => Date.parse('2026-12-18T' + t + '+07:00')
  const am = openSnapshot(
    {
      timezone: 'Asia/Ho_Chi_Minh',
      cutoffBeforeEndMinutes: 20,
      windows: [
        { code: 'AM', start: '07:30', end: '11:30' },
        { code: 'PM', start: '13:30', end: '17:00' }
      ]
    },
    1,
    atLocal('07:30'),
    'owner'
  )
  const s = {
    ...fixture([], 60),
    asOf: atLocal('10:30'),
    shiftEnd: am.end,
    effectiveCutoff: am.cutoff,
    windowKey: am.key
  }
  const waiting = { ...demand(), windowKey: am.key, queued: atLocal('10:25') }
  expect(forecast(s, profile, programs).additionalNew).toBe(3)
  expect(forecast({ ...s, queue: [waiting] }, profile, programs)).toMatchObject({ feasible: 1, additionalNew: 2 })
  expect(forecast({ ...s, queue: [{ ...waiting, guard: 'CLINICAL_HOLD' }] }, profile, programs)).toMatchObject({
    unknown: 1,
    conditional: true,
    feasible: 0
  })
  expect(forecast({ ...s, asOf: atLocal('11:09:59') }, profile, programs).additionalNew).toBe(1)
  expect(forecast({ ...s, asOf: atLocal('11:10:00') }, profile, programs).status).toBe('INTAKE_CLOSED')
  const extended = { ...s, effectiveCutoff: atLocal('11:20') }
  expect(forecast({ ...extended, asOf: atLocal('11:13:00') }, profile, programs).additionalNew).toBe(1)
  expect(forecast({ ...extended, asOf: atLocal('11:13:01') }, profile, programs)).toMatchObject({
    additionalNew: 0,
    shiftEnd: am.end
  })
  expect(extended.accepting).toBe(true)
  const machine = [{ ...programs[0]!, items: [electric] }]
  expect(forecast(s, profile, machine).additionalNew).toBe(2)
  const occupied = { ...busy('A', 0, null, 'MONITOR'), start: s.asOf }
  expect(
    forecast({ ...s, employees: [{ ...staff('A'), monitorLimit: 1 }], holds: [occupied] }, profile, machine)
      .additionalNew
  ).toBe(0)
  expect(accepting(am, 'OPEN', atLocal('13:30'), false)).toBe(false)
  expect(accepting(am, 'OPEN', atLocal('10:30') + 86400000, false)).toBe(false)
})
