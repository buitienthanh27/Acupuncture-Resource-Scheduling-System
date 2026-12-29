import { expect, it } from 'vitest'
import {
  approveLimit,
  available,
  canAssignBed,
  canReceive,
  changeBed,
  changeDuty,
  mount,
  qualified,
  validateQualification,
  type Qualification,
  type Skill,
  type Staff
} from '../../src/backend/domain/resources/resources.js'
import {
  accepting,
  openSnapshot,
  reviseCalendar,
  validateCalendar
} from '../../src/backend/domain/resources/calendar.js'
import {
  historical,
  publish,
  retire,
  validateContent,
  validateProcedure,
  type Revision,
  type Procedure
} from '../../src/backend/domain/resources/versions.js'

it('CAT-01 blocks new work while draining and preserves actual state', () => {
  for (const state of ['RESERVED', 'IN_TREATMENT', 'CLEANING'] as const) {
    expect(changeBed('ACTIVE', state, 'RETIRED')).toBe('DRAINING')
    expect(canAssignBed('ACTIVE', state)).toBe(false)
    expect(() => changeBed('ACTIVE', state, 'MAINTENANCE')).toThrow()
  }
  expect(changeBed('DRAINING', 'READY', 'RETIRED')).toBe('RETIRED')
  expect(canAssignBed('ACTIVE', 'READY')).toBe(true)
  expect(canAssignBed('DRAINING', 'READY')).toBe(false)
  expect(() => changeBed('RETIRED', 'READY', 'ACTIVE')).toThrow()
})

it('CAT-02 fixed assignments accept adjacent periods and reject portable or overlapping mounts', () => {
  const bed = { admin: 'ACTIVE', kind: 'TREATMENT_BED' } as const
  const machine = { admin: 'ACTIVE', mobility: 'FIXED_TO_STATION' } as const
  const range = { start: 50, end: null }
  mount(machine, bed, range, [{ start: 2, end: 50 }])
  expect(() => mount(machine, bed, range, [{ start: 5, end: 51 }])).toThrow('RESOURCE_CONFLICT')
  expect(() => mount({ ...machine, mobility: 'PORTABLE_POOL' }, bed, range, [])).toThrow()
  expect(() => mount(machine, bed, { start: 1, end: 1 }, [])).toThrow()
})

const employee: Staff = {
  employment: 'ACTIVE',
  duty: 'ON_DUTY',
  pending: null,
  monitorLimit: 2,
  canTreat: true,
  canExamine: false
}
const term: Qualification = { start: 1, end: 10, procedureId: 'P', skills: ['MACHINE_RUN'] }
const work = { start: 5, end: 12 }
const skills: Skill[] = ['DIRECT', 'SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT']

it('CAT-03 checks four skills independently throughout all contiguous terms', () => {
  for (const skill of skills) {
    const a = { ...term, skills: [skill] }
    const b = { ...a, start: 10, end: null }
    validateQualification(b, [a])
    expect(() => validateQualification({ ...b, start: 9 }, [a])).toThrow()
    for (const task of skills) expect(qualified([b, a], 'P', task, work)).toBe(task === skill)
    expect(qualified([a, { ...b, start: 11 }], 'P', skill, work)).toBe(false)
    expect(qualified([a, b], 'Q', skill, work)).toBe(false)
    expect(qualified([a], 'P', skill, work)).toBe(false)
  }
})

it('CAT-03/06 checks attendance, actual load, pending duty and buffered availability before continuity', () => {
  const ok = (patch: Partial<Staff>, free = true) =>
    canReceive({ ...employee, ...patch }, [{ ...term, end: null }], 'P', 'MACHINE_RUN', work, free, 1)
  expect(ok({})).toBe(true)
  for (const monitorLimit of [null, 0, 1]) expect(ok({ monitorLimit })).toBe(false)
  expect(ok({}, false)).toBe(false)
  expect(ok({ employment: 'INACTIVE' })).toBe(false)
  expect(ok({ duty: 'ON_BREAK' })).toBe(false)
  expect(approveLimit(1, 2)).toEqual({ limit: 1, overloaded: true, recheckPlanned: true })
  expect(() => approveLimit(-1, 0)).toThrow()
  const pending = changeDuty(employee, 'OFF_DUTY', 1)
  expect(pending).toEqual({ duty: 'ON_DUTY', pending: 'OFF_DUTY' })
  expect(ok(pending)).toBe(false)
  expect(available({ ...employee, ...changeDuty(employee, 'OFF_DUTY', 0) })).toBe(false)
  expect(changeDuty({ ...employee, ...pending }, 'ON_DUTY', 1).pending).toBeNull()
})

it('CAT-04/09 accepts a new device type and enforces machine phases and total duration', () => {
  const p: Procedure = {
    name: 'Test',
    requiredDeviceType: 'NEW_TYPE',
    totalMinutes: 9,
    steps: (['SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT'] as const).map((stepKind, i) => ({
      stepKind,
      stepOrder: i + 1,
      durationMinutes: 3,
      allowCloseoutHandoff: false
    }))
  }
  validateProcedure(p)
  for (const invalid of [
    { steps: p.steps.slice(0, 2) },
    { steps: [] },
    { totalMinutes: 10 },
    { requiredDeviceType: null },
    { steps: p.steps.map((s) => ({ ...s, durationMinutes: 0 })) }
  ]) {
    expect(() => validateProcedure({ ...p, ...invalid })).toThrow()
  }
})

const base = {
  id: 'v1',
  code: 'TEST',
  version: 1,
  procedureId: null,
  rowVersion: 1,
  status: 'DRAFT',
  approvedAt: null,
  endedAt: null
} as const
it('CAT-07 historical lookup keeps retired codes and never silently guesses a version', () => {
  const draft: Revision = { ...base, kind: 'diagnosis-codes', data: { name: 'DX test' } }
  const v1 = publish(draft, null, null, 5).current
  const v2 = { ...draft, id: 'v2', version: 2, data: { name: 'updated' } }
  expect(() => publish(v2, v1, null, 10)).toThrow()
  expect(() => publish(v1, v1, v1.id, 10)).toThrow()
  const { previous, current } = publish(v2, v1, v1.id, 10)
  const rows = [previous!, retire(current, 15)]
  expect(historical(rows, 9)?.data).toEqual(draft.data)
  expect(historical(rows, 10)?.code).toBe(draft.code)
  expect(historical(rows, 15)).toBeNull()
  expect(historical(rows, null)).toBeNull()
  expect(historical([...rows, v1], 11)).toBeNull()
})

it('CAT-04/05/09 versioned package and policy, no hardcoded clinical thresholds', () => {
  const pkg: Revision = {
    ...base,
    kind: 'packages',
    data: { name: 'T', procedureIds: ['P', 'P'], defaultSessions: 12, concurrentPairs: [] }
  }
  validateContent(pkg)
  expect(() => validateContent({ ...pkg, data: { ...pkg.data, defaultSessions: 0 } })).toThrow()
  const rule: Revision = {
    ...base,
    kind: 'policies',
    data: {
      uses: 25,
      returnDays: 5,
      reviewAfter: 50,
      cleanup: 2,
      between: 1,
      transition: 1,
      move: 1,
      candidates: 80,
      horizon: 60,
      budgetMs: 200,
      exam: 5,
      concurrentPairs: []
    }
  }
  const active = publish(rule, null, null, 1).current
  const next = publish(
    { ...rule, id: 'v2', version: 2, data: { ...rule.data, uses: 18, returnDays: 9, reviewAfter: 35 } },
    active,
    active.id,
    4
  )
  expect(next.previous?.status).toBe('SUPERSEDED')
  expect(next.current.status).toBe('ACTIVE')
  for (const invalid of [{ cleanup: 0 }, { between: 0 }, { uses: 0 }, { move: -1 }]) {
    expect(() => validateContent({ ...rule, data: { ...rule.data, ...invalid } })).toThrow()
  }
})

it('CAT-08 uses manual dated windows and never carries OPEN forward or changes a running snapshot', () => {
  const morning = { code: 'AM', start: '07:30', end: '11:30' }
  const afternoon = { code: 'PM', start: '13:30', end: '17:00' }
  const calendar = { timezone: 'Asia/Ho_Chi_Minh', cutoffBeforeEndMinutes: 20, windows: [morning, afternoon] }
  const at = (clock: string) => Date.parse('2026-12-17T' + clock + ':00+07:00')
  const am = openSnapshot(calendar, 1, at('08:00'), 'admin')
  expect(am.cutoff).toBe(at('11:10'))
  expect(openSnapshot(calendar, 1, at('14:00'), 'admin').cutoff).toBe(at('16:40'))
  expect(accepting(am, 'PAUSED', at('10:00'), false)).toBe(false)
  expect(accepting(am, 'OPEN', at('10:00'), true)).toBe(false)
  expect(accepting(am, 'OPEN', at('10:00') + 86400000, false)).toBe(false)
  expect(accepting(am, 'OPEN', am.cutoff, false)).toBe(false)
  expect(
    accepting(
      { ...am, extension: { approvedAt: at('11:09'), approvedBy: 'lead', reason: 'test', until: at('11:20') } },
      'OPEN',
      am.cutoff,
      false
    )
  ).toBe(true)
  expect(() => validateCalendar({ ...calendar, windows: [morning, { ...afternoon, start: '11:15' }] })).toThrow()
  expect(() => reviseCalendar(calendar, { ...calendar, windows: [afternoon] }, am, at('09:00'))).toThrow()
  reviseCalendar(calendar, { ...calendar, windows: [morning, { ...afternoon, end: '17:30' }] }, am, at('09:00'))
  expect(am.end).toBe(at('11:30'))
})
