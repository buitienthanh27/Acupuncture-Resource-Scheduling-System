import { describe, it, expect } from 'vitest'
import { gapFinder, requiredMinutes, shiftShortfall } from '../../src/backend/domain/scheduling/gaps.js'
import { solve } from '../../src/backend/domain/scheduling/solve.js'
import { at, fixture, demand, busy, direct, electric, staff } from './scheduling-fixture.js'

describe('POS-29 continuous opportunity', () => {
  it('POS-29-S1 explains the two-minute shortfall without extending the shift or creating a hold', () => {
    const visit = demand('P', [direct('heat', 45)]),
      s = fixture([visit], 45)
    const original = structuredClone(s)
    expect(shiftShortfall(s, visit)).toEqual({
      treatmentMinutes: 45,
      bufferMinutes: 2,
      requiredMinutes: 47,
      remainingMinutes: 45,
      minimumMissingMinutes: 2
    })
    expect(gapFinder(s, [visit]).find([]).slot).toBeNull()
    expect(solve(s, s.shiftEnd).schedule).toHaveLength(0)
    expect(s).toEqual(original)
    s.shiftEnd = at(47)
    expect(shiftShortfall(s, visit)).toBeNull()
    expect(gapFinder(s, [visit]).find([]).slot?.requiredMinutes).toBe(47)
    s.asOf += 1
    expect(shiftShortfall(s, visit)).toMatchObject({ remainingMinutes: 46, minimumMissingMinutes: 1 })
  })
  it('counts the between-item interval and only the longer of cleanup and transition', () => {
    const s = fixture([], 45),
      visit = demand('P', [electric, direct('heat', 15)])
    s.policy.transition = 4
    expect(shiftShortfall(s, visit)).toEqual({
      treatmentMinutes: 42,
      bufferMinutes: 5,
      requiredMinutes: 47,
      remainingMinutes: 45,
      minimumMissingMinutes: 2
    })
  })
  it('POS-29-S1 a soft gap cannot displace an earlier visit that fits with its buffer', () => {
    const first = demand('first', [direct('heat', 45)], at(-15))
    const short = demand('short', [direct('heat', 15)], at(-5))
    const s = fixture([short, first], 45)
    const fit = () => solve(s, s.shiftEnd, undefined, false, gapFinder(s, [short]).score)
    const limited = fit()
    expect(limited.skipped).toContainEqual({ visit: first.id, reason: 'NO_SLOT' })
    expect(limited.schedule.map((x) => x.visit)).toEqual([short.id])
    expect(limited.schedule[0]!.release).toBeLessThanOrEqual(s.shiftEnd)
    s.shiftEnd = at(47)
    const exact = fit()
    expect(exact.schedule.map((x) => x.visit)).toEqual([first.id])
    expect(exact.schedule[0]!.release).toBe(s.shiftEnd)
  })
  it('keeps the equipped bed for an uninterrupted opening without delaying the waiting patient', () => {
    const s = fixture([demand()], 40)
    s.employees = [staff('A', ['heat']), staff('B', ['electric'])]
    s.beds = [s.beds[0]!, { ...s.beds[0]!, id: 'G2' }]
    const g = gapFinder(s, [demand('E', [electric])])
    const original = solve(s)
    expect(original.schedule[0]?.bed).toBe('G1')
    expect(g.find(original.schedule).slot).toBeNull()
    const after = solve(s, s.shiftEnd, undefined, false, g.score)
    expect(after.schedule[0]).toMatchObject({ bed: 'G2', start: at(0) })
    expect(g.find(after.schedule)).toMatchObject({
      durationMinutes: 40,
      targetReached: true,
      slot: { bed: 'G1', employee: 'B', machine: 'M1', requiredMinutes: 29 }
    })
    expect(s.holds).toEqual([])
    expect(s.queue).toHaveLength(1)
  })
  it('does not join fragments or release open holds and respects the intake cutoff', () => {
    const s = fixture([], 32),
      program = demand('P', [direct('heat', 10)])
    s.holds = [busy('A', 15, 17)]
    s.effectiveCutoff = s.asOf
    expect(gapFinder(s, [program]).find([])).toMatchObject({
      durationMinutes: 15,
      targetReached: false,
      intakeOpen: false
    })
    for (const [id, kind] of [
      ['M1', 'MACHINE'],
      ['A', 'MONITOR'],
      ['G1', 'BED']
    ] as const) {
      s.holds = [busy(id, 0, null, kind)]
      expect(gapFinder(s, [demand('E', [electric])]).find([]).slot).toBeNull()
    }
  })
  it('uses personal windows, buffers and qualifications across phases', () => {
    const s = fixture([], 45),
      program = demand('E', [electric])
    const e = staff('A')
    e.qualifications = e.qualifications.map((q) => ({ ...q, start: at(16), end: at(45) }))
    s.employees = [e]
    expect(gapFinder(s, [program]).find([])).toMatchObject({ durationMinutes: 29, targetReached: false })
    e.monitorLimit = null
    expect(gapFinder(s, [program]).find([]).slot).toBeNull()
    s.queue = [demand('P', [direct('heat', 45)])]
    expect(requiredMinutes(s, s.queue[0]!)).toBe(47)
    expect(solve(s, s.shiftEnd).skipped[0]?.reason).toBe('NO_SLOT')
  })
})
