import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { RepositoryScope } from '../../../application/ports/repository-scope.js'
import type { VisitStore } from '../../../application/ports/clinical/intake.js'
import type { Course, Visit } from '../../../domain/clinical/intake.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

const visitFields = `SELECT id,patient_id AS "patientId",course_id AS "courseId",version,status AS state,
  intake_window_snapshot->>'windowKey' AS "windowKey", deferred_from_visit_id AS "deferredFrom",
  cancel_or_stop_reason AS "exitReason",bypass_count AS "bypassCount",
  floor(extract(epoch FROM arrived_at)*1000)::float8 AS "arrivedAt",
  floor(extract(epoch FROM queued_for_bed_at)*1000)::float8 AS "queuedAt" FROM visits`

export class PgVisitScope implements RepositoryScope<VisitStore> {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  forTransaction(tx: Tx): VisitStore {
    const db = () => this.resolve(tx)
    return {
      async openCourse(patientId, lock = true) {
        const result = await db().query<Course>(
          `SELECT id,patient_id AS "patientId",version,status,
          total_sessions AS total,completed_sessions AS completed,default_package_id AS "packageId"
          FROM treatment_courses WHERE patient_id=$1 AND status IN ('PENDING_INITIAL_EXAM','ACTIVE')` +
            (lock ? ' FOR UPDATE' : ''),
          [patientId]
        )
        return result.rows[0] ?? null
      },
      async addCourse(course) {
        await db().query(
          `INSERT INTO treatment_courses(id,patient_id,course_no)
          SELECT $1,$2,COALESCE(max(course_no),0)+1 FROM treatment_courses WHERE patient_id=$2`,
          [course.id, course.patientId]
        )
      },
      async active(patientId, lock = true) {
        const result = await db().query<Visit>(
          visitFields +
            ` WHERE patient_id=$1
          AND status NOT IN ('COMPLETED','LEFT_WAITING','INTERRUPTED')` +
            (lock ? ' FOR UPDATE' : ''),
          [patientId]
        )
        return result.rows[0] ?? null
      },
      async deferred(patientId, id) {
        const result = await db().query<Visit>(
          visitFields +
            ` WHERE patient_id=$1 AND id=$2 AND status='LEFT_WAITING'
          AND NOT EXISTS(SELECT FROM visits linked WHERE linked.deferred_from_visit_id=$2) FOR UPDATE`,
          [patientId, id]
        )
        return result.rows[0] ?? null
      },
      async needsExam(courseId) {
        const result = await db().query(
          `SELECT id FROM initial_examinations e WHERE course_id=$1 AND status='COMPLETED'
          AND COALESCE((to_jsonb(e)->>'is_initial')::boolean,true)`,
          [courseId]
        )
        return !result.rowCount
      },
      async addVisit(v, sessionNumber, operator, snapshot, examId) {
        await db().query(
          `INSERT INTO visits(id,patient_id,course_id,deferred_from_visit_id,
          session_number_target,requires_initial_exam,intake_window_snapshot,arrived_at,status,checked_in_by_user_id)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [
            v.id,
            v.patientId,
            v.courseId,
            v.deferredFrom,
            sessionNumber,
            !!examId,
            snapshot,
            new Date(v.arrivedAt),
            v.state,
            operator
          ]
        )
        if (examId)
          await db().query('INSERT INTO initial_examinations(id,visit_id,course_id) VALUES ($1,$2,$3)', [
            examId,
            v.id,
            v.courseId
          ])
      },
      async leave(v, cancelWaitingExam) {
        if (cancelWaitingExam) {
          const result = await db().query(
            `UPDATE initial_examinations SET status='CANCELLED',version=version+1
            WHERE visit_id=$1 AND status='WAITING' RETURNING id`,
            [v.id]
          )
          if (!result.rowCount) throw new DomainError('STALE_REVISION')
          const exam = result.rows[0].id
          const active = await db().query(
            `SELECT id FROM resource_reservations WHERE initial_exam_id=$1 AND status='ACTIVE'
            AND reservation_phase='ACTUAL' FOR UPDATE`,
            [exam]
          )
          if (active.rowCount) throw new DomainError('NOT_WAITING')
          await db().query(
            `UPDATE resource_reservations SET status='RELEASED'
            WHERE initial_exam_id=$1 AND status='ACTIVE' AND reservation_phase='PLANNED'`,
            [exam]
          )
        }
        const changed = await db().query(
          `UPDATE visits SET status='LEFT_WAITING',cancel_or_stop_reason=$1,version=version+1,
          updated_at=clock_timestamp() WHERE id=$2 AND version=$3`,
          [v.exitReason, v.id, v.version - 1]
        )
        if (changed.rowCount !== 1) throw new DomainError('STALE_REVISION')
      }
    }
  }
}
