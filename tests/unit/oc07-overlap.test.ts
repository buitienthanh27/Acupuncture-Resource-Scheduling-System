import { expect, it } from 'vitest'
import { at, direct, electric, fixture, demand, staff, busy } from './scheduling-fixture.js'
import { solve } from '../../src/backend/domain/scheduling/solve.js'
import { invalidPlacement, validateSchedule } from '../../src/backend/domain/scheduling/validate.js'
import { claims } from '../../src/backend/domain/scheduling/availability.js'

import { phaseApproval } from '../../src/backend/domain/clinical/phase-approval.js'

it('POS-29-S8/S9 matches the signed primary group, active revision, package, policy and direction', () => {
  const pkg = { id: 'p', concurrentPairs: [['electric', 'heat'] as const] }
  const items = ['electric', 'heat'].map((procedureId) => ({ procedureId, procedureVersionId: procedureId + '@1' }))
  const rule = {
    id: 'r',
    groupId: 'neck',
    machineVersionId: 'electric@1',
    directVersionId: 'heat@1',
    allowSameEmployee: true
  }
  const dir = { packages: [pkg], primaryGroups: [{ id: 'neck' }, { id: 'back' }], phaseRules: [rule] }
  const proof = { primaryGroupId: 'neck', overlapRuleId: 'r' }
  const valid = (d = dir, p = proof) => phaseApproval(d, pkg.concurrentPairs, pkg, items, p)
  expect(valid()).toEqual(rule)
  expect(valid(dir, { ...proof, primaryGroupId: 'back' })).toBeUndefined()
  expect(valid(dir, { ...proof, overlapRuleId: 'old' })).toBeUndefined()
  for (const d of [
    { ...dir, primaryGroups: [] },
    { ...dir, phaseRules: [] },
    { ...dir, packages: [] },
    { ...dir, phaseRules: [{ ...rule, directVersionId: 'heat@2' }] }
  ])
    expect(valid(d)).toBeUndefined()
  expect(phaseApproval(dir, [['heat', 'electric']], pkg, items, proof)).toBeUndefined()
  expect(phaseApproval(dir, pkg.concurrentPairs, pkg, items, {})).toBeUndefined()
  expect(phaseApproval(dir, pkg.concurrentPairs, pkg, items.toReversed(), proof)).toBeUndefined()
})

it('POS-29-S11 keeps the monitor and all staff buffers on the same patient and bed', () => {
  const patient = demand('p', [electric, direct('heat')])
  patient.runWithDirect = ['electric', 'heat']
  patient.allowSameEmployee = true
  const s = fixture([patient], 50)
  s.employees = [staff('a'), staff('b')]
  const plan = solve(s).schedule[0]!
  expect(plan.release).toBe(at(29))
  expect(new Set(plan.parts.map((p) => p.employee)).size).toBe(1)
  expect(plan.parts[3]).toMatchObject({ start: at(6), end: at(21), busyUntil: at(22) })
  expect(claims(plan).filter((h) => h.kind === 'MONITOR')).toMatchObject([{ start: at(5), end: at(25) }])
  expect(validateSchedule(s, [plan], s.shiftEnd)).toBeNull()
  const tampered = structuredClone(plan)
  Object.assign(tampered.parts[3]!, { start: at(5), end: at(20), busyUntil: at(21) })
  expect(invalidPlacement(s, patient, tampered, [])).toBeTruthy()
  expect(invalidPlacement(s, patient, { ...plan, bed: 'G2' }, [])).toBeTruthy()
  expect(invalidPlacement(s, patient, { ...plan, visit: 'other' }, [])).toBeTruthy()
  s.shiftEnd = at(30)
  s.employees = [staff('a')]
  expect(solve(s).schedule[0]?.release).toBe(at(29))
  s.holds = [busy('a', 6, 9)]
  const later = solve(s).schedule[0]!
  expect(later.start).toBe(at(0))
  expect(later.parts[3]).toMatchObject({ start: at(9), busyUntil: at(25) })
  expect(validateSchedule(s, [later], s.shiftEnd)).toBeNull()
  s.holds = [busy('a', 8, 12)]
  expect(solve(s).schedule).toEqual([])
  s.holds = [busy('a', 5, 25, 'MONITOR')]
  s.employees[0]!.monitorLimit = 1
  expect(solve(s).schedule).toEqual([])
  s.holds = []
  patient.items = [electric, direct('heat', 18)]
  expect(solve(s).schedule[0]?.parts[3]?.busyUntil).toBe(at(25))
  patient.items = [electric, direct('heat', 19)]
  expect(solve(s).schedule).toEqual([])
})

it('POS-29-S12 seeks another employee when needed, then a serial plan', () => {
  const patient = demand('p', [electric, direct('heat')])
  patient.runWithDirect = ['electric', 'heat']
  const s = fixture([patient], 50)
  s.employees = [staff('a'), staff('b')]
  const plan = solve(s).schedule[0]!
  expect(plan.release).toBe(at(29))
  expect(plan.parts[1]?.employee).not.toBe(plan.parts[3]?.employee)
  // Closing the device happens *after* the direct interval, and only with the permitted closeout handoff.
  s.employees = [
    staff('a', ['electric'], ['SETUP_DIRECT', 'MACHINE_RUN']),
    staff('b', ['heat', 'electric'], ['DIRECT', 'CLOSEOUT'])
  ]
  const second = solve(s).schedule[0]!
  expect(second.parts.map((p) => p.employee)).toEqual(['a', 'a', 'b', 'b'])
  expect(validateSchedule(s, [second], s.shiftEnd)).toBeNull()
  s.employees = [staff('a')]
  expect(solve(s).schedule[0]?.parts[3]?.start).toBe(at(28))
  patient.allowSameEmployee = true
  s.employees = [staff('a', ['electric']), staff('b', ['heat'])]
  expect(solve(s).schedule[0]?.parts.map((p) => p.employee)).toEqual(['a', 'a', 'a', 'b'])
})

it('POS-29-S2 signed machine run and direct work share one bed but use two people without co-working permission', () => {
  const patient = demand('p', [electric, direct('heat')])
  const s = fixture([patient], 30)
  s.employees = [staff('device', ['electric']), staff('hands', ['heat'])]
  expect(solve(s).schedule).toEqual([])
  patient.runWithDirect = ['electric', 'heat']
  const plan = solve(s).schedule[0]!
  expect(plan).toMatchObject({ start: at(0), release: at(29), treatmentEnd: at(27) })
  expect(plan.parts.map((p) => [p.kind, p.employee, p.start, p.end])).toEqual([
    ['SETUP_DIRECT', 'device', at(0), at(5)],
    ['MACHINE_RUN', 'device', at(5), at(25)],
    ['CLOSEOUT', 'device', at(25), at(27)],
    ['DIRECT', 'hands', at(5), at(20)]
  ])
  expect(validateSchedule(s, [plan], s.shiftEnd)).toBeNull()
  expect(claims(plan).filter((h) => h.kind === 'BED')).toMatchObject([{ start: at(0), end: at(29) }])
  const bad = structuredClone(plan)
  bad.parts[3]!.employee = 'device'
  expect(invalidPlacement(s, patient, bad, [])).toBe('INVALID_OVERLAP')
  expect(invalidPlacement(s, patient, { ...plan, release: at(22) }, [])).toBe('INVALID_RELEASE')
  s.holds = [busy('hands', 6, 12)]
  expect(solve(s).schedule).toEqual([])
  s.holds = []
  s.employees = [staff('same')]
  expect(solve(s).schedule).toEqual([])
  delete patient.runWithDirect
  expect(invalidPlacement(s, patient, plan, [])).toBe('INVALID_OVERLAP')
})

it('POS-29-S2 missing the buffer or a dependency keeps procedures serial', () => {
  const patient = demand('p', [electric, direct('heat', 20)])
  patient.runWithDirect = ['electric', 'heat']
  const s = fixture([patient], 30)
  s.employees = [staff('a'), staff('b')]
  expect(solve(s).schedule).toEqual([])
  patient.items = [electric, { ...direct('heat'), dependsOn: ['electric'] }]
  expect(solve(s).schedule).toEqual([])
  s.shiftEnd = at(50)
  expect(solve(s).schedule[0]?.parts[3]?.start).toBe(at(28))
})
