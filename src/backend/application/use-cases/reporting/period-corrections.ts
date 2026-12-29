import type { RecordPeriodCorrection, RecordPeriodSnapshot } from '../../contracts/reporting.js'
import { dayNumber } from '../../../domain/shared/clinic-date.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

// Compare the saved period boundaries, never regenerate them with today's calendar.
// A repeat download has the same snapshot revision and cannot clear a reminder.
export function affectedPeriods(event: RecordPeriodCorrection, periods: readonly RecordPeriodSnapshot[]) {
  dayNumber(event.from)
  dayNumber(event.to)
  if (!/^\d+$/.test(event.revision)) throw new DomainError('STALE_REVISION')
  return periods.filter((p) => {
    if (p.epoch !== event.epoch || p.patientId !== event.patientId || p.courseId !== event.courseId) return false
    if (
      !/^\d+$/.test(p.revision) ||
      !Number.isSafeInteger(p.periodVersion) ||
      p.periodVersion < 1 ||
      dayNumber(p.start) > dayNumber(p.end)
    )
      throw new DomainError('STALE_REVISION')
    return (
      BigInt(p.revision) < BigInt(event.revision) &&
      [event.from, event.to].some((day) => p.start <= day && day <= p.end)
    )
  })
}
