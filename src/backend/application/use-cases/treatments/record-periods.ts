import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { addDays, clinicDate, dayNumber } from '../../../domain/shared/clinic-date.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import { openRecordPeriod, recordPeriodBounds } from '../../../domain/clinical/record-period.js'
import type { PeriodFacts, PeriodSource } from '../../ports/clinical/flow.js'
import type { PeriodPolicyReader } from '../../contracts/resources.js'
import type {
  PeriodContent,
  PeriodCourseKey,
  PeriodService,
  PeriodWindow,
  RecordPeriodReader
} from '../../contracts/reporting.js'

function orderedFacts(source: PeriodSource, asOf: number, through: string) {
  const startedOn = clinicDate(source.startedAt)
  const facts = new Map<string, PeriodService>()
  for (const row of source.services) {
    check(row.courseId === source.courseId && row.patientId === source.patientId, 'HISTORY_REVIEW')
    const day = clinicDate(row.completedAt)
    if (row.completedAt > asOf) continue
    check(
      day >= startedOn && day <= through && row.id.trim() && Number.isSafeInteger(row.version) && row.version > 0,
      'HISTORY_REVIEW'
    )
    const prior = facts.get(row.id)
    check(
      !prior || (prior.completedAt === row.completedAt && prior.kind === row.kind && prior.version === row.version),
      'HISTORY_REVIEW'
    )
    facts.set(row.id, {
      id: row.id,
      patientId: row.patientId,
      courseId: row.courseId,
      kind: row.kind,
      completedAt: row.completedAt,
      version: row.version
    })
  }
  return [...facts.values()].sort((a, b) => a.completedAt - b.completedAt || a.id.localeCompare(b.id))
}

// One pass over sorted facts, even after a long gap between checks. No synthetic attendance.
export class ClinicalRecordPeriods implements RecordPeriodReader<Tx> {
  constructor(
    private readonly facts: PeriodFacts,
    private readonly catalog: PeriodPolicyReader<Tx>
  ) {}
  async periods(tx: Tx, key: PeriodCourseKey, asOf: number, pinned: readonly PeriodWindow[]) {
    const source = await this.facts.course(tx, key, asOf)
    check(source && source.patientId === key.patientId && source.courseId === key.courseId, 'WORK_NOT_FOUND')
    const today = clinicDate(asOf),
      through = source.closedOn ?? today
    const startedOn = clinicDate(source.startedAt)
    dayNumber(through)
    check(source.startedAt <= asOf && startedOn <= through && through <= today, 'INVALID_PERIOD_RANGE')
    const policies = await this.catalog.periodPolicies(tx, source.startedAt, asOf)
    for (const [i, p] of policies.entries()) {
      const prior = policies[i - 1]
      check(
        Number.isSafeInteger(p.effectiveAt) &&
          (!prior || (p.effectiveAt >= prior.effectiveAt && p.version === prior.version + 1)),
        'INVALID_PERIOD_POLICY'
      )
    }
    const fixed = new Map(pinned.map((w) => [w.start, w]))
    check(fixed.size === pinned.length, 'STALE_REVISION')
    const services = orderedFacts(source, asOf, through)
    const days = services.map((row) => clinicDate(row.completedAt))
    const treatmentDays = [...new Set(days.filter((_, i) => services[i]!.kind === 'TREATMENT'))]
    const inSnapshot = (day: string) => {
      dayNumber(day)
      if (day > today) return false
      check(day >= startedOn && day <= through, 'HISTORY_REVIEW')
      return true
    }
    const present = [...new Set(source.presentDays.filter(inSnapshot))].sort()
    const missing = source.missing
      .filter((m) => inSnapshot(m.day))
      .map(({ day, code }) => ({ day, code }))
      .sort((a, b) => a.day.localeCompare(b.day) || a.code.localeCompare(b.code))
    const periods: PeriodContent[] = []
    let cursor = 0,
      attendance = 0,
      issue = 0,
      policyIndex = -1,
      treatment = 0
    for (let start = startedOn; start <= through;) {
      // First period opens with the course. Later periods start on the next clinic day,
      // even if reconciliation runs much later or the clinic was closed that day.
      const openedAt = start === startedOn ? source.startedAt : Date.parse(start + 'T00:00:00+07:00')
      while (policyIndex + 1 < policies.length && policies[policyIndex + 1]!.effectiveAt <= openedAt) policyIndex++
      const saved = fixed.get(start)
      const pin = saved?.policy ?? policies[policyIndex]
      check(pin, 'INVALID_PERIOD_POLICY')
      const { version, days: count, basis } = pin
      const window = openRecordPeriod(key, start, { version, days: count, basis })
      if (saved) {
        dayNumber(saved.end)
        check(saved.end >= start && saved.end <= through, 'STALE_REVISION')
        fixed.delete(start)
      }
      while (treatment < treatmentDays.length && treatmentDays[treatment]! < start) treatment++
      const result =
        saved ?? recordPeriodBounds(window, through, source.closedOn, treatmentDays[treatment + count - 1] ?? null)
      if (result.status === 'OPEN') break
      const { end, status } = result
      const a = attendance,
        m = issue,
        begin = cursor
      while (cursor < services.length && days[cursor]! <= end) cursor++
      while (attendance < present.length && present[attendance]! <= end) attendance++
      while (issue < missing.length && missing[issue]!.day <= end) issue++
      periods.push({
        ...window,
        end,
        status,
        presentDays: present.slice(a, attendance),
        services: services.slice(begin, cursor),
        missing: missing.slice(m, issue)
      })
      if (end === through) break
      start = addDays(end, 1)
    }
    check(!fixed.size, 'STALE_REVISION')
    return { periods, corrections: source.corrections }
  }
}
