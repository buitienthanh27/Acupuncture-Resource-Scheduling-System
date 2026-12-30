import { activity, dayStart } from './activity.js'
import { DomainError } from '../shared/domain-error.js'

export interface DailyRow {
  staff: Participant[]
  courseId: string
  visitId: string
  reportDate: string
  patientCode: string
  patientName: string
  employeeCode: string
  employeeName: string
  methodCode: string
  methodName: string
  diagnosisCode: string
  diagnosisName: string
  actualStartedAt: number
  actualEndedAt: number
  rolesPerformed: string
  actualDirectMinutes: number | null
  sessionId: string
  procedureExecutionId: string
  executionStatus: 'INTERRUPTED' | 'COMPLETED'
  isBackfill: boolean
}

export interface Participant {
  employeeCode: string
  employeeName: string
  periods: { start: number; end: number; role: string; direct: boolean }[]
}

type Contribution = Pick<DailyRow, 'sessionId' | 'procedureExecutionId' | 'executionStatus' | 'isBackfill'> & {
  employeeId: string
}

function executionKey(row: Pick<DailyRow, 'sessionId' | 'procedureExecutionId'>) {
  return row.sessionId + '/' + row.procedureExecutionId
}

export function dailyActivity(
  date: string,
  people: readonly (Contribution & { procedureId: string; finishedAt: number })[]
) {
  const start = dayStart(date)
  const completed = activity(start, start + 86400000)
  const methods = new Map<string, number>()
  const seen = new Set<string>()
  let backfill = 0
  for (const p of people) {
    if (p.executionStatus !== 'COMPLETED') continue
    const key = executionKey(p)
    if (seen.has(key)) continue
    seen.add(key)
    if (p.isBackfill) backfill++
    else completed.add(p.finishedAt)
    methods.set(p.procedureId, (methods.get(p.procedureId) ?? 0) + 1)
  }
  return {
    completed: completed.series,
    backfill,
    methods: Array.from(methods, ([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count)
  }
}

// One contribution per person, even when a handoff returns to the first person.
// The daily total remains the number of executions, never the sum of contributions.
export function staffContributions(people: readonly Contribution[], employeeId?: string) {
  const counts = new Map<string, { seen: Set<string>; backfill: number }>()
  for (const p of people) {
    if (p.executionStatus !== 'COMPLETED' || (employeeId && p.employeeId !== employeeId)) continue
    const count = counts.get(p.employeeId) ?? { seen: new Set<string>(), backfill: 0 }
    const key = executionKey(p)
    if (count.seen.has(key)) continue
    count.seen.add(key)
    if (p.isBackfill) count.backfill++
    counts.set(p.employeeId, count)
  }
  return Array.from(counts, ([employeeId, { seen, backfill }]) => ({ employeeId, completed: seen.size, backfill }))
}

export function byExecution(rows: (Omit<DailyRow, 'staff'> & { periods: Participant['periods'] })[]): DailyRow[] {
  const groups = new Map<string, typeof rows>()
  for (const r of rows) {
    const key = executionKey(r)
    const group = groups.get(key) ?? []
    group.push(r)
    groups.set(key, group)
  }
  return [...groups.values()]
    .map((group) => {
      group.sort((a, b) => a.actualStartedAt - b.actualStartedAt || a.employeeCode.localeCompare(b.employeeCode))
      const { periods, ...base } = group[0]!
      const staff = group.map(({ employeeCode, employeeName, periods }) => ({
        employeeCode,
        employeeName,
        periods: periods.slice().sort((a, b) => a.start - b.start || a.end - b.end)
      }))
      return {
        ...base,
        staff,
        employeeCode: staff.map((s) => s.employeeCode).join(', '),
        employeeName: staff.map((s) => s.employeeName).join(', '),
        ...participation(staff.length === 1 ? periods : staff.flatMap((s) => s.periods), base.isBackfill)
      }
    })
    .sort(
      (a, b) => a.actualStartedAt - b.actualStartedAt || a.procedureExecutionId.localeCompare(b.procedureExecutionId)
    )
}

// Work may resume after a pause, a handoff, or a station transfer. The two
// timestamps bound participation. Only the union of hands-on intervals is labor.
export function participation(
  parts: readonly { start: number; end: number; role: string; direct: boolean }[],
  history: boolean
) {
  const sorted = parts.slice().sort((a, b) => a.start - b.start)
  const roles = new Set<string>()
  let actualEndedAt = 0,
    through = 0,
    direct = 0
  if (!sorted.length) throw new DomainError('INVALID_REPORT_SOURCE')
  for (const part of sorted) {
    if (!Number.isFinite(part.start) || !Number.isFinite(part.end) || part.start > part.end || !part.role)
      throw new DomainError('INVALID_REPORT_SOURCE')
    roles.add(part.role)
    actualEndedAt = Math.max(actualEndedAt, part.end)
    if (part.direct) {
      direct += Math.max(0, part.end - Math.max(through, part.start))
      through = Math.max(through, part.end)
    }
  }
  return {
    actualStartedAt: sorted[0]!.start,
    actualEndedAt,
    rolesPerformed: [...roles].join(', '),
    actualDirectMinutes: history ? null : direct / 60000
  }
}
