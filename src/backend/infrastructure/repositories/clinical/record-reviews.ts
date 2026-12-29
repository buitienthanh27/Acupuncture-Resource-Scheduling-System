import type { PoolClient } from 'pg'
import type { ExecutionAmendment } from '../../../application/ports/clinical/execution.js'
import type { ExecutionReview, FlowVisit, RecordHistory } from '../../../application/ports/clinical/flow.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'

// PgExecution.load locks the same patient and course as PgFlow.visit before either write.
export async function queueReview(db: PoolClient, c: ExecutionAmendment) {
  // Legacy treatment-only schemas predate the web confirmation fields.
  const course = (
    await db.query<{ id: string; verified: boolean }>(
      `SELECT t.id,
    (to_jsonb(t)->>'record_completed_at') IS NOT NULL AS verified
    FROM treatment_sessions s JOIN visits v ON v.id=s.visit_id JOIN treatment_courses t ON t.id=v.course_id
    WHERE s.id=$1 AND v.id=$2 FOR UPDATE OF t`,
      [c.sessionId, c.visitId]
    )
  ).rows[0]
  check(course, 'STALE_REVISION')
  if (!course.verified) return

  // A corrected segment may belong to an earlier visit. Follow the final records job,
  // including a transfer made since the original confirmation.
  const job = (
    await db.query<{ visit_id: string; recipient_id: string; status: string }>(
      `SELECT a.visit_id,a.recipient_id,a.status
    FROM visits v JOIN visit_work_assignments a ON a.visit_id=v.id
    WHERE v.course_id=$1 AND a.position='RECORDS' AND a.status<>'CANCELLED'
    ORDER BY a.ended_at DESC NULLS FIRST,a.assigned_at DESC,a.id DESC LIMIT 1 FOR UPDATE OF a`,
      [course.id]
    )
  ).rows[0]
  check(job, 'RECORD_NOT_READY')
  const { previous: p, corrected: n } = c
  await db.query(
    `INSERT INTO course_execution_reviews
    (course_id,visit_id,source_visit_id,session_id,step_id,segment_id,corrected_by,corrected_at,reason,evidence,
     report_days,previous_employee,previous_start,previous_end,corrected_employee,corrected_start,corrected_end)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
    [
      course.id,
      job.visit_id,
      c.visitId,
      c.sessionId,
      c.stepId,
      n.segmentId,
      c.actor,
      new Date(c.at),
      c.reason,
      c.evidence,
      c.dates,
      p.employeeId,
      new Date(p.start),
      new Date(p.end),
      n.employeeId,
      new Date(n.start),
      new Date(n.end)
    ]
  )
  if (job.status === 'DONE') {
    await db.query(
      `INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by)
      VALUES(uuidv4(),$1,'RECORDS',$2,$3)`,
      [job.visit_id, job.recipient_id, c.actor]
    )
  } else {
    check(
      (
        await db.query(
          `UPDATE visit_work_assignments SET version=version+1
      WHERE visit_id=$1 AND position='RECORDS' AND ended_at IS NULL`,
          [job.visit_id]
        )
      ).rowCount === 1,
      'STALE_REVISION'
    )
  }
}

export async function recordHistory(db: PoolClient, v: FlowVisit, actor: string): Promise<RecordHistory> {
  const args = [v.courseId, v.visitId, v.recordId, actor, v.recordVersion]
  const active = `JOIN visit_work_assignments a ON a.visit_id=$2 AND a.id=$3 AND a.recipient_id=$4
    AND a.version=$5 AND a.position='RECORDS' AND a.ended_at IS NULL`
  const facts = (
    await db.query<Omit<RecordHistory, 'reviews' | 'paperChecks'>>(
      `SELECT
    floor(extract(epoch FROM c.record_completed_at)*1000)::float8 AS "verifiedAt",u.display_name AS "verifiedBy",
    floor(extract(epoch FROM c.discharge_recorded_at)*1000)::float8 AS "dischargedAt",d.display_name AS "dischargedBy"
    FROM treatment_courses c ${active}
    LEFT JOIN users u ON u.id=c.record_completed_by LEFT JOIN users d ON d.id=c.discharge_recorded_by
    WHERE c.id=$1`,
      args
    )
  ).rows[0]
  check(facts, 'WORK_NOT_FOUND')
  const reviews = (
    await db.query<ExecutionReview>(
      `SELECT r.id,pv.display_name AS procedure,r.reason,r.evidence,
    u.display_name AS actor,floor(extract(epoch FROM r.corrected_at)*1000)::float8 AS at,
    r.report_days::text[] AS dates,
    jsonb_build_object('employee',p.full_name || ' · ' || p.code,'start',floor(extract(epoch FROM r.previous_start)*1000),
      'end',floor(extract(epoch FROM r.previous_end)*1000)) AS previous,
    jsonb_build_object('employee',n.full_name || ' · ' || n.code,'start',floor(extract(epoch FROM r.corrected_start)*1000),
      'end',floor(extract(epoch FROM r.corrected_end)*1000)) AS corrected,
    reviewer.display_name AS reviewer,floor(extract(epoch FROM r.reviewed_at)*1000)::float8 AS "reviewedAt"
    FROM course_execution_reviews r ${active}
    JOIN treatment_session_steps st ON st.session_id=r.session_id AND st.id=r.step_id
    JOIN procedure_versions pv ON pv.id=st.procedure_version_id
    JOIN users u ON u.id=r.corrected_by LEFT JOIN users reviewer ON reviewer.id=r.reviewed_by
    JOIN employees p ON p.id=r.previous_employee JOIN employees n ON n.id=r.corrected_employee
    WHERE r.course_id=$1 AND r.visit_id=$2 ORDER BY r.id`,
      args
    )
  ).rows
  const paperChecks =
    v.closure?.source === 'SIGNED_PAPER'
      ? (
          await db.query<RecordHistory['paperChecks'][number]>(
            `SELECT
    d.revision,u.display_name AS reviewer,floor(extract(epoch FROM d.reviewed_at)*1000)::float8 AS at
    FROM course_closure_documents d ${active}
    JOIN users u ON u.id=d.reviewed_by WHERE d.course_id=$1 AND d.visit_id=$2 ORDER BY d.revision`,
            args
          )
        ).rows
      : []
  return { ...facts, reviews, paperChecks }
}

export async function confirmExecutionReview(
  db: PoolClient,
  v: FlowVisit,
  actor: string,
  reviewId: string,
  closeIfLast: boolean
) {
  check(
    (
      await db.query(
        `UPDATE course_execution_reviews SET reviewed_by=$4,reviewed_at=clock_timestamp()
    WHERE course_id=$1 AND visit_id=$2 AND id=$3 AND reviewed_at IS NULL`,
        [v.courseId, v.visitId, reviewId, actor]
      )
    ).rowCount === 1,
    'STALE_REVISION'
  )
  check(
    (
      await db.query(
        `WITH result AS (SELECT $4::boolean AND NOT EXISTS(
    SELECT FROM course_execution_reviews WHERE course_id=$5 AND reviewed_at IS NULL) AS finished)
    UPDATE visit_work_assignments SET version=version+1,
      status=CASE WHEN finished THEN 'DONE' ELSE status END,
      ended_at=CASE WHEN finished THEN clock_timestamp() ELSE ended_at END
    FROM result WHERE id=$1 AND recipient_id=$2 AND version=$3 AND ended_at IS NULL`,
        [v.recordId, actor, v.recordVersion, closeIfLast, v.courseId]
      )
    ).rowCount === 1,
    'STALE_REVISION'
  )
}
