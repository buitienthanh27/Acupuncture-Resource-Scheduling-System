import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { clinicDate } from '../../../domain/shared/clinic-date.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import type { ExecutionEdit, PeriodCourseKey, PeriodService } from '../../../application/contracts/reporting.js'
import type { PeriodFacts, PeriodSource } from '../../../application/ports/clinical/flow.js'
import type { LegacyTarget } from '../../../application/ports/clinical/legacy-entry.js'
import { PgTreatmentExecutionReader } from './reporting.js'

type Edits = (tx: Tx, sessions: string[]) => Promise<ExecutionEdit[]>

// Reuse the effective participant projection used by the daily report, including manual backfills.
export class PgRecordFacts implements PeriodFacts {
  constructor(
    private readonly resolve: (tx: Tx) => PoolClient,
    private readonly edits: Edits
  ) {}

  async treatments(tx: Tx, key: PeriodCourseKey, visits: string[]) {
    return this.executionFacts(tx, visits, () => key)
  }

  private async executionFacts(tx: Tx, visits: string[], scope: (visit: string) => PeriodCourseKey | undefined) {
    const rows = await new PgTreatmentExecutionReader(this.resolve).forVisits(tx, visits)
    const sessions = new Map(rows.map((row) => [row.sessionId, row.visitId]))
    const changes = await this.edits(tx, [...sessions.keys()])
    const byExecution = new Map<string, ExecutionEdit[]>()
    for (const event of changes) {
      const key = scope(event.visitId)
      check(
        key &&
          event.patientId === key.patientId &&
          event.courseId === key.courseId &&
          sessions.get(event.sessionId) === event.visitId,
        'HISTORY_REVIEW'
      )
      const history = byExecution.get(event.executionId) ?? []
      history.push(event)
      byExecution.set(event.executionId, history)
    }
    const methods = new Map<string, typeof rows>()
    for (const row of rows) {
      check(row.courseId === scope(row.visitId)?.courseId, 'HISTORY_REVIEW')
      const group = methods.get(row.procedureExecutionId) ?? []
      const first = group[0]
      check(
        !first ||
          (first.sessionId === row.sessionId &&
            first.finishedAt === row.finishedAt &&
            first.procedureId === row.procedureId &&
            first.versionId === row.versionId),
        'HISTORY_REVIEW'
      )
      group.push(row)
      methods.set(row.procedureExecutionId, group)
    }
    for (const edit of changes)
      check(methods.get(edit.executionId)?.[0]?.sessionId === edit.sessionId, 'HISTORY_REVIEW')
    return { methods, byExecution, changes }
  }

  private async courseWork(tx: Tx, key: PeriodCourseKey, asOf: number) {
    const client = this.resolve(tx)
    const {
      rows: [course]
    } = await client.query(
      `SELECT started_at,completed_at,status
      FROM treatment_courses WHERE patient_id=$1 AND id=$2 AND status<>'CANCELLED'`,
      [key.patientId, key.courseId]
    )
    if (!course) return null
    const { rows } = await client.query(
      `SELECT v.id,v.arrived_at,x.id AS exam,x.version,x.actual_completed_at,
        EXISTS(SELECT FROM treatment_sessions t JOIN treatment_session_steps s ON s.session_id=t.id
          WHERE t.visit_id=v.id AND t.status IN ('COMPLETED','INTERRUPTED') AND s.status='COMPLETED'
            AND s.actual_ended_at IS NULL) AS unchecked
      FROM visits v LEFT JOIN initial_examinations x ON x.visit_id=v.id AND x.course_id=v.course_id AND x.status='COMPLETED'
      WHERE v.course_id=$1 AND v.patient_id=$2 AND v.arrived_at<=$3
        AND v.cancel_or_stop_reason IS DISTINCT FROM 'WRONG_PATIENT_AT_RECEPTION'
      ORDER BY v.arrived_at,v.id`,
      [key.courseId, key.patientId, new Date(asOf)]
    )
    return {
      course,
      rows,
      ...(await this.treatments(
        tx,
        key,
        rows.map((v) => v.id)
      ))
    }
  }

  // An assignment on the last visit can include corrections to an earlier treatment.
  async entryTargets(tx: Tx, key: PeriodCourseKey, asOf: number): Promise<LegacyTarget[]> {
    const work = await this.courseWork(tx, key, asOf)
    if (!work) return []
    return this.days(work, () => key)
  }

  async entryDays(tx: Tx, visits: (PeriodCourseKey & { recordId: string; visitId: string })[]) {
    if (!visits.length) return []
    const scope = new Map(visits.map((v) => [v.visitId, v]))
    const work = await this.executionFacts(tx, [...scope.keys()], (id) => scope.get(id))
    return this.days(work, (id) => scope.get(id)!)
  }

  private days<T extends PeriodCourseKey>(
    work: Awaited<ReturnType<PgRecordFacts['treatments']>>,
    key: (id: string) => T
  ) {
    const days = new Map<string, T & LegacyTarget>()
    const add = (visitId: string, day: string) => days.set(visitId + day, { ...key(visitId), visitId, day })
    for (const [id, parts] of work.methods) {
      const first = parts[0]!
      if (first.executionStatus !== 'COMPLETED') continue
      add(first.visitId, clinicDate(first.finishedAt))
      for (const edit of work.byExecution.get(id) ?? []) if (edit.from !== edit.to) add(first.visitId, edit.from)
    }
    return [...days.values()].sort((a, b) => b.day.localeCompare(a.day))
  }

  async course(tx: Tx, key: PeriodCourseKey, asOf: number): Promise<PeriodSource | null> {
    const work = await this.courseWork(tx, key, asOf)
    if (!work) return null
    const { course, rows, methods, byExecution, changes } = work
    const services: PeriodService[] = []
    const missing: PeriodSource['missing'][number][] = []
    for (const visit of rows) {
      if (visit.unchecked) missing.push({ day: clinicDate(+visit.arrived_at), code: 'UNCHECKED_STEP' })
      if (visit.exam)
        services.push({
          ...key,
          id: visit.exam,
          kind: 'EXAM',
          completedAt: +visit.actual_completed_at,
          version: visit.version
        })
    }
    for (const [id, parts] of methods) {
      const first = parts[0]!
      if (first.executionStatus !== 'COMPLETED') continue
      services.push({
        ...key,
        id,
        kind: 'TREATMENT',
        completedAt: first.finishedAt,
        version: byExecution.get(id)?.at(-1)?.version ?? 1
      })
    }
    return {
      ...key,
      startedAt: +course.started_at,
      closedOn:
        course.status === 'COMPLETED' && course.completed_at && +course.completed_at <= asOf
          ? clinicDate(+course.completed_at)
          : null,
      presentDays: rows.map((v) => clinicDate(+v.arrived_at)),
      services,
      missing,
      corrections: changes
    }
  }
}
