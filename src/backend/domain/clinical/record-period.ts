import { addDays, clinicDate, dayNumber } from '../shared/clinic-date.js'
import { requireFact } from './intake.js'

export interface PeriodPolicy {
  version: number
  basis: 'CALENDAR' | 'TREATMENT'
  days: number
}

interface CourseKey {
  patientId: string
  courseId: string
}

export interface ActualService extends CourseKey {
  id: string
  kind: 'EXAM' | 'TREATMENT'
  completedAt: number
}

export function openRecordPeriod(course: CourseKey, start: string, policy: PeriodPolicy) {
  dayNumber(start)
  requireFact(course.patientId.trim() && course.courseId.trim(), 'INVALID_COURSE')
  requireFact(
    Number.isSafeInteger(policy.version) &&
      policy.version > 0 &&
      Number.isSafeInteger(policy.days) &&
      policy.days > 0 &&
      (policy.basis === 'CALENDAR' || policy.basis === 'TREATMENT'),
    'INVALID_PERIOD_POLICY'
  )
  // Existing periods keep their policy even when a newer version is approved.
  return { patientId: course.patientId, courseId: course.courseId, start, policy: { ...policy } } as const
}

// Both single evaluations and catch-up supply the Nth distinct treatment day, if reached.
export function recordPeriodBounds(
  period: ReturnType<typeof openRecordPeriod>,
  through: string,
  closedOn: string | null,
  nthTreatmentDay: string | null
) {
  const { policy, start } = period
  const available = dayNumber(through) - dayNumber(start) + 1
  requireFact(available > 0, 'INVALID_PERIOD_RANGE')
  // An extremely long configured duration must not overflow the date range.
  const due =
    policy.basis === 'CALENDAR' ? (policy.days <= available ? addDays(start, policy.days - 1) : null) : nthTreatmentDay
  const full = due !== null && due <= through
  const end = full ? due : through
  return {
    end,
    status: full ? ('DUE' as const) : closedOn !== null ? ('FINAL' as const) : ('OPEN' as const),
    nextStart: full && closedOn !== end ? addDays(end, 1) : null
  }
}

// Evaluate one period at a time. When catching up, the caller advances by nextStart
// and supplies the policy in effect for that opening. This does not record an export.
export function evaluateRecordPeriod(
  period: ReturnType<typeof openRecordPeriod>,
  actual: readonly ActualService[],
  asOf: number,
  closedOn: string | null
) {
  const { policy, start, patientId, courseId } = period
  const today = clinicDate(asOf)
  const through = closedOn ?? today
  dayNumber(through)
  requireFact(start <= through && through <= today, 'INVALID_PERIOD_RANGE')

  const services = new Map<string, ActualService>()
  const treatmentDates = new Set<string>()
  for (const row of actual) {
    if (row.courseId !== courseId || row.patientId !== patientId || row.completedAt > asOf) continue
    const date = clinicDate(row.completedAt)
    if (date < start || date > through) continue
    const prior = services.get(row.id)
    requireFact(
      row.id.trim() && (!prior || (prior.completedAt === row.completedAt && prior.kind === row.kind)),
      'HISTORY_REVIEW'
    )
    services.set(row.id, row)
    if (row.kind === 'TREATMENT') treatmentDates.add(date)
  }

  const bounds = recordPeriodBounds(period, through, closedOn, [...treatmentDates].sort()[policy.days - 1] ?? null)
  const serviceIds = [...services.values()]
    .filter((row) => clinicDate(row.completedAt) <= bounds.end)
    .sort((a, b) => a.completedAt - b.completedAt || a.id.localeCompare(b.id))
    .map((row) => row.id)
  return { ...period, ...bounds, serviceIds }
}
