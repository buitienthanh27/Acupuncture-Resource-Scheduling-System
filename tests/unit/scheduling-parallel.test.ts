import { expect, it } from 'vitest'
import { gapFinder } from '../../src/backend/domain/scheduling/gaps.js'
import { cohort, type Snapshot } from '../../src/backend/domain/scheduling/model.js'
import { solve } from '../../src/backend/domain/scheduling/solve.js'
import { validateSchedule } from '../../src/backend/domain/scheduling/validate.js'
import { at, busy, demand, direct, electric, fixture, staff } from './scheduling-fixture.js'

it('tries an equally early assignment that leaves the sole eligible operator for the next visit', () => {
  const s = fixture([demand('P1', [electric], at(-6)), demand('P2')])
  s.beds = [...s.beds, { ...s.beds[0]!, id: 'G0' }]
  s.employees = [staff('a'), staff('b', ['electric'])]
  s.policy.candidates = 8
  const result = solve(s)
  expect(result.schedule.map((p) => [p.visit, p.start, p.parts[0]!.employee])).toEqual([
    ['P1', at(0), 'b'],
    ['P2', at(0), 'a']
  ])
  expect(validateSchedule(s, result.schedule, s.shiftEnd)).toBeNull()
  expect(solve({ ...s, employees: [...s.employees].reverse() })).toEqual(result)
  s.holds = [busy('b', 0, 2)]
  const blocked = solve(s)
  expect(blocked.schedule[0]?.start).toBe(at(0))
  expect(blocked.schedule[0]?.parts[0]?.employee).toBe('a')
  expect(validateSchedule(s, blocked.schedule, s.shiftEnd)).toBeNull()
  s.policy.candidates = 10000
  const fifo = solve(s)
  expect(fifo.schedule.map((p) => p.start)).toEqual([at(0), at(6)])
  expect(validateSchedule(s, fifo.schedule, s.shiftEnd)).toBeNull()
  // Reversing priority would improve the sum at the expense of P1. It must never be accepted.
  const other = solve({ ...s, queue: [s.queue[0]!, { ...s.queue[1]!, queued: at(-7) }] })
  expect(other.schedule.map((p) => [p.visit, p.start])).toEqual([
    ['P2', at(0)],
    ['P1', at(2)]
  ])
  expect(validateSchedule(s, other.schedule, s.shiftEnd)).toBe('QUEUE_PRIORITY')
})

function shift(size: number, count: number, minutes = 60) {
  const s = fixture(
    Array.from({ length: count }, (_, i) =>
      demand('P' + i, [{ ...direct('heat', 20), id: 'item-' + i }], at(i - count))
    ),
    minutes
  )
  s.beds = Array.from({ length: size }, (_, i) => ({ ...s.beds[0]!, id: 'G' + (size - i) }))
  s.employees = Array.from({ length: size }, (_, i) => staff('T' + (size - i)))
  return s
}

function checkReference(s: Snapshot, programs = [s.queue[0]!]) {
  const gaps = gapFinder(s, programs)
  // The unmarked callback forces all parallel alternatives to compete.
  const full = solve(s, s.shiftEnd, undefined, false, (plan) => gaps.score(plan))
  const fast = solve(s, s.shiftEnd, undefined, false, gaps.score)
  expect(full.termination).toBe('BEST_FOUND')
  expect(fast).toEqual({ ...full, exploredCount: fast.exploredCount })
  expect(validateSchedule(s, fast.schedule, s.shiftEnd)).toBeNull()
  return { fast, full }
}

it.each([5, 7, 9])('POS-29 finds the idle beds before enumerating future handoffs with %i staff', (size) => {
  const s = shift(9, 6, 120)
  s.machines = s.beds.map((bed) => ({ ...s.machines[0]!, id: 'M' + bed.id, location: bed.id }))
  s.employees = s.employees.slice(0, size)
  s.holds = [busy('G1', -10, 9, 'BED')]
  s.queue = s.queue.map((v) => ({ ...v, items: [electric, direct('heat', 15)] }))
  const r = solve(s)
  expect(r.schedule.filter((p) => p.start === s.asOf).map((p) => p.visit)).toEqual(
    s.queue.slice(0, Math.min(6, size)).map((v) => v.id)
  )
  expect(r.schedule[0]?.bed).not.toBe('G1')
  expect(r.exploredCount).toBeLessThanOrEqual(s.policy.candidates)
  expect(validateSchedule(s, r.schedule, s.shiftEnd)).toBeNull()
  expect(solve({ ...s, employees: [...s.employees].reverse(), beds: [...s.beds].reverse() })).toEqual(r)
})

it('keeps an unresolved earlier review ahead of multi-step work even on a tight budget', () => {
  const s = shift(3, 2)
  s.machines = [{ ...s.machines[0]!, location: 'G1' }]
  s.queue = [{ ...s.queue[0]!, items: [electric], waitUntil: at(2) }, s.queue[1]!]
  s.policy.candidates = 2
  const r = solve(s)
  expect(r.schedule).toEqual([])
  expect(r.skipped).toEqual([{ visit: s.queue[0]!.id, reason: 'WAIT_REVIEW' }])
  s.holds = [busy('G1', 0, 5, 'BED')]
  expect(solve(s).termination).toBe('NO_FEASIBLE_PLAN_WITHIN_BUDGET')
})

it.each([30, 36, 40, 50])('POS-29 proves two full waves in a queue of %i without increasing the cap', (count) => {
  const s = shift(9, count)
  const gaps = gapFinder(s, [s.queue[0]!])
  const r = solve(s, s.shiftEnd, undefined, false, gaps.score)
  expect(r.termination).toBe('BEST_FOUND')
  expect(r.exploredCount).toBeLessThan(s.policy.candidates / 4)
  expect(r.schedule.map((p) => p.visit)).toEqual(
    cohort(s)
      .slice(0, 18)
      .map((v) => v.id)
  )
  for (const start of [at(0), at(22)]) {
    const group = r.schedule.filter((p) => p.start === start)
    expect(new Set(group.map((p) => p.bed)).size).toBe(9)
    expect(new Set(group.map((p) => p.parts[0]!.employee)).size).toBe(9)
  }
  expect(r.skipped).toEqual(
    cohort(s)
      .slice(18)
      .map((v) => ({ visit: v.id, reason: 'NO_SLOT' }))
  )
  expect(validateSchedule(s, r.schedule, s.shiftEnd)).toBeNull()
  expect(gaps.find(r.schedule).slot).toBeNull()
})

it('uses interchangeable beds without hiding the only free fixed machine or a later reservation', () => {
  const s = shift(4, 2, 45)
  s.employees = [staff('T1'), staff('T2'), staff('T3', ['electric'])]
  s.machines = [s.machines[0]!, { ...s.machines[0]!, id: 'M2', location: 'G2' }]
  s.holds = [busy('M2', 0, 60, 'MACHINE'), busy('G3', 21, 60, 'BED')]
  const { fast } = checkReference(s, [demand('device', [electric])])
  expect(fast.schedule.map((p) => p.bed)).toEqual(['G2', 'G4'])
  expect(fast.schedule.map((p) => p.start)).toEqual([at(0), at(0)])
})

it('matches exhaustive search with excess beds, mixed durations, partial occupancy and missing orders', () => {
  for (const duration of [5, 10, 20]) {
    const s = shift(4, 3)
    s.employees = [staff('T1'), staff('T2')]
    s.holds = [busy('G1', 0, 8, 'BED'), busy('T2', 0, 2)]
    s.queue = [
      { ...demand('missing', [], at(-4)), guard: 'MISSING' },
      ...s.queue,
      demand('late', [direct('heat', duration)], at(0))
    ]
    const { fast, full } = checkReference(s)
    expect(fast.skipped).toEqual([{ visit: 'missing', reason: 'MISSING' }])
    expect(fast.exploredCount).toBeLessThan(full.exploredCount)
  }
})

it('matches exhaustive scoring for different capacities, release times, tie breaks and partial waves', () => {
  for (const [n, total] of [
    [2, 5],
    [3, 4],
    [3, 3]
  ] as const) {
    for (const tieBreakMode of ['CONTINUITY', 'BALANCE_LOAD'] as const) {
      const s = shift(n, total)
      s.policy = { ...s.policy, tieBreakMode, transition: 3 }
      s.holds = [busy('T1', -2, 2), busy('G1', -3, 2, 'BED')]
      const { fast, full } = checkReference({ ...s, holds: [] })
      expect(fast.exploredCount).toBeLessThan(full.exploredCount)
      const staggered = checkReference(s)
      // With just one pair free at each start there is no permutation to drop.
      if (n === 2) expect(staggered.fast.exploredCount).toBe(staggered.full.exploredCount)
      else expect(staggered.fast.exploredCount).toBeLessThan(staggered.full.exploredCount)
    }
  }
})

it('preserves patient preferences, explicit choices, review, screening, doctors and device constraints', () => {
  const s = shift(2, 2)
  const first = s.queue[0]!,
    second = s.queue[1]!
  s.employees = [staff('T1'), { ...staff('T2'), canExamine: false }]
  s.machines = [{ ...s.machines[0]!, location: 'G1' }]
  const restricted = { ...direct('heat', 20), steps: [{ ...direct('heat', 20).steps[0]!, requiresDoctor: true }] }
  for (const change of [
    { prior: ['T1'] },
    { previousPrimary: 'T1' },
    { waitUntil: at(3) },
    { guard: 'CLINICAL_HOLD' as const },
    { items: [electric] },
    { items: [restricted] },
    { items: [direct('heat', 10)] },
    { orderId: '' },
    { manual: { visit: second.id, bed: 'G1', employee: 'T1', machine: null, mover: null, closer: null, monitor: null } }
  ]) {
    const { fast, full } = checkReference({ ...s, queue: [first, { ...second, ...change }] })
    expect(fast.exploredCount).toBe(full.exploredCount)
  }
})

it('checks a shorter order after a series of complete misses and never skips a review or a capped enumeration', () => {
  const s = shift(2, 4, 15)
  s.queue = [...s.queue, demand('short', [direct('heat', 10)], at(0))]
  const r = solve(s)
  expect(r.schedule.map((p) => p.visit)).toEqual(['short'])
  expect(validateSchedule(s, r.schedule, s.shiftEnd)).toBeNull()
  const late = solve({ ...s, queue: [...s.queue.slice(0, 3), { ...s.queue[3]!, waitUntil: at(3) }, s.queue[4]!] })
  expect(late.skipped.at(-1)?.reason).toBe('WAIT_REVIEW')
  expect(solve({ ...s, policy: { ...s.policy, candidates: 1 } }).termination).toBe('NO_FEASIBLE_PLAN_WITHIN_BUDGET')
  const custom = shift(2, 2)
  expect(solve(custom, at(60), undefined, false, (plans) => Number(plans[0]?.bed === 'G2')).schedule[0]?.bed).toBe('G2')
})
