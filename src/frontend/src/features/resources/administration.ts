import { read, readWorkspace, writeIntent, type Version } from './api'
import { canManage, type Session } from './resources'

export function access(user: Session) {
  const manage = canManage(user)
  const operate = manage || user.roles.includes('TEAM_LEAD')
  return { manage, clinical: manage, operate, draft: manage }
}

export type Duty = 'ON_DUTY' | 'OFF_DUTY' | 'ON_BREAK'
export type Skill = 'DIRECT' | 'SETUP_DIRECT' | 'MACHINE_RUN' | 'CLOSEOUT'
export interface Profile {
  name: string
  jobTitle: string
  canExamine: boolean
  canTreat: boolean
}
export interface Employee extends Profile {
  id: string
  code: string
  version: number
  employment: 'ACTIVE' | 'INACTIVE'
  duty: Duty
  pending: Exclude<Duty, 'ON_DUTY'> | null
  monitorLimit: number | null
  actual: number
  monitors: number
  planned: number
}
export interface Staffing extends Version {
  now: number
  employees: Employee[]
}
export interface Term {
  procedureId: string
  start: number
  end: number | null
  skills: Skill[]
  change?: 'revise' | 'withdraw'
}

export function staffing(user: Session, signal?: AbortSignal) {
  return readWorkspace<Staffing>('resources/staffing', user, signal)
}

export function qualificationHistory(employee: Employee, procedureId: string) {
  return read<Term[]>(
    'resources/employees/' + employee.id + '/qualifications?procedureId=' + encodeURIComponent(procedureId)
  )
}

export function newEmployee(source: Staffing, data: Profile & { code: string }, reason: string) {
  const { code, name, jobTitle, canExamine, canTreat } = data
  return writeIntent(source, 'POST', 'resources/employees', { code, name, jobTitle, canExamine, canTreat }, reason)
}

type Change =
  | { type: 'duty'; target: Duty }
  | { type: 'monitor-limit'; limit: number }
  | { type: 'qualifications'; term: Term }
  | { type: 'profile'; profile: Profile; employment: Employee['employment'] }

export function editEmployee(source: Staffing, employee: Employee, change: Change, reason: string) {
  const expectedVersion = employee.version
  const path = 'resources/employees/' + employee.id
  switch (change.type) {
    case 'profile': {
      const { name, jobTitle, canTreat, canExamine } = change.profile
      return writeIntent(
        source,
        'PATCH',
        path,
        { expectedVersion, employment: change.employment, patch: { name, jobTitle, canTreat, canExamine } },
        reason
      )
    }
    case 'duty':
      return writeIntent(source, 'PATCH', path + '/duty', { expectedVersion, targetStatus: change.target }, reason)
    case 'monitor-limit':
      return writeIntent(source, 'PATCH', path + '/monitor-limit', { expectedVersion, limit: change.limit }, reason)
    case 'qualifications': {
      const { procedureId, start, end, skills } = change.term
      if (change.term.change)
        return writeIntent(
          source,
          'PATCH',
          path + '/qualifications',
          {
            expectedVersion,
            procedureId,
            targetStart: start,
            replacement:
              change.term.change === 'withdraw'
                ? null
                : { skills, end: end === null ? null : new Date(end).toISOString() }
          },
          reason
        )
      return writeIntent(
        source,
        'POST',
        path + '/qualifications',
        {
          expectedVersion,
          procedureId,
          skills,
          start: new Date(start).toISOString(),
          end: end === null ? null : new Date(end).toISOString()
        },
        reason
      )
    }
  }
}

export interface Shift {
  code: string
  start: string
  end: string
}
export interface Calendar {
  weekly?: { weekday: number; windows: Shift[] }[]
  exceptions?: { date: string; windows: Shift[] }[]
  timezone: 'Asia/Ho_Chi_Minh'
  windows: Shift[]
  transferHoldMinutes?: number
  cutoffBeforeEndMinutes: number
}
export interface Preferences {
  tieBreakMode: 'CONTINUITY' | 'BALANCE_LOAD'
  waitAlertBypasses: number
  waitAlertMinutes: number
  overdueReminderMinutes: number
}
export interface Schedule extends Version {
  now: number
  calendar: Calendar
  version: number
  gate: 'PAUSED' | 'OPEN'
  accepting: boolean
  preferences: Preferences
  snapshot: {
    key: string
    start: number
    end: number
    cutoff: number
    calendarVersion: number
    extension?: { until: number; reason: string }
  } | null
}
export function schedule(user: Session) {
  return readWorkspace<Schedule>('resources/operating-calendar', user)
}

export function editCalendar(source: Schedule, calendar: Calendar, reason: string) {
  return writeIntent(
    source,
    'PATCH',
    'resources/operating-calendar',
    { calendar, expectedVersion: source.version },
    reason
  )
}

export function editPreferences(source: Schedule, preferences: Preferences, reason: string) {
  return writeIntent(source, 'PATCH', 'dispatch/preferences', preferences, reason)
}

// Preview only. The current shift is read from the server snapshot, never recomputed from this draft.
export function cutoffPreview(window: Shift, lead: number) {
  const minutes = (text: string) =>
    /^([01]\d|2[0-3]):[0-5]\d$/.test(text) ? Number(text.slice(0, 2)) * 60 + Number(text.slice(3)) : NaN
  const start = minutes(window.start)
  const end = minutes(window.end)
  if (!Number.isInteger(lead) || lead <= 0 || !(end - start > lead)) return null
  const cutoff = end - lead
  return String(Math.floor(cutoff / 60)).padStart(2, '0') + ':' + String(cutoff % 60).padStart(2, '0')
}
