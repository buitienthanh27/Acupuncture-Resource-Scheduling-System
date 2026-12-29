import { expect, it } from 'vitest'
import { at, busy, demand, direct, electric, fixture, staff } from './scheduling-fixture.js'
import { available, claims } from '../../src/backend/domain/scheduling/availability.js'
import { webInputs } from '../../src/backend/application/use-cases/scheduling/web-plan.js'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import { gapFinder } from '../../src/backend/domain/scheduling/gaps.js'
import { solve } from '../../src/backend/domain/scheduling/solve.js'
import { previewManual } from '../../src/backend/domain/scheduling/manual.js'
import { invalidPlacement } from '../../src/backend/domain/scheduling/validate.js'
import { accepting, extendShift } from '../../src/backend/domain/resources/calendar.js'

it('POS-29-S6 keeps one continuous 22 minute gap for 17 incl. cleanup, never 24 or two fragments', () => {
  const s = fixture([], 40)
  s.employees = [staff('a')]
  s.holds = [busy('a', 22, 26)]
  const options = [15, 22].map((n) => ({ ...demand('p', [direct('heat', n)]), packageId: 'g' + n }))
  expect(gapFinder(s, options).find([], true)).toMatchObject({
    durationMinutes: 22,
    targetReached: false,
    slots: [{ employee: 'a', bed: 'G1', packageId: 'g15', requiredMinutes: 17, start: at(0), end: at(22) }]
  })
  s.holds = [...s.holds, busy('G1', 11, 12, 'BED')]
  expect(gapFinder(s, options).find([], true).slots).toEqual([])
})

it('POS-29-S7 keeps the initial end through a second extension and requires explicit hours through cleanup', () => {
  const calendar = {
    timezone: 'Asia/Ho_Chi_Minh' as const,
    cutoffBeforeEndMinutes: 20,
    windows: [{ code: 'AM', start: '07:30', end: '11:30' }]
  }
  const shift = {
    key: '2026-12-18/AM',
    start: at(-30),
    end: at(210),
    cutoff: at(190),
    openedAt: at(-30),
    openedBy: 'staff',
    calendarVersion: 1
  }
  const first = extendShift(calendar, shift, at(195), at(215))
  const extended = extendShift(calendar, first, at(196), at(220))
  expect(extended).toMatchObject({ originalEnd: at(210), cutoff: at(200), end: at(220) })
  expect(accepting(extended, 'PAUSED', at(197), false)).toBe(false)
  for (const duration of [18, 14]) {
    const s = fixture([demand('p', [direct('heat', duration)])], 220)
    s.asOf = at(195)
    s.originalEnd = extended.originalEnd
    s.employees = [
      staff('a'),
      { ...staff('b'), hours: { start: at(0), end: shift.end } },
      { ...staff('c'), hours: { start: at(0), end: extended.end } }
    ]
    const plan = solve(s).schedule[0]!
    expect(plan.parts[0]?.employee).toBe('c')
    expect(plan.release).toBe(at(195 + duration + 2))
    expect(
      gapFinder(s, s.queue)
        .find([], true)
        .slots?.map((x) => x.employee)
    ).toEqual(['c'])
    s.employees = s.employees.slice(0, 2)
    expect(solve(s).schedule).toHaveLength(0)
  }
})

it('POS-19-S5 direct physician step excludes even qualified technicians in manual, suggested, auto, gaps and revalidation', () => {
  const method = direct('example')
  const p = demand('p', [{ ...method, steps: method.steps.map((step) => ({ ...step, requiresDoctor: true })) }])
  const s = fixture([p])
  s.employees = [{ ...staff('a', ['example']), canExamine: false }, staff('b', ['example'])]
  s.holds = [busy('b', -5, null)]
  for (const mode of ['RECOMMEND_ONLY', 'AUTO_ASSIGN'] as const) expect(solve({ ...s, mode }).schedule).toHaveLength(0)
  expect(gapFinder(s, [p]).find([], true).slots).toHaveLength(0)
  const manual = { visit: p.id, bed: 'G1', employee: 'a', monitor: null, closer: null, machine: null, mover: null }
  expect(() => previewManual(s, manual)).toThrow()
  s.holds = []
  const plan = solve(s).schedule[0]!
  expect(plan.parts.map((p) => p.employee)).toEqual(['b'])
  expect(() => previewManual(s, manual)).toThrow()
  plan.parts[0]!.employee = 'a'
  expect(invalidPlacement(s, p, plan, [])).toBe('EMPLOYEE_UNAVAILABLE')
})

it('POS-07-S2 POS-19-S2 blocks monitoring against planned and actual examinations, in either order', () => {
  const s = fixture([demand('P', [electric])])
  const plan = solve(s).schedule[0]!
  const run = plan.parts[1]!
  const worker = s.employees[0]!
  const exam = {
    ...run,
    kind: 'EXAM' as const,
    employee: worker.id,
    equipment: 'desk',
    start: at(7),
    end: at(17),
    busyUntil: at(18)
  }
  const booking = claims({ ...plan, bed: 'G2', visit: 'other', parts: [exam] })
  expect(available(worker, exam, '', claims(plan))).toBe(false)
  expect(available(worker, run, 'electric', booking)).toBe(false)
  expect(invalidPlacement(s, s.queue[0]!, plan, booking)).toBe('EMPLOYEE_UNAVAILABLE')
  expect(solve({ ...s, holds: booking }).schedule[0]?.start).toBe(at(18))
  const ongoing = booking.map((h) => ({ ...h, phase: 'ACTUAL' as const, end: null }))
  expect(solve({ ...s, holds: ongoing }).schedule).toHaveLength(0)
  expect(available(worker, run, 'electric', [busy(worker.id, 7, 18)])).toBe(true)
  expect(
    available(
      worker,
      run,
      'electric',
      booking.map((h) => ({ ...h, end: run.start }))
    )
  ).toBe(true)
})

it('POS-07 POS-19-S5 forecast respects separate exam and treatment switches without losing doctor-only staff', async () => {
  const patient = { ...demand(), needsExam: true }
  const web = {
    clinicians: async (_tx: TransactionContext, position: string) =>
      position === 'DOCTOR' ? ['doctor', 'both'] : ['both', 'tech'],
    availability: async () =>
      ['doctor', 'both', 'tech'].map((id) => ({
        id,
        exam: id === 'doctor',
        treat: id !== 'doctor',
        start: null,
        end: null
      })),
    store: { measured: async () => [patient.id], awaitingGuidance: async () => [], usedToday: async () => false }
  }
  const s = fixture([patient])
  s.beds = [...s.beds, { ...s.beds[0]!, kind: 'EXAM_DESK', id: 'desk' }]
  s.employees = ['doctor', 'both', 'tech', 'detached'].map((id) => staff(id))
  await webInputs(web, {} as TransactionContext, { snapshot: s, programs: [] })
  const plan = solve(s).schedule[0]!
  expect(plan.parts[0]?.employee).toBe('doctor')
  expect(plan.parts[1]?.employee).not.toBe('doctor')
  s.employees = s.employees.filter((e) => e.id !== 'doctor')
  expect(solve(s).schedule).toHaveLength(0)
  const method = direct('heat')
  const treatment = demand('T', [{ ...method, steps: method.steps.map((step) => ({ ...step, requiresDoctor: true })) }])
  expect(solve({ ...s, queue: [treatment] }).schedule[0]?.parts[0]?.employee).toBe('both')
})
