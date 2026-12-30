import { clinicDate, dayNumber } from '../shared/clinic-date.js'
import { check } from './resources.js'

interface Shift {
  code: string
  start: string
  end: string
}
export interface Calendar {
  timezone: string
  transferHoldMinutes?: number | undefined
  cutoffBeforeEndMinutes: number
  windows: readonly Shift[]
  // ISO weekday (1 = Monday, 7 = Sunday). Empty windows explicitly close a day.
  weekly?: readonly { weekday: number; windows: readonly Shift[] }[]
  exceptions?: readonly { date: string; windows: readonly Shift[] }[]
}
export interface Snapshot {
  key: string
  start: number
  end: number
  originalEnd?: number
  cutoff: number
  calendarVersion: number
  openedAt: number
  openedBy: string
  extension?: { until: number; reason: string; approvedBy: string; approvedAt: number }
}

function minute(clock: string) {
  check(/^([01]\d|2[0-3]):[0-5]\d$/.test(clock), 'INVALID_CLOCK')
  return Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3))
}

export function validateCalendar(calendar: Calendar) {
  const { timezone, windows, cutoffBeforeEndMinutes: lead } = calendar
  check(timezone === 'Asia/Ho_Chi_Minh' && Number.isInteger(lead) && lead > 0 && windows.length, 'INVALID_CALENDAR')
  const hold = calendar.transferHoldMinutes
  check(hold === undefined || (Number.isSafeInteger(hold) && hold > 0), 'INVALID_CALENDAR')
  validateWindows(windows, lead)
  const weekdays = new Set<number>()
  for (const row of calendar.weekly ?? []) {
    check(
      Number.isInteger(row.weekday) && row.weekday >= 1 && row.weekday <= 7 && !weekdays.has(row.weekday),
      'INVALID_WEEKDAY'
    )
    weekdays.add(row.weekday)
    validateWindows(row.windows, lead)
  }
  const dates = new Set<string>()
  for (const row of calendar.exceptions ?? []) {
    dayNumber(row.date)
    check(!dates.has(row.date), 'DUPLICATE_CALENDAR_DATE')
    dates.add(row.date)
    validateWindows(row.windows, lead)
  }
}

function validateWindows(windows: readonly Shift[], lead: number) {
  check(new Set(windows.map((w) => w.code)).size === windows.length, 'INVALID_CALENDAR')
  let last = 0
  for (const w of windows.toSorted((a, b) => a.start.localeCompare(b.start))) {
    const start = minute(w.start)
    const end = minute(w.end)
    check(/^[A-Z0-9_-]{1,32}$/.test(w.code) && start >= last && end - start > lead, 'INVALID_WINDOW')
    last = end
  }
}

function windowsOn(calendar: Calendar, date: string) {
  const weekday = new Date(dayNumber(date) * 86_400_000).getUTCDay() || 7
  return (
    calendar.exceptions?.find((row) => row.date === date)?.windows ??
    calendar.weekly?.find((row) => row.weekday === weekday)?.windows ??
    calendar.windows
  )
}

// Preview only the supplied dates within the planning horizon. Do not rewrite open shifts.
export function previewCalendarChanges(current: Calendar, next: Calendar, dates: readonly string[]) {
  validateCalendar(current)
  validateCalendar(next)
  return [...new Set(dates)].sort().flatMap((date) => {
    const before = windowsOn(current, date)
    const after = windowsOn(next, date)
    const codes = new Set([...before, ...after].map((w) => w.code))
    return [...codes].flatMap((code) => {
      const old = before.find((w) => w.code === code) ?? null
      const updated = after.find((w) => w.code === code) ?? null
      if (
        old &&
        updated &&
        old.start === updated.start &&
        old.end === updated.end &&
        current.cutoffBeforeEndMinutes === next.cutoffBeforeEndMinutes
      )
        return []
      return [{ key: date + '/' + code, before: old, after: updated }]
    })
  })
}
export function currentShift(calendar: Calendar, version: number, now: number, actor: string): Snapshot | null {
  validateCalendar(calendar)
  const date = clinicDate(now)
  const midnight = Date.parse(date + 'T00:00:00+07:00')
  const time = (value: string) => midnight + minute(value) * 60000
  const shift = windowsOn(calendar, date).find((w) => time(w.start) <= now && now < time(w.end))
  if (!shift || !actor.trim()) return null
  return {
    key: date + '/' + shift.code,
    start: time(shift.start),
    end: time(shift.end),
    cutoff: time(shift.end) - calendar.cutoffBeforeEndMinutes * 60000,
    calendarVersion: version,
    openedAt: now,
    openedBy: actor
  }
}

export function openSnapshot(calendar: Calendar, version: number, now: number, actor: string): Snapshot {
  const snapshot = currentShift(calendar, version, now, actor)
  check(snapshot, 'OUTSIDE_WINDOW')
  return snapshot
}

// A dated overtime adjustment never edits the recurring calendar, the intake gate,
// a person's duty or confirmed execution times. Keep the same cutoff lead.
export function extendShift(calendar: Calendar, shift: Snapshot, now: number, end: number) {
  validateCalendar(calendar)
  check(shift.openedAt <= now && shift.start <= now && now < shift.end, 'OUTSIDE_WINDOW')
  const date = clinicDate(shift.start)
  const midnight = Date.parse(date + 'T00:00:00+07:00')
  const next = windowsOn(calendar, date)
    .map((w) => midnight + minute(w.start) * 60000)
    .find((start) => start >= shift.end)
  const lead = shift.end - shift.cutoff
  check(
    Number.isSafeInteger(end) &&
      end % 60000 === 0 &&
      end > shift.end &&
      lead > 0 &&
      end <= Math.min(next ?? Infinity, midnight + 86400000),
    'INVALID_WINDOW'
  )
  return { ...shift, originalEnd: shift.originalEnd ?? shift.end, end, cutoff: end - lead }
}

export function accepting(snapshot: Snapshot | null, gate: 'OPEN' | 'PAUSED', now: number, recovery: boolean) {
  if (
    !snapshot ||
    recovery ||
    gate !== 'OPEN' ||
    now < snapshot.openedAt ||
    now < snapshot.start ||
    now >= snapshot.end
  )
    return false
  const ex = snapshot.extension
  return (
    now < snapshot.cutoff ||
    !!(ex && ex.reason.trim() && ex.approvedBy && ex.approvedAt <= now && now < ex.until && ex.until <= snapshot.end)
  )
}

export function reviseCalendar(current: Calendar, next: Calendar, snapshot: Snapshot | null, now: number) {
  validateCalendar(next)
  const date = clinicDate(now)
  const minuteNow = Math.floor((now - Date.parse(date + 'T00:00:00+07:00')) / 60000)
  const before = windowsOn(current, date)
  const after = windowsOn(next, date)
  // An edit must not create a new, already-started shift on the current date.
  for (const w of after) {
    const old = before.find((prior) => prior.code === w.code)
    if (!old || w.start !== old.start || w.end !== old.end) {
      check(minute(w.end) <= minuteNow || minute(w.start) > minuteNow, 'WINDOW_ALREADY_STARTED')
    }
  }
  if (
    snapshot &&
    snapshot.start <= now &&
    now < snapshot.end &&
    (before.length !== after.length ||
      before.some((w) => !after.some((x) => x.code === w.code && x.start === w.start && x.end === w.end)))
  ) {
    const code = snapshot.key.split('/')[1]
    const old = before.find((w) => w.code === code)
    const updated = after.find((w) => w.code === code)
    check(old && updated && updated.start === old.start && updated.end === old.end, 'ACTIVE_WINDOW')
  }
  return next
}
