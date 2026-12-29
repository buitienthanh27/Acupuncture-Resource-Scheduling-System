import { expect, it } from 'vitest'
import { claims } from '../../src/backend/domain/scheduling/availability.js'
import { forecast } from '../../src/backend/domain/scheduling/forecast.js'
import { solve } from '../../src/backend/domain/scheduling/solve.js'
import { metrics } from '../../src/backend/domain/scheduling/simulation.js'
import { validateSchedule } from '../../src/backend/domain/scheduling/validate.js'
import { at, busy, demand, direct, electric, fixture, staff } from './scheduling-fixture.js'

it('matches exhaustive assignments in every two-patient, two-staff qualification matrix', () => {
  for (let mask = 0; mask < 16; mask++) {
    const s = fixture([demand('P1', [direct('x')]), demand('P2', [direct('y')])], 17)
    s.beds = [...s.beds, { ...s.beds[0]!, id: 'G2' }]
    const can = (person: number, job: number) => !!(mask & (1 << (2 * person + job)))
    s.employees = [0, 1].map((i) =>
      staff(
        'E' + i,
        ['x', 'y'].filter((_, j) => can(i, j))
      )
    )
    const first = can(0, 0) || can(1, 0)
    const both = (can(0, 0) && can(1, 1)) || (can(1, 0) && can(0, 1))
    const count = both ? 2 : Number(first || can(0, 1) || can(1, 1))
    const r = solve(s)
    expect(r.score.completedWithinH).toBe(count)
    expect(r.schedule.some((x) => x.visit === 'P1')).toBe(first)
    expect(validateSchedule(s, r.schedule, r.horizon)).toBeNull()
    expect(solve({ ...s, employees: [...s.employees].reverse(), beds: [...s.beds].reverse() })).toEqual(r)
  }
})

it('keeps the exam desk until cleaned and the examiner until their own transition ends', () => {
  const s = fixture([{ ...demand(), needsExam: true }])
  s.beds = [...s.beds, { ...s.beds[0]!, id: 'desk', kind: 'EXAM_DESK' }]
  const r = solve(s)
  const h = claims(r.schedule[0]!)
  expect(h.find((x) => x.kind === 'EXAM_DESK')?.end).toBe(at(12))
  expect(h.find((x) => x.kind === 'STAFF_DIRECT')?.end).toBe(at(11))
  s.holds = [busy('desk', 11, 16, 'EXAM_DESK')]
  expect(solve(s).schedule[0]?.parts[0]?.start).toBe(at(16))
  expect(validateSchedule(s, r.schedule, r.horizon)).toBe('RESOURCE_CONFLICT')
})

it('cannot prefer a portable device merely because its identifier sorts before the fitted device', () => {
  const s = fixture([demand('P1', [electric])])
  s.machines = [...s.machines, { ...s.machines[0]!, id: 'A', mobility: 'PORTABLE_POOL' }]
  expect(solve(s).schedule[0]?.parts[0]?.equipment).toBe('M1')
})

it('recomputes metrics from the schedule and rejects a forged horizon', () => {
  const s = fixture(),
    r = solve(s)
  r.score.waitingCost = -1
  expect(metrics(s, r).waitingCost).toBe(5 * 60000)
  expect(() => metrics(s, { ...r, horizon: at(61) })).toThrow('INVALID_HORIZON')
})

it('replays a tight candidate budget without bypassing the first patient or inventing capacity', () => {
  const s = fixture([demand(), demand('P2')])
  s.policy.candidates = 1
  const r = solve(s)
  expect(r.termination).toBe('CANDIDATE_LIMIT')
  expect(r.exploredCount).toBe(1)
  expect(r.schedule.map((v) => v.visit)).toEqual(['P1'])
  expect(solve(structuredClone(s))).toEqual(r)
  expect(forecast(s, { mix: [{ packageId: 'pkg', weight: 1 }], initialExamRatio: 0 }, s.queue).additionalNew).toBeNull()
})

it('DSP-17-Cloudinary an exhausted queue audit cannot certify a placement for the later patient', () => {
  const later = demand('P2')
  const s = fixture([demand('P1'), later])
  const schedule = solve({ ...s, queue: [later] }).schedule
  expect(schedule).toHaveLength(1)
  expect(validateSchedule(s, schedule, s.shiftEnd, { left: 0, limited: false })).toBe('UNPROVEN_PRIORITY')
  expect(validateSchedule(s, schedule, s.shiftEnd)).toBe('QUEUE_PRIORITY')
})
