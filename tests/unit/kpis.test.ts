import { expect, it } from 'vitest'
import { KpiCalculator, type KpiInput, type SimulationRun } from '../../src/backend/domain/reporting/kpis.js'
const m = 60000
const span = (id: string, start: number, end: number | null) => ({
  id,
  start: start * m,
  end: end === null ? null : end * m
})
const calc = (input: KpiInput) => new KpiCalculator().calculate(input)
function fixture(): KpiInput {
  return {
    window: { from: 0, to: 600 * m, asOf: 600 * m },
    actual: {
      sessions: [],
      methods: [],
      steps: [],
      direct: [],
      exams: [],
      queue: [],
      bedWork: [],
      cleaning: [],
      waitingForCleaner: []
    },
    history: { sessions: [], methods: [] },
    conflicts: null,
    availability: { beds: null, staff: null, ready: null },
    assumptions: { bed: null, staff: null, toleranceMinutes: null }
  }
}
it('BKPI-01/10 distinct completed work by treatment end, not by cleanup, imported history or participants', () => {
  const i = fixture()
  const normal = { id: 'one', end: 0, outcome: 'NORMAL' as const, packageId: 'v1', complete: true }
  i.actual.sessions = [
    normal,
    normal,
    { ...normal, id: 'two', end: 599 * m },
    { ...normal, id: 'three', end: i.window.to },
    { ...normal, id: 'four', outcome: 'INTERRUPTED_COUNTED' },
    { ...normal, id: 'ongoing', end: null },
    { ...normal, id: 'short', complete: false }
  ]
  const method = { execution: 'one', methodId: 'm1', end: 10 * m, completed: true }
  i.actual.methods = [method, method, { ...method, execution: 'two', completed: false }]
  i.history.sessions = [normal]
  expect(calc(i)).toMatchObject({
    actual: { normal: 2, interruptedCounted: 1, packages: { v1: 2 }, methods: { m1: 1 } },
    history: { normal: 1 }
  })
})
it('BKPI-02/03 bounds preserve each shift and bed, shared buffer counted once and exam demand removed', () => {
  const i = fixture()
  i.availability.beds = Array.from({ length: 9 }, (_, n) => [span('b' + n, 0, 240), span('b' + n, 360, 570)]).flat()
  i.availability.staff = [span('a', 0, 240), span('a', 30, 40)]
  i.actual.exams = [span('a', 0, 15)]
  i.assumptions = { bed: { kind: 'HOMOGENEOUS', minutes: 32 }, staff: { minutes: 45 }, toleranceMinutes: null }
  expect(calc(i).bounds).toMatchObject({ bedBound: 117, staffBound: 5 })
  i.assumptions.bed = { kind: 'HOMOGENEOUS', minutes: 30 }
  expect(calc(i).bounds.bedBound).toBe(135)
  i.assumptions.bed = { kind: 'FIXED_MIX', minutes: 32 }
  expect(calc(i).bounds.bedBound).toBe(126)
  i.assumptions.bed = { kind: 'HOMOGENEOUS', minutes: 27 + 1 + 15 + 2 }
  expect(calc(i).bounds.bedBound).toBe(81)
})
it('BKPI-04/05/07 clips actual unions to snapshot, preserves unknown duty and separates waiting for cleaning', () => {
  const i = fixture()
  expect(calc(i)).toMatchObject({
    directUse: { percent: null },
    bedUse: { percent: null },
    bounds: { bedBound: null, staffBound: null }
  })
  i.window.asOf = 60 * m
  i.availability.staff = []
  expect(calc(i).directUse.percent).toBeNull()
  i.availability.staff = [span('A', 0, 50)]
  i.availability.beds = [span('G', 0, 90)]
  i.actual.bedWork = [span('G', -10, 20), span('G', 10, 25), span('G', 55, null)]
  i.actual.direct = [span('A', 5, 20)]
  i.actual.exams = [span('A', 0, 10)]
  i.actual.cleaning = [span('G', 30, 32)]
  i.actual.waitingForCleaner = [span('G', 25, 30)]
  i.availability.ready = [span('G', 32, 55)]
  expect(calc(i)).toMatchObject({
    directUse: { percent: 40 },
    bedUse: { percent: 50, ongoing: true },
    bedMinutes: { waitingForCleaner: 5, cleaning: 2, ready: 23 }
  })
})
it('BKPI-06/09 absence keeps age, deferred morning visit never extends the afternoon wait', () => {
  const i = fixture()
  const visit = { visit: 'a', queued: 0, started: 35 * m, left: null, absences: [span('a', 10, 20)] }
  i.actual.queue = [
    visit,
    { ...visit, visit: 'am', started: null, left: { at: 50 * m, examined: true, reason: 'Hẹn lại' } },
    { ...visit, visit: 'pm', queued: 400 * m, started: 405 * m, absences: [] },
    { ...visit, visit: 'waiting', queued: 590 * m, started: null, absences: [] }
  ]
  expect(calc(i)).toMatchObject({
    wait: { sample: 2, mean: 20, pending: [10], absentMinutes: 10 },
    departures: { 'AFTER_EXAM:Hẹn lại': 1 }
  })
  i.window.to = 240 * m
  expect(calc(i).wait).toMatchObject({ mean: 35, pending: [] })
  i.window = { from: 360 * m, to: 600 * m, asOf: 600 * m }
  expect(calc(i)).toMatchObject({ wait: { sample: 1, mean: 5, pending: [10] }, departures: {} })
  expect(calc(fixture()).wait.mean).toBeNull()
})
it('BKPI-08/11 retries and late steps deduplicate, matched simulations never enter actuals', () => {
  const i = fixture()
  i.assumptions.toleranceMinutes = 1
  i.actual.steps = [
    { session: 'one', end: 3 * m, due: m },
    { session: 'one', end: 6 * m, due: 2 * m },
    { session: 'two', end: 2 * m, due: m }
  ]
  i.conflicts = [
    { requestId: 'q', at: 1 },
    { requestId: 'q', at: 2 }
  ]
  const base: SimulationRun = {
    resources: ['b1'],
    fingerprint: 'same',
    status: 'BEST_FOUND',
    validated: true,
    completedWithinH: 5,
    waitingCost: 90
  }
  i.simulation = {
    base,
    extra: { ...base, resources: ['b1', 'b2'], status: 'TIMEOUT', completedWithinH: 6, waitingCost: 50 }
  }
  expect(calc(i)).toMatchObject({
    late: 1,
    conflicts: 1,
    actual: { normal: 0 },
    simulation: { completedDelta: 1, waitingDelta: -40, extra: 'TIMEOUT' }
  })
  i.simulation.extra.fingerprint = 'different'
  expect(calc(i).simulation?.completedDelta).toBeNull()
  i.simulation.extra.fingerprint = 'same'
  i.simulation.extra.status = 'INFEASIBLE'
  expect(calc(i).simulation?.comparable).toBe(false)
})
