import { check } from './resources.js'

interface Shift { code: string; start: string; end: string }
export interface Calendar { timezone: string; cutoffBeforeEndMinutes: number; windows: readonly Shift[] }
export interface Snapshot {
  key: string
  start: number
  end: number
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
  check(timezone === 'Asia/Ho_Chi_Minh' && Number.isInteger(lead) && lead > 0
    && windows.length && new Set(windows.map(w => w.code)).size === windows.length, 'INVALID_CALENDAR')
  let last = 0
  for (const w of windows.toSorted((a, b) => a.start.localeCompare(b.start))) {
    const start = minute(w.start)
    const end = minute(w.end)
    check(/^[A-Z0-9_-]{1,32}$/.test(w.code) && start >= last && end - start > lead, 'INVALID_WINDOW')
    last = end
  }
}

// Clinic local time is UTC+07:00. The validated timezone is independent of the Windows timezone.
export function currentShift(calendar: Calendar, version: number, now: number, actor: string): Snapshot | null {
  validateCalendar(calendar)
  const date = new Date(now + 7 * 3600000).toISOString().slice(0, 10)
  const midnight = Date.parse(date + 'T00:00:00+07:00')
  const time = (value: string) => midnight + minute(value) * 60000
  const shift = calendar.windows.find(w => time(w.start) <= now && now < time(w.end))
  if(!shift || !actor.trim()) return null
  return { key: date + '/' + shift.code, start: time(shift.start), end: time(shift.end),
    cutoff: time(shift.end) - calendar.cutoffBeforeEndMinutes * 60000,
    calendarVersion: version, openedAt: now, openedBy: actor }
}

export function openSnapshot(calendar: Calendar, version: number, now: number, actor: string): Snapshot {
  const snapshot=currentShift(calendar,version,now,actor)
  check(snapshot,'OUTSIDE_WINDOW')
  return snapshot
}

export function accepting(snapshot: Snapshot | null, gate: 'OPEN' | 'PAUSED', now: number, recovery: boolean) {
  if (!snapshot || recovery || gate !== 'OPEN' || now < snapshot.openedAt ||
    now < snapshot.start || now >= snapshot.end) return false
  const ex = snapshot.extension
  return now < snapshot.cutoff || !!(ex && ex.reason.trim() && ex.approvedBy && ex.approvedAt <= now
    && now < ex.until && ex.until <= snapshot.end)
}

export function reviseCalendar(current: Calendar, next: Calendar, snapshot: Snapshot | null, now: number) {
  validateCalendar(next)
  const local = new Date(now + 7 * 3600000)
  const minuteNow = local.getUTCHours() * 60 + local.getUTCMinutes()
  // An edit must not create a new, already-started shift on the current date.
  for (const w of next.windows) {
    const old = current.windows.find(prior => prior.code === w.code)
    if (!old || w.start !== old.start || w.end !== old.end) {
      check(minute(w.end) <= minuteNow || minute(w.start) > minuteNow, 'WINDOW_ALREADY_STARTED')
    }
  }
  if (snapshot && snapshot.start <= now && now < snapshot.end) {
    const code = snapshot.key.split('/')[1]
    const old = current.windows.find(w => w.code === code)
    const updated = next.windows.find(w => w.code === code)
    check(old && updated && updated.start === old.start && updated.end === old.end, 'ACTIVE_WINDOW')
  }
  return next
}
