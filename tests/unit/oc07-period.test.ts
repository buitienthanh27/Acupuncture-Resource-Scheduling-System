import { expect, it } from 'vitest'
import {
  evaluateRecordPeriod,
  openRecordPeriod,
  type ActualService,
  type PeriodPolicy
} from '../../src/backend/domain/clinical/record-period.js'

const course = { patientId: 'p1', courseId: 'c1' }
const policy: PeriodPolicy = { version: 1, basis: 'CALENDAR', days: 7 }
const date = (day: number) => '2026-12-' + String(day).padStart(2, '0')
const at = (day: number) => Date.parse(date(day) + 'T09:00:00+07:00')
const visits: ActualService[] = [1, 2, 2, 4, 5, 6, 7, 8].map((day, i) => ({
  ...course,
  id: 's' + i,
  kind: 'TREATMENT',
  completedAt: at(day) + i * 60000
}))

it('POS-26-S1/S4 counts distinct real days, not sessions, and preserves both sessions', () => {
  const calendar = openRecordPeriod(course, date(1), policy)
  const treatment = openRecordPeriod(course, date(1), { ...policy, basis: 'TREATMENT' })
  const seven = evaluateRecordPeriod(calendar, visits, at(8), null)
  expect(seven).toMatchObject({
    status: 'DUE',
    end: date(7),
    nextStart: date(8),
    serviceIds: ['s0', 's1', 's2', 's3', 's4', 's5', 's6']
  })
  expect(evaluateRecordPeriod(calendar, [...visits].reverse(), at(8), null)).toEqual(seven)
  expect(evaluateRecordPeriod(treatment, visits, at(8), null).status).toBe('OPEN')
  const rows = [...visits, visits[0]!, { ...visits[0]!, id: 'other', courseId: 'old', completedAt: at(3) }]
  expect(evaluateRecordPeriod(treatment, rows, at(9), null)).toMatchObject({
    status: 'DUE',
    end: date(8),
    nextStart: date(9),
    serviceIds: visits.map((v) => v.id)
  })
})

it('POS-26-S3 cuts the last short period at closure, even during catch-up, without padding', () => {
  const first = openRecordPeriod(course, date(1), { ...policy, days: 5 })
  const prior = evaluateRecordPeriod(first, visits, at(10), date(8))
  expect(prior).toMatchObject({ status: 'DUE', end: date(5), nextStart: date(6) })
  const last = openRecordPeriod(course, prior.nextStart!, policy)
  const tail = evaluateRecordPeriod(last, visits, at(10), date(8))
  expect(tail).toMatchObject({ status: 'FINAL', end: date(8), nextStart: null, serviceIds: ['s5', 's6', 's7'] })
  expect([...prior.serviceIds, ...tail.serviceIds]).toEqual(visits.map((v) => v.id))
  expect(evaluateRecordPeriod(first, visits, at(10), date(5)).nextStart).toBeNull()
})

it('POS-26-S4/S5 preserves the old policy, counts treatment on holidays and excludes exam-only days from the counter', () => {
  const config: PeriodPolicy = { version: 4, basis: 'TREATMENT', days: 2 }
  const period = openRecordPeriod(course, date(2), config)
  Object.assign(config, { version: 5, basis: 'CALENDAR', days: 1 })
  const exam: ActualService = { ...course, id: 'exam', kind: 'EXAM', completedAt: at(3) }
  const holiday = { ...exam, kind: 'TREATMENT' as const, id: 'holiday' }
  expect(evaluateRecordPeriod(period, [...visits, exam], at(5), null)).toMatchObject({
    status: 'DUE',
    end: date(4),
    policy: { version: 4 },
    serviceIds: ['s1', 's2', 'exam', 's3']
  })
  expect(evaluateRecordPeriod(period, [...visits, holiday], at(5), null).end).toBe(date(3))
  const next = openRecordPeriod(course, date(5), config)
  expect(evaluateRecordPeriod(next, [], at(5), null)).toMatchObject({ end: date(5), status: 'DUE', serviceIds: [] })
})

it('POS-26 handles leap days and Vietnam midnight without borrowing the server timezone', () => {
  const leap = openRecordPeriod(course, '2028-02-28', { ...policy, days: 2 })
  const midnight = Date.parse('2028-02-28T17:00:00Z')
  expect(evaluateRecordPeriod(leap, [], midnight - 1, null).status).toBe('OPEN')
  expect(evaluateRecordPeriod(leap, [], midnight, null)).toMatchObject({ status: 'DUE', nextStart: '2028-03-01' })
  expect(() => openRecordPeriod(course, '2026-02-29', policy)).toThrow('INVALID_DATE')
  expect(() => openRecordPeriod(course, date(1), { ...policy, days: 0 })).toThrow('INVALID_PERIOD_POLICY')
  expect(() => evaluateRecordPeriod(leap, [], midnight, '2028-03-01')).toThrow('INVALID_PERIOD_RANGE')
})
