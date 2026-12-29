import { requireFact as check } from '../../../domain/clinical/intake.js'
import { overlaps, monitorPeak, qualified } from '../../../domain/scheduling/availability.js'
import type { Context } from './execution.js'

import { clinicDate } from '../../../domain/shared/clinic-date.js'

export function affectedDays(...times: number[]) {
  return [...new Set(times.map(clinicDate))].sort()
}

// The effective overlay is read with the original step. Neither the segments nor
// the historical reservations are rewritten. Audit keeps every intermediate edit.
export class CorrectExecution {
  async execute(c: Context) {
    const { input: i, t, clock, holds } = c
    check(t.status === 'COMPLETED' || t.status === 'INTERRUPTED', 'INVALID_STEP')
    const step = t.steps.find((s) => s.id === i.stepId)
    check(step, 'INVALID_STEP')
    const original = step.segments.find((x) => x.id === i.segmentId)
    check(
      original?.end &&
        original.employeeId &&
        ['DIRECT', 'MONITOR'].includes(original.kind) &&
        i.start &&
        i.end &&
        i.employeeId &&
        i.evidence &&
        i.start < i.end &&
        i.end <= clock.now,
      'INVALID_ACTUAL_TIME'
    )
    const previous = t.notes.effective?.[original.id] ?? {
      segmentId: original.id,
      employeeId: original.employeeId,
      start: original.start,
      end: original.end
    }
    const corrected = { segmentId: original.id, employeeId: i.employeeId, start: i.start, end: i.end }
    check(previous.employeeId !== i.employeeId || previous.start !== i.start || previous.end !== i.end, 'INVALID_DATA')
    check(
      t.beds.some(
        (b) => b.contact !== null && b.vacated !== null && b.contact <= corrected.start && b.vacated >= corrected.end
      ),
      'INVALID_ACTUAL_TIME'
    )
    const e = c.roster.employees.find((x) => x.id === i.employeeId)
    check(e, 'EMPLOYEE_UNAVAILABLE')
    const catalog = await c.d.catalog.scheduling(c.tx)
    const qualifications = catalog.qualifications.filter((q) => q.employeeId === e.id)
    check(qualified({ ...e, qualifications }, step.procedure, step.kind, corrected), 'NOT_ELIGIBLE')
    const external = holds.filter((h) => !t.ranges.some((r) => r.id === h.stepId || r.step === h.stepId))
    if (original.kind === 'DIRECT')
      check(
        !external.some((h) => h.kind === 'STAFF_DIRECT' && h.id === e.id && overlaps(h, corrected)),
        'RESOURCE_CONFLICT'
      )
    else check(monitorPeak(external, e.id, corrected) < (e.monitorLimit ?? 0), 'RESOURCE_CONFLICT')
    const effective = (t.notes.effective ??= {})
    effective[original.id] = corrected
    const spans = t.steps.flatMap((s) =>
      s.segments.map((seg) => ({ s, kind: seg.kind, data: effective[seg.id] ?? seg }))
    )
    for (const x of spans) {
      if (x.data === corrected || x.kind === 'PAUSE' || x.kind === 'MACHINE_RUN') continue
      if (x.s === step || x.data.employeeId === e.id) check(!overlaps(corrected, x.data), 'INVALID_ACTUAL_TIME')
    }
    if (original.kind === 'MONITOR') {
      // A correction cannot fabricate supervised machine time across a pause or gap.
      check(i.start === original.start && i.end === original.end, 'INVALID_ACTUAL_TIME')
    }
    const final = Math.max(...spans.filter((x) => x.s === step).map((x) => x.data.end ?? 0))
    const methodEnd = () =>
      Math.max(
        ...t.steps.filter((s) => s.execution === step.execution).map((s) => t.notes.stepEnds?.[s.id] ?? s.end ?? 0)
      )
    const previousEnd = methodEnd()
    t.notes.stepEnds ??= {}
    t.notes.stepEnds[step.id] = final
    const effectiveEnd = Math.max(...t.steps.map((s) => t.notes.stepEnds?.[s.id] ?? s.end ?? 0))
    if (t.end === step.end || t.notes.correctedEnd) t.notes.correctedEnd = effectiveEnd
    if (original.employeeId === t.primary && spans.find((x) => x.kind === 'DIRECT')?.data === corrected)
      t.notes.correctedPrimary = e.id
    const newEnd = methodEnd()
    return {
      previous,
      corrected,
      evidence: i.evidence,
      dates: affectedDays(previousEnd, newEnd),
      period: { executionId: step.execution, from: clinicDate(previousEnd), to: clinicDate(newEnd) }
    }
  }
}
