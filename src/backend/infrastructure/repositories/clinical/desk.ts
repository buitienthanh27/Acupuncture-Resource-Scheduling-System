import type { ServiceCapture } from '../../../application/contracts/reporting.js'
import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { DeskStore, Person, Waiting, Hold, Examination } from '../../../application/ports/clinical/desk.js'
import type { RepositoryScope } from '../../../application/ports/repository-scope.js'
import type { ClosureBlock } from '../../../domain/clinical/course-closure.js'
import type { Visit } from '../../../domain/clinical/intake.js'

const ms = (expr: string) => 'floor(extract(epoch FROM ' + expr + ')*1000)::float8'
const person = `p.display_name AS "displayName",p.internal_code AS "internalCode",p.birth_year AS "birthYear",
  right(p.phone_normalized,4) AS "phoneTail"`
function changed(count: number | null, expected = 1) {
  if (count !== expected) throw new DomainError('STALE_REVISION')
}
export class PgDeskScope implements RepositoryScope<DeskStore> {
  constructor(
    private readonly resolve: (tx: Tx) => PoolClient,
    private readonly capture?: ServiceCapture<Tx>
  ) {}
  forTransaction(tx: Tx): DeskStore {
    const capture = this.capture
    const db = () => this.resolve(tx)
    const move = async (v: Visit) => {
      const updated = await db().query(
        `UPDATE visits SET status=$1,version=version+1,updated_at=clock_timestamp()
        WHERE id=$2 AND course_id=$3 AND version=$4`,
        [v.state, v.id, v.courseId, v.version - 1]
      )
      changed(updated.rowCount)
    }
    return {
      async people(term) {
        const pattern = '%' + term.replaceAll('!', '!!').replaceAll('%', '!%').replaceAll('_', '!_') + '%'
        return (
          await db().query<Person>(
            `SELECT p.id,${person},p.version,p.status='ACTIVE' AS active,
          p.history_review_required AS "historyReviewRequired",
          CASE WHEN c.id IS NOT NULL THEN json_build_object('id',c.id,'number',c.course_no,'patientId',p.id,
            'total',c.total_sessions,'completed',c.completed_sessions,'status',c.status,'version',c.version,
            'packageId',c.default_package_id) END AS course,
          (SELECT ${ms('max(arrived_at)')} FROM visits h WHERE h.patient_id=p.id AND h.status='COMPLETED') AS "lastAt",
          (SELECT json_build_object('id',d.id,'key',d.intake_window_snapshot->>'windowKey') FROM visits d
           WHERE d.course_id=c.id AND d.status='LEFT_WAITING' AND d.cancel_or_stop_reason='SHIFT_CAPACITY_DEFERRED'
           AND NOT EXISTS(SELECT FROM visits n WHERE n.deferred_from_visit_id=d.id OR
             (n.patient_id=p.id AND n.arrived_at>d.arrived_at)) ORDER BY d.arrived_at DESC LIMIT 1) AS deferred
          FROM patients p LEFT JOIN treatment_courses c ON c.patient_id=p.id AND c.status IN ('PENDING_INITIAL_EXAM','ACTIVE')
          WHERE $2='' OR lower(p.internal_code) LIKE $1 ESCAPE '!' OR lower(p.external_ref_code) LIKE $1 ESCAPE '!'
            OR clinical_name_key(p.display_name) LIKE $1 ESCAPE '!' OR p.phone_normalized LIKE $1 ESCAPE '!'
          ORDER BY (lower(p.internal_code)=$2) DESC,p.updated_at DESC,p.internal_code LIMIT 50`,
            [pattern, term]
          )
        ).rows
      },
      async queue() {
        return (
          await db().query<Waiting>(`SELECT ${person},v.id,v.patient_id AS "patientId",v.course_id AS "courseId",
          s.id AS "reservedSessionId",s.bed_id AS "bedId",EXISTS(SELECT FROM resource_reservations r
            WHERE r.session_id=s.id AND r.resource_kind='BED' AND r.bed_contact_at IS NOT NULL) AS used,
          v.status AS state,v.version,v.intake_window_snapshot->>'windowKey' AS "windowKey",
          ${ms('v.arrived_at')} AS "arrivedAt",${ms('v.queued_for_bed_at')} AS "queuedAt",v.bypass_count AS "bypassCount",
          x.id AS "examId",x.examiner_employee_id AS "examinerId",x.exam_desk_id AS "examDeskId",${ms('x.actual_started_at')} AS started,
          ${ms('upper(x.planned_range)')} AS due,c.version AS "courseVersion",c.completed_sessions AS completed,
          c.total_sessions AS total,COALESCE(v.course_overrun_ack @> jsonb_build_object('courseVersion',c.version,
            'visitId',v.id,'total',c.total_sessions,'completed',c.completed_sessions),false) AS acknowledged
          FROM visits v JOIN patients p ON p.id=v.patient_id JOIN treatment_courses c ON c.id=v.course_id
          LEFT JOIN initial_examinations x ON x.visit_id=v.id
          LEFT JOIN treatment_sessions s ON s.visit_id=v.id AND s.status='RESERVED'
          WHERE v.status NOT IN ('COMPLETED','LEFT_WAITING','INTERRUPTED') ORDER BY v.arrived_at,v.id`)
        ).rows
      },
      async holds(at) {
        return (
          await db().query<Hold>(
            `SELECT resource_id AS id,resource_kind AS kind,
          CASE WHEN reservation_phase='PLANNED' THEN initial_exam_id END AS "plannedExamId",${ms('lower(occupied_range)')} AS start,
          ${ms('upper(occupied_range)')} AS "end" FROM resource_reservations WHERE status='ACTIVE'
          AND resource_kind IN ('STAFF_DIRECT','EXAM_DESK') AND occupied_range && tstzrange($1,NULL,'[)')`,
            [new Date(at)]
          )
        ).rows
      },
      async start(v, e, examId) {
        const updated = await db().query(
          `UPDATE initial_examinations SET status='IN_PROGRESS',version=version+1,exam_desk_id=$3,
          examiner_employee_id=$4,actual_started_at=$5,planned_range=tstzrange($5,$6,'[)'),result_snapshot=$7
          WHERE visit_id=$1 AND course_id=$2 AND status='WAITING' RETURNING id`,
          [v.id, v.courseId, e.examDeskId, e.examinerId, new Date(e.started), new Date(e.due), e]
        )
        changed(updated.rowCount)
        const id = updated.rows[0].id
        if (id !== examId) throw new DomainError('STALE_REVISION')
        await db().query(
          `UPDATE resource_reservations SET status='RELEASED' WHERE initial_exam_id=$1 AND reservation_phase='PLANNED'`,
          [id]
        )
        try {
          await db().query(
            `INSERT INTO resource_reservations(id,resource_kind,resource_id,reservation_phase,initial_exam_id,occupied_range)
            VALUES(uuidv4(),'EXAM_DESK',$1,'ACTUAL',$3,tstzrange($4,NULL,'[)')),
                  (uuidv4(),'STAFF_DIRECT',$2,'ACTUAL',$3,tstzrange($4,NULL,'[)'))`,
            [e.examDeskId, e.examinerId, id, new Date(e.started)]
          )
        } catch (err) {
          if ((err as { code?: string }).code === '23P01') throw new DomainError('RESOURCE_CONFLICT')
          throw err
        }
        await move(v)
      },
      async running(v) {
        const rows = await db().query<{ id: string; data: Omit<Examination, 'id'> }>(
          `SELECT id,result_snapshot AS data
          FROM initial_examinations WHERE visit_id=$1 AND course_id=$2 AND status='IN_PROGRESS' FOR UPDATE`,
          [v.id, v.courseId]
        )
        const row = rows.rows[0]
        if (!row?.data) throw new DomainError('STALE_REVISION')
        return { ...row.data, id: row.id }
      },
      async finish(v, e, at, actor, result) {
        const now = new Date(at)
        const holds = await db().query(
          `UPDATE resource_reservations SET work_ended_at=$2,
          occupied_range=tstzrange(lower(occupied_range),CASE WHEN resource_kind='STAFF_DIRECT' THEN $3::timestamptz
          ELSE $4::timestamptz END,'[)') WHERE initial_exam_id=$1 AND status='ACTIVE' AND reservation_phase='ACTUAL'
          AND upper_inf(occupied_range)`,
          [e.id, now, new Date(at + e.staffBuffer * 60000), new Date(at + e.deskBuffer * 60000)]
        )
        changed(holds.rowCount, 2)
        const done = await db().query(
          `UPDATE initial_examinations SET status='COMPLETED',version=version+1,
          actual_completed_at=$1,confirmed_by_user_id=$2,result_snapshot=$3 WHERE id=$4 AND status='IN_PROGRESS'`,
          [now, actor, { ...e, result }, e.id]
        )
        changed(done.rowCount)
        await capture?.(tx, { kind: 'EXAM', id: e.id })
        await db().query('UPDATE treatment_courses SET initial_exam_done=true,version=version+1 WHERE id=$1', [
          v.courseId
        ])
        await move(v)
      },
      async lockUnused(visitId, sessionId, bedId) {
        const session = await db().query(
          `SELECT id FROM treatment_sessions WHERE id=$1 AND visit_id=$2 AND bed_id=$3
          AND status='RESERVED' AND actual_started_at IS NULL AND actual_treatment_end_at IS NULL FOR UPDATE`,
          [sessionId, visitId, bedId]
        )
        changed(session.rowCount)
        const steps = await db().query(
          'SELECT status,actual_started_at FROM treatment_session_steps WHERE session_id=$1 ORDER BY id FOR UPDATE',
          [sessionId]
        )
        const held = await db().query(
          `SELECT resource_kind,resource_id,reservation_phase,bed_contact_at,status FROM resource_reservations
          WHERE session_id=$1 ORDER BY id FOR UPDATE`,
          [sessionId]
        )
        if (
          steps.rows.some((r) => !['PLANNED', 'SKIPPED'].includes(r.status) || r.actual_started_at) ||
          held.rows.some(
            (r) =>
              r.bed_contact_at ||
              (r.status === 'ACTIVE' && r.reservation_phase === 'ACTUAL' && r.resource_kind !== 'BED')
          ) ||
          held.rows.filter(
            (r) =>
              r.status === 'ACTIVE' &&
              r.reservation_phase === 'ACTUAL' &&
              r.resource_kind === 'BED' &&
              r.resource_id === bedId
          ).length !== 1
        )
          throw new DomainError('BED_USE_UNVERIFIED')
      },
      async releaseUnused(sessionId, actor, at) {
        const actual = "reservation_phase='ACTUAL' AND resource_kind='BED'"
        await db().query(
          `UPDATE resource_reservations SET status='RELEASED',
          unused_verified_at=CASE WHEN ${actual} THEN $2::timestamptz END,
          unused_verified_by=CASE WHEN ${actual} THEN $3::uuid END
          WHERE session_id=$1 AND status='ACTIVE'`,
          [sessionId, new Date(at), actor]
        )
        const cancelled = await db().query(
          `UPDATE treatment_sessions SET status='CANCELLED',version=version+1,
          updated_at=$2,dispatch_explanation=dispatch_explanation||jsonb_build_object('verifiedUnusedBy',$3::uuid,'verifiedAt',$2::timestamptz)
          WHERE id=$1 AND status='RESERVED'`,
          [sessionId, new Date(at), actor]
        )
        changed(cancelled.rowCount)
      },
      async changePresence(v) {
        await move(v)
      },
      async requireExam(v, id, actor, now, reason) {
        await db().query('INSERT INTO initial_examinations(id,visit_id,course_id) VALUES ($1,$2,$3)', [
          id,
          v.id,
          v.courseId
        ])
        await db().query(`UPDATE visits SET requires_initial_exam=true,external_order_evidence=$1 WHERE id=$2`, [
          { actor, now, reason, decision: 'REQUIRE_EXAM' },
          v.id
        ])
        await move(v)
      },
      async acknowledge(v, c, actor, at, reason) {
        const update = await db().query(
          `UPDATE visits SET course_overrun_ack=$1,version=version+1,updated_at=clock_timestamp()
          WHERE id=$2 AND version=$3 AND NOT COALESCE(course_overrun_ack @> jsonb_build_object('courseVersion',$4::int,
          'completed',$5::int,'total',$6::int,'visitId',id),false)`,
          [
            {
              visitId: v.id,
              courseId: c.id,
              courseVersion: c.version,
              completed: c.completed,
              total: c.total,
              actor,
              at,
              reason
            },
            v.id,
            v.version,
            c.version,
            c.completed,
            c.total
          ]
        )
        changed(update.rowCount)
      },
      async closureBlock(courseId, mode) {
        if (mode !== 'preview') {
          await db().query('SELECT id FROM visits WHERE course_id=$1 ORDER BY id FOR UPDATE', [courseId])
          await db().query('SELECT id FROM initial_examinations WHERE course_id=$1 ORDER BY id FOR UPDATE', [courseId])
          await db().query(
            `SELECT s.id FROM treatment_sessions s JOIN visits v ON s.visit_id=v.id
            WHERE v.course_id=$1 ORDER BY s.id FOR UPDATE OF s`,
            [courseId]
          )
          await db().query(
            `SELECT r.id FROM resource_reservations r LEFT JOIN initial_examinations e ON e.id=r.initial_exam_id
            LEFT JOIN treatment_sessions s ON s.id=r.session_id LEFT JOIN visits v ON v.id=s.visit_id
            WHERE e.course_id=$1 OR v.course_id=$1 ORDER BY r.id FOR UPDATE OF r`,
            [courseId]
          )
        }
        // The preview and the locked write use exactly the same conditions.
        const work = await db().query<{ reason: ClosureBlock | null; checkRecords: boolean }>(
          `WITH checks AS MATERIALIZED (
          SELECT v.arrived_at,v.id,CASE
            WHEN t.status IN ('RESERVED','IN_PROGRESS') THEN 'TREATMENT'
            WHEN t.status='AWAITING_CLEANUP' OR (t.status IN ('COMPLETED','INTERRUPTED')
              AND t.dispatch_source<>'RETROACTIVE' AND t.cleanup_confirmed_at IS NULL) THEN 'CLEANUP'
            WHEN (v.counted_in_course AND v.course_counted_at IS NULL) OR (t.status IN ('COMPLETED','INTERRUPTED')
              AND t.dispatch_source<>'RETROACTIVE' AND v.counted_in_course IS NULL) THEN 'SESSION_COUNT'
            WHEN v.status NOT IN ('COMPLETED','LEFT_WAITING','INTERRUPTED') OR x.status IN ('WAITING','IN_PROGRESS') THEN 'VISIT'
            WHEN EXISTS(SELECT FROM resource_reservations r WHERE r.session_id=t.id AND r.status='ACTIVE'
              AND r.occupied_range && tstzrange(clock_timestamp(),NULL,'[)'))
              OR EXISTS(SELECT FROM resource_reservations r WHERE r.initial_exam_id=x.id AND r.status='ACTIVE'
              AND r.occupied_range && tstzrange(clock_timestamp(),NULL,'[)')) THEN 'RESOURCE'
          END AS reason FROM visits v LEFT JOIN initial_examinations x ON x.visit_id=v.id
          LEFT JOIN treatment_sessions t ON t.visit_id=v.id WHERE v.course_id=$1
        ) SELECT (SELECT reason FROM checks WHERE reason IS NOT NULL ORDER BY arrived_at DESC,id DESC,reason LIMIT 1) AS reason,
          EXISTS(SELECT FROM treatment_courses c WHERE c.id=$1 AND c.status='ACTIVE'
            AND to_jsonb(c) ? 'closure_decision') AS "checkRecords"`,
          [courseId]
        )
        // Migration 062 introduces both closure_decision and assignments. Older snapshots have neither.
        // A completed course may have a live final review, which must not block its own verification.
        const { reason, checkRecords } = work.rows[0]!
        if (reason || !checkRecords) return reason
        const review = await db().query(
          `SELECT FROM visits v JOIN visit_work_assignments a ON a.visit_id=v.id
          WHERE v.course_id=$1 AND a.position='RECORDS' AND a.ended_at IS NULL LIMIT 1`,
          [courseId]
        )
        return review.rowCount ? 'RECORD_CHECK' : null
      },
      async close(course, actor, now) {
        const result = await db().query(
          `UPDATE treatment_courses SET status='COMPLETED',version=version+1,
          completed_at=$1,completed_by_user_id=$2 WHERE id=$3 AND status='ACTIVE' AND version=$4`,
          [new Date(now), actor, course.id, course.version]
        )
        changed(result.rowCount)
      }
    }
  }
}
