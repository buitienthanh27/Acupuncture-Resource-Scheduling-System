import { it, expect } from 'vitest'
import { solve, staffingSummary } from '../../src/backend/domain/scheduling/solve.js'
import { at, busy, demand, direct, electric, fixture, staff } from './scheduling-fixture.js'

it('POS-19-S1/S2 chooses whole treatment over a past employee who can only join later or must leave early', () => {
  const s = fixture([{ ...demand('X', [direct('a'), direct('b')]), prior: ['A'], previousPrimary: 'A' }])
  s.employees = [staff('A', ['a', 'b']), staff('B', ['a', 'b'])]
  for (const held of [busy('A', 0, 16), busy('A', 16, 30)]) {
    s.holds = [held]
    const first = solve(s).schedule[0]!
    expect(first.start).toBe(at(0))
    expect(first.parts.map((p) => p.employee)).toEqual(['B', 'B'])
  }
})

it('POS-19-S2 keeps setup, monitoring and closeout together only within current capacity', () => {
  const s = fixture([{ ...demand('X', [electric]), prior: ['A'] }])
  const b = { ...staff('B'), monitorLimit: 1 }
  s.employees = [staff('A', ['electric'], ['SETUP_DIRECT', 'CLOSEOUT']), b, staff('C', ['electric'], ['MACHINE_RUN'])]
  expect(solve(s).schedule[0]!.parts.map((p) => p.employee)).toEqual(['B', 'B', 'B'])
  s.holds = [busy('B', 5, 25, 'MONITOR')]
  expect(solve(s).schedule[0]!.parts[1]?.employee).toBe('C')
})

it('POS-19-S3 prefers B–B–A to A–B–A before history in both policies', () => {
  const s = fixture([{ ...demand('X', [direct('a'), direct('b'), direct('c')]), prior: ['A'], previousPrimary: 'A' }])
  s.employees = [staff('A', ['a', 'c']), staff('B', ['a', 'b'])]
  for (const mode of ['CONTINUITY', 'BALANCE_LOAD'] as const) {
    s.policy.tieBreakMode = mode
    const { schedule } = solve(s)
    expect(schedule[0]!.parts.map((p) => p.employee)).toEqual(['B', 'B', 'A'])
    expect(staffingSummary(s, schedule)).toMatchObject({
      preference: mode,
      assignments: [{ visit: 'X', changes: 1, whole: false }]
    })
    const alternative = { ...schedule[0]!, parts: schedule[0]!.parts.map((p, i) => (i ? p : { ...p, employee: 'A' })) }
    expect(staffingSummary(s, [alternative]).assignments[0]?.changes).toBe(2)
  }
})

it('POS-19-S4 history and workload break ties between whole visits only after protecting the queue', () => {
  const s = fixture([{ ...demand(), prior: ['B'] }])
  s.employees = [staff('A'), staff('B')]
  s.holds = [busy('B', 20, 45)]
  expect(solve(s).schedule[0]?.parts[0]?.employee).toBe('B')
  s.policy.tieBreakMode = 'BALANCE_LOAD'
  expect(solve(s).schedule[0]?.parts[0]?.employee).toBe('A')
  s.holds = [busy('A', 0, 5)]
  expect(solve(s).schedule[0]?.parts[0]?.employee).toBe('B')
})
