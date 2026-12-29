import { expect, it } from 'vitest'
import { claims, monitorPeak } from '../../src/backend/domain/scheduling/availability.js'
import { onlineEnd, minute, type Snapshot } from '../../src/backend/domain/scheduling/model.js'
import { solve, warning } from '../../src/backend/domain/scheduling/solve.js'
import { validateSchedule } from '../../src/backend/domain/scheduling/validate.js'
import { at, busy, demand, direct, electric, fixture, now, staff } from './scheduling-fixture.js'

function checked(s: Snapshot) {
  const copy = structuredClone(s)
  const r = solve(s)
  expect(validateSchedule(s, r.schedule, r.horizon)).toBeNull()
  expect(s).toEqual(copy)
  return r
}

it('roundtrips the snapshot without rounding bigint revisions and clips online H only', () => {
  const s = fixture([], 210)
  s.holds = [busy('A', -10, null), busy('G1', 30, 60, 'BED')]
  expect(JSON.parse(JSON.stringify(s))).toEqual(s)
  expect(onlineEnd(s)).toBe(at(120))
  expect(onlineEnd(fixture())).toBe(at(60))
  expect(() => solve({ ...s, holds: [{ ...busy('A', 0, null), phase: 'PLANNED' }] })).toThrow('INVALID_SNAPSHOT')
})

it('protects the first 45-minute visit over two 22-minute visits and charges unserved waiting', () => {
  const s = fixture(
    [demand('C', [direct('heat', 20)]), demand('A', [electric, direct('heat')]), demand('B', [direct('heat', 20)])],
    45
  )
  const r = checked(s)
  expect(r.schedule.map((p) => p.visit)).toEqual(['A'])
  expect(r.schedule[0]).toMatchObject({ start: now, treatmentEnd: at(43), release: at(45) })
  expect(r.score.waitingCost).toBe((5 + 50 + 50) * minute)
  const shorter = checked({ ...s, queue: s.queue.filter((v) => v.id !== 'A') })
  expect(shorter.score.completedWithinH).toBe(2)
  expect(validateSchedule(s, shorter.schedule, r.horizon)).toBe('QUEUE_PRIORITY')
  expect(checked({ ...s, shiftEnd: at(44) }).schedule.map((p) => p.visit)).toEqual(['B', 'C'])
})

it('keeps the start of the earlier visitor while finding two parallel matching assignments', () => {
  const s = fixture([{ ...demand(), prior: ['A'], previousPrimary: 'A' }, demand('P2', [direct('rare')])], 17)
  s.beds = [...s.beds, { ...s.beds[0]!, id: 'G2' }]
  s.employees = [staff('A', ['heat', 'rare']), staff('B')]
  const r = checked(s)
  expect(r.schedule.map((p) => [p.visit, p.start, p.parts[0]?.employee])).toEqual([
    ['P1', now, 'B'],
    ['P2', now, 'A']
  ])
  expect(checked({ ...s, beds: [...s.beds].reverse(), employees: [...s.employees].reverse() })).toEqual(r)
})

it('considers all actual past staff only after availability, including pending leave and last primary', () => {
  const s = fixture([{ ...demand(), prior: ['B', 'C'], previousPrimary: 'C' }])
  s.employees = [staff('A'), staff('B'), staff('C')]
  const assigned = () => checked(s).schedule[0]?.parts[0]?.employee
  expect(assigned()).toBe('C')
  s.holds = [busy('C', 0, 20)]
  expect(assigned()).toBe('B')
  s.employees = [staff('A'), { ...staff('B'), pending: 'OFF_DUTY' }, staff('C')]
  expect(assigned()).toBe('A')
  s.employees = [
    { ...staff('A'), duty: 'ON_BREAK' },
    { ...staff('B'), duty: 'OFF_DUTY' }
  ]
  expect(assigned()).toBeUndefined()
})

it('balances 40 vs 10 busy minutes after eligibility and never treats monitoring as direct work', () => {
  const s = fixture([{ ...demand(), prior: ['A'] }], 90)
  s.employees = [staff('A'), staff('B')]
  s.holds = [busy('A', 30, 70), busy('A', 35, 50), busy('B', 30, 40), busy('B', 0, 80, 'MONITOR')]
  expect(checked(s).score.loadVector).toEqual([57, 10])
  s.policy.tieBreakMode = 'BALANCE_LOAD'
  expect(checked(s).score.loadVector).toEqual([40, 27])
  s.employees = [staff('A'), staff('B', ['different'])]
  expect(checked(s).schedule[0]?.parts[0]?.employee).toBe('A')
})

it('handles direct closeout substitution with one cleanup interval and no staff lock for the whole run', () => {
  const s = fixture([demand('X', [electric])], 29)
  s.holds = [busy('A', 15, 35)]
  s.employees = [staff('A'), staff('B', ['electric'], ['CLOSEOUT'])]
  const p = checked(s).schedule[0]!
  expect(p.parts.map((a) => [a.employee, a.start, a.busyUntil])).toEqual([
    ['A', now, at(6)],
    ['A', at(5), at(25)],
    ['B', at(25), at(29)]
  ])
  expect(validateSchedule(s, [{ ...p, parts: p.parts.slice(0, -1) }], s.shiftEnd)).toBe('INCOMPLETE_ORDER')
  const broken = structuredClone(p)
  broken.parts[2]!.busyUntil = at(28)
  expect(validateSchedule(s, [broken], s.shiftEnd)).toBe('MISSING_BUFFER')
  expect(checked({ ...s, employees: [staff('A')] }).schedule).toEqual([])
})

it('rejects even a tiny skill gap and permits back-to-back renewals', () => {
  const s = fixture([], 17)
  s.queue = [demand()]
  const q = staff('A').qualifications[0]!
  s.employees = [
    {
      ...staff('A'),
      qualifications: [
        { ...q, end: at(7) },
        { ...q, start: at(7) + 1 }
      ]
    }
  ]
  expect(checked(s).schedule).toEqual([])
  s.employees = [
    {
      ...staff('A'),
      qualifications: [
        { ...q, end: at(7) },
        { ...q, start: at(7) }
      ]
    }
  ]
  expect(checked(s).schedule).toHaveLength(1)
})

it('sweeps open monitors once per run, handles adjacent boundaries and an individual capacity reduction', () => {
  const s = fixture([demand('X', [electric])], 29)
  const actual = busy('A', -5, null, 'MONITOR')
  s.holds = [
    actual,
    { ...actual, end: at(25), phase: 'PLANNED' },
    busy('A', 5, 10, 'MONITOR'),
    busy('A', 10, 18, 'MONITOR')
  ]
  expect(monitorPeak(s.holds, 'A', { start: now, end: at(29) })).toBe(2)
  const plan = checked(s).schedule
  expect(plan).toHaveLength(1)
  for (const monitorLimit of [2, 1, 0, null]) {
    s.employees = [{ ...staff('A'), monitorLimit }]
    expect(validateSchedule(s, plan, s.shiftEnd)).toBe('EMPLOYEE_UNAVAILABLE')
    expect(checked(s).schedule).toEqual([])
  }
})

it('prefers a fitted machine and pairs one portable move with one free human and one minute', () => {
  const s = fixture([demand('X', [electric])], 30)
  const portable = { ...s.machines[0]!, id: 'portable', mobility: 'PORTABLE_POOL' as const, location: 'G2' }
  s.machines = [portable, ...s.machines]
  expect(checked(s).schedule[0]?.parts[0]?.equipment).toBe('M1')
  s.machines = [portable]
  s.holds = [busy('A', 0, 1)]
  expect(checked(s).schedule).toEqual([])
  s.employees = [staff('A'), staff('B', [])]
  const p = checked(s).schedule[0]!
  expect(p.release).toBe(at(30))
  expect(
    claims(p)
      .filter((h) => h.end === at(1))
      .map((h) => h.id)
  ).toEqual(['B', 'portable'])
  const bad = structuredClone(p)
  bad.parts[0]!.employee = 'A'
  expect(validateSchedule(s, [bad], s.shiftEnd)).toBe('RESOURCE_CONFLICT')
  expect(validateSchedule(s, [{ ...p, parts: p.parts.slice(1) }], s.shiftEnd)).toBe('INVALID_START')
  expect(validateSchedule(s, [{ ...p, start: at(1), parts: p.parts.slice(1) }], s.shiftEnd)).toBe('INVALID_MOVE')
})

it('does not free ACTUAL by clock or admit draining and non-ready beds', () => {
  const s = fixture()
  for (const bed of [
    { ...s.beds[0]!, admin: 'DRAINING' as const },
    { ...s.beds[0]!, state: 'CLEANING' as const }
  ]) {
    expect(checked({ ...s, beds: [bed] }).schedule).toEqual([])
  }
  expect(checked({ ...s, beds: [] }).schedule).toEqual([])
  expect(checked({ ...s, holds: [busy('G1', -120, null, 'BED')] }).schedule).toEqual([])
  expect(checked({ ...s, holds: [busy('A', -120, null)] }).schedule).toEqual([])
})

it('requires three FLEXIBLE approvals and sees new procedures beyond a three-item catalog', () => {
  const v = demand('P1', [electric, direct('heat'), direct('new', 2), direct('other', 3)])
  const s = fixture([v], 60)
  s.holds = [busy('M1', 0, 15, 'MACHINE')]
  s.employees = [staff('A', ['heat', 'electric', 'new', 'other'])]
  expect(checked(s).schedule).toEqual([])
  v.orderFlexible = true
  const r = checked(s)
  expect(r.schedule[0]?.start).toBe(now)
  expect(r.schedule[0]?.parts).toHaveLength(6)
  v.packageFlexible = false
  expect(checked(s).schedule).toEqual([])
  expect(validateSchedule(s, r.schedule, s.shiftEnd)).toBe('INVALID_ORDER')
  v.packageFlexible = true
  s.policy.sequence = 'FIXED'
  expect(checked(s).schedule).toEqual([])
})

it('preserves wait age, gates a leader hold and does not bypass clinical review or a different shift', () => {
  const v = { ...demand('A'), queued: at(-30), waitUntil: at(5) }
  const s = fixture([v, demand('B')])
  expect(checked(s).schedule).toEqual([])
  expect(warning(s, v).alert).toBe(true)
  expect(warning(s, { ...demand(), bypasses: 2 }).alert).toBe(true)
  expect(checked({ ...s, asOf: at(5) }).schedule[0]?.visit).toBe('A')
  for (const guard of ['CLINICAL_HOLD', 'OVER_LIMIT', 'MISSING'] as const)
    expect(checked({ ...s, queue: [{ ...v, guard }] }).schedule).toEqual([])
  expect(checked({ ...s, queue: [{ ...v, windowKey: 'yesterday' }] }).schedule).toEqual([])
})
