import { expect, it } from 'vitest'
import {
  accepting,
  extendShift,
  currentShift,
  openSnapshot,
  previewCalendarChanges,
  reviseCalendar,
  validateCalendar,
  type Calendar
} from '../../src/backend/domain/resources/calendar.js'

const am = { code: 'AM', start: '07:30', end: '11:30' }
const pm = { code: 'PM', start: '13:00', end: '16:00' }
const normal: Calendar = {
  timezone: 'Asia/Ho_Chi_Minh',
  cutoffBeforeEndMinutes: 20,
  windows: [am, pm],
  weekly: [
    { weekday: 7, windows: [] },
    { weekday: 6, windows: [am] }
  ]
}
const holiday = { date: '2026-12-03', windows: [] }
const makeup = { date: '2026-12-06', windows: [pm] }
const next = { ...normal, exceptions: [holiday, makeup] }
const at = (day: string, time: string) => Date.parse(day + 'T' + time + ':00+07:00')

it('POS-29-S4 extends only this shift, moves cutoff and preserves pause, calendar and next shift', () => {
  const t = (time: string) => at('2026-12-02', time)
  const initial = openSnapshot(normal, 1, t('07:31'), 'operator')
  const extended = extendShift(normal, initial, t('11:00'), t('11:40'))
  expect(extended.cutoff).toBe(t('11:20'))
  expect(accepting(extended, 'OPEN', t('11:19'), false)).toBe(true)
  expect(accepting(extended, 'OPEN', t('11:20'), false)).toBe(false)
  expect(accepting(extended, 'PAUSED', t('11:15'), false)).toBe(false)
  expect(initial.end).toBe(t('11:30'))
  expect(normal.windows[0]?.end).toBe('11:30')
  expect(() => extendShift(normal, initial, t('11:00'), t('13:01'))).toThrow('INVALID_WINDOW')
  expect(() => extendShift(normal, initial, t('11:30'), t('12:00'))).toThrow('OUTSIDE_WINDOW')
})

it('POS-26-S5 dated overrides win over weekly hours, including closure and a partial makeup Sunday', () => {
  const shift = (day: string, time: string) => currentShift(next, 3, at(day, time), 'actor')
  expect(shift('2026-12-02', '08:00')?.key).toBe('2026-12-02/AM')
  expect(shift(holiday.date, '08:00')).toBeNull()
  expect(shift('2026-12-05', '14:00')).toBeNull()
  expect(shift('2026-12-13', '14:00')).toBeNull()
  expect(shift(makeup.date, '08:00')).toBeNull()
  expect(shift(makeup.date, '14:00')).toMatchObject({
    key: makeup.date + '/PM',
    cutoff: at(makeup.date, '15:40'),
    calendarVersion: 3
  })
  expect(() => openSnapshot(next, 3, at(holiday.date, '08:00'), 'actor')).toThrow('OUTSIDE_WINDOW')
})

it('POS-26-S5 previews affected shifts once and never closes or backdates an active one', () => {
  expect(previewCalendarChanges(normal, next, [makeup.date, holiday.date, '2026-12-04', holiday.date])).toEqual([
    { key: holiday.date + '/AM', before: am, after: null },
    { key: holiday.date + '/PM', before: pm, after: null },
    { key: makeup.date + '/PM', before: null, after: pm }
  ])
  const now = at(holiday.date, '08:00')
  const active = openSnapshot(normal, 2, now, 'actor')
  expect(() => reviseCalendar(normal, next, active, now)).toThrow('ACTIVE_WINDOW')
  expect(active.key).toBe(holiday.date + '/AM')
  expect(() => reviseCalendar(next, normal, null, now)).toThrow('WINDOW_ALREADY_STARTED')
  expect(reviseCalendar(normal, next, null, at('2026-12-02', '18:00'))).toEqual(next)
})

it('POS-26-S5 rejects duplicate overrides, invalid dates, overlapping hours and invalid weekdays', () => {
  expect(() => validateCalendar({ ...normal, exceptions: [holiday, holiday] })).toThrow('DUPLICATE_CALENDAR_DATE')
  expect(() => validateCalendar({ ...normal, exceptions: [{ ...holiday, date: '2026-02-30' }] })).toThrow(
    'INVALID_DATE'
  )
  expect(() =>
    validateCalendar({ ...normal, exceptions: [{ ...makeup, windows: [am, { ...pm, start: '11:00' }] }] })
  ).toThrow('INVALID_WINDOW')
  for (const days of [[0], [8], [1, 1]]) {
    expect(() => validateCalendar({ ...normal, weekly: days.map((weekday) => ({ weekday, windows: [] })) })).toThrow(
      'INVALID_WEEKDAY'
    )
  }
})
