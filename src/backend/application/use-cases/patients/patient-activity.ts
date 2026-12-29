import type { CourseTrackingQuery, FlowActor, PatientActivityQuery } from '../../contracts/clinical-flow.js'
import type { PatientIdentities } from '../../ports/clinical/patient-identity.js'
import type { ResourceMetricsPort, TreatmentCatalogPort } from '../../contracts/resources.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { requireFact } from '../../../domain/clinical/intake.js'
import { clinicDate, dayNumber } from '../../../domain/shared/clinic-date.js'

export async function trackOpenCourses(
  tx: Tx,
  actor: FlowActor,
  q: CourseTrackingQuery,
  identities: Pick<PatientIdentities, 'trackCourses'>,
  now: number
) {
  requireFact(actor.position === 'RECEPTION' && actor.actions?.includes('TRACK_OPEN_COURSES'), 'FORBIDDEN')
  const asOf = clinicDate(now)
  requireFact(dayNumber(q.from) <= dayNumber(q.to), 'INVALID_DATA')
  const rows = await identities.trackCourses(tx, q, now)
  const items = rows.slice(0, q.limit).map((row) => ({ ...row, days: dayNumber(asOf) - dayNumber(row.day) }))
  const last = items.at(-1)
  return { asOf, items, next: rows.length > q.limit && last ? { day: last.day, courseId: last.courseId } : null }
}

export async function patientActivity(
  tx: Tx,
  actor: FlowActor,
  q: PatientActivityQuery,
  identities: PatientIdentities,
  resources: ResourceMetricsPort<Tx> & Pick<TreatmentCatalogPort<Tx>, 'historyOptions'>
) {
  requireFact(
    actor.position === 'RECEPTION' &&
      (!actor.actions || (actor.actions.includes('LOOKUP') && actor.actions.includes('READ_DETAIL'))),
    'FORBIDDEN'
  )
  requireFact(dayNumber(q.from) <= dayNumber(q.to), 'INVALID_DATA')
  const { visits, people } = await identities.activity(tx, q)
  if (!visits.length) return { items: [], hasMore: false, offset: q.offset }
  const names = new Map((await resources.roster(tx)).employees.map((e) => [e.id, e.name]))
  const methods = new Map((await resources.historyOptions(tx)).methods.map((m) => [m.id, m]))
  const items = visits.slice(0, q.limit).map((v) => {
    const work = new Map<
      string,
      {
        executionId: string
        name: string
        status: string
        participants: { name: string; role: string; start: number; end: number }[]
      }
    >()
    for (const p of people) {
      if (p.visitId !== v.visitId) continue
      const method = methods.get(p.versionId),
        name = names.get(p.employeeId)
      requireFact(method && method.procedureId === p.procedureId && name, 'INVALID_REPORT_SOURCE')
      const entry = work.get(p.procedureExecutionId) ?? {
        executionId: p.procedureExecutionId,
        name: method.name,
        status: p.executionStatus,
        participants: []
      }
      for (const part of p.parts) entry.participants.push({ name, role: part.role, start: part.start, end: part.end })
      work.set(p.procedureExecutionId, entry)
    }
    const procedures = [...work.values()]
    for (const p of procedures) p.participants.sort((a, b) => a.start - b.start)
    procedures.sort((a, b) => (a.participants[0]?.start ?? 0) - (b.participants[0]?.start ?? 0))
    return {
      visitId: v.visitId,
      day: v.day,
      status: v.status,
      arrivedAt: v.arrivedAt,
      discharge: v.dischargedAt === null ? null : { courseNo: v.courseNo, at: v.dischargedAt, by: v.dischargedBy },
      exam: v.examiner ? { name: names.get(v.examiner) ?? null, start: v.examStarted, end: v.examFinished } : null,
      procedures
    }
  })
  return { items, hasMore: visits.length > q.limit, offset: q.offset }
}
