import { confirmExecutionReview, recordHistory } from './record-reviews.js'
import type { PoolClient } from 'pg'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type {
  ClosureWork,
  FlowVisit,
  BoardVisit,
  FlowStore,
  RecordExchange,
  WorkIssue
} from '../../../application/ports/clinical/flow.js'
import type { FlowActor, TodayQuery } from '../../../application/contracts/clinical-flow.js'

function changed(count: number | null) {
  if (count !== 1) throw new DomainError('STALE_REVISION')
}

export class PgFlow implements FlowStore {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async nextPatientCode(tx: Tx) {
    const db = this.resolve(tx)
    // A manual import may have introduced another legacy code after the upgrade.
    for (;;) {
      const number = (await db.query<{ n: string }>("SELECT nextval('patient_number')::text AS n")).rows[0]!.n
      const code = 'BN-' + number.padStart(6, '0')
      if (!(await db.query('SELECT 1 FROM patients WHERE internal_code=$1', [code])).rowCount) return code
    }
  }
  async visit(tx: Tx, id: string, lock: boolean) {
    const db = this.resolve(tx)
    if (lock) {
      await db.query('SELECT id FROM patients WHERE id=(SELECT patient_id FROM visits WHERE id=$1) FOR UPDATE', [id])
      await db.query(
        'SELECT id FROM treatment_courses WHERE id=(SELECT course_id FROM visits WHERE id=$1) FOR UPDATE',
        [id]
      )
      await db.query('SELECT id FROM visits WHERE id=$1 FOR UPDATE', [id])
      await db.query('SELECT id FROM initial_examinations WHERE visit_id=$1 FOR UPDATE', [id])
      await db.query(
        'SELECT id FROM visit_work_assignments WHERE visit_id=$1 AND ended_at IS NULL ORDER BY id FOR UPDATE',
        [id]
      )
    }
    const result = await db.query<FlowVisit>(
      `SELECT (v.arrived_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS "checkDay",v.id AS "visitId",v.patient_id AS "patientId",p.internal_code AS "patientCode",v.version,
      (p.history_review_required OR p.status<>'ACTIVE') AS "patientNeedsReview",
      c.id AS "courseId",c.version AS "courseVersion",c.completed_sessions AS completed,c.total_sessions AS total,
      v.status AS state,v.intake_window_snapshot->>'windowKey' AS "windowKey",v.bp_measured_at IS NOT NULL AS measured,
      (v.bp_review_required AND v.bp_reviewed_at IS NULL) AS "screeningPending",
      v.bp_systolic AS systolic,v.bp_diastolic AS diastolic,
      floor(extract(epoch FROM v.bp_measured_at)*1000)::float8 AS "measuredAt",
      EXISTS(SELECT FROM visits prior WHERE prior.patient_id=v.patient_id AND prior.id<>v.id
        AND prior.arrived_at<v.arrived_at AND prior.status='COMPLETED') AS returning,
      c.status AS "courseStatus",e.id AS "examId",e.version AS "examVersion",e.examiner_employee_id AS "examinerId",
      COALESCE(v.course_overrun_ack @> jsonb_build_object('visitId',v.id,'courseId',c.id,'courseVersion',c.version,
        'completed',c.completed_sessions,'total',c.total_sessions),false) AS "overrunApproved",
      e.exam_desk_id AS "deskId",t.id AS "sessionId",t.version AS "sessionVersion",t.bed_id AS "bedId",
      t.status AS "sessionStatus",o.confirmed_by_user_id AS "signerId",a.recipient_id AS recipient,
      (SELECT dedicated_record_desk FROM clinic_operational_state WHERE id=1) AS "dedicatedRecords",
      a.id IS NOT NULL AND a.ended_at IS NULL AS "recordActive",
      CASE WHEN a.id IS NOT NULL AND c.status='ACTIVE' THEN jsonb_build_object(
        'signer',(SELECT display_name FROM users WHERE id=o.confirmed_by_user_id),
        'start',floor(extract(epoch FROM t.actual_started_at)*1000),
        'end',floor(extract(epoch FROM t.actual_treatment_end_at)*1000)) END AS "checkDetails",
      a.version AS "recordVersion",a.id AS "recordId",c.closure_decision AS decision,
      EXISTS(SELECT FROM course_execution_reviews r WHERE r.course_id=c.id AND r.visit_id=v.id
        AND r.reviewed_at IS NULL) AS "pendingExecutionReview",
      c.record_completed_at IS NOT NULL AS verified,c.discharge_recorded_at IS NOT NULL AS discharged,
      (SELECT jsonb_build_object('revision',d.revision,'source',d.source,'outcome',d.outcome,'decision',d.decision,
        'destination',d.destination,'signedBy',d.signed_by,'signer',signer.display_name,'signedOn',d.signed_on,
        'recordedAt',floor(extract(epoch FROM d.recorded_at)*1000),'recorder',recorder.display_name,
        'correctionReason',d.correction_reason,'requestReason',d.request_reason,
        'previous',(SELECT jsonb_build_object('outcome',prev.outcome,'decision',prev.decision,'destination',prev.destination,
          'signer',u.display_name,'signedOn',prev.signed_on) FROM course_closure_documents prev
          JOIN users u ON u.id=prev.signed_by WHERE prev.course_id=d.course_id AND prev.revision=d.revision-1),
        'reviewedAt',floor(extract(epoch FROM d.reviewed_at)*1000))
       FROM course_closure_documents d JOIN users signer ON signer.id=d.signed_by JOIN users recorder ON recorder.id=d.recorded_by
       WHERE d.course_id=c.id AND d.visit_id=v.id ORDER BY d.revision DESC LIMIT 1) AS closure,
      (SELECT jsonb_build_object('id',q.id,'reason',q.reason,'reply',q.reply,'signerId',q.signer_id)
       FROM course_record_queries q WHERE q.visit_id=v.id AND q.course_id=c.id
         AND NOT EXISTS(SELECT FROM visit_work_assignments done WHERE done.visit_id=v.id
           AND done.position='RECORDS' AND done.status='DONE' AND done.ended_at>=q.requested_at)
       ORDER BY q.requested_at DESC,q.id LIMIT 1) AS query
      FROM visits v JOIN patients p ON p.id=v.patient_id JOIN treatment_courses c ON c.id=v.course_id AND c.patient_id=v.patient_id
      LEFT JOIN initial_examinations e ON e.visit_id=v.id AND e.status<>'CANCELLED'
      LEFT JOIN treatment_orders o ON o.visit_id=v.id
      LEFT JOIN treatment_sessions t ON t.visit_id=v.id AND t.status<>'CANCELLED' AND t.dispatch_source<>'RETROACTIVE'
      LEFT JOIN visit_work_assignments a ON a.visit_id=v.id AND a.position='RECORDS' AND a.status<>'CANCELLED'
        AND (a.ended_at IS NULL OR c.status='COMPLETED' AND c.discharge_recorded_at IS NOT NULL)
      WHERE v.id=$1 AND NOT v.is_retroactive_backfill ORDER BY a.ended_at DESC NULLS FIRST LIMIT 1`,
      [id]
    )
    return result.rows[0] ?? null
  }
  async guideAssigned(tx: Tx, visitId: string, accountId: string) {
    // Check the recipient after selecting the latest job. Never fall back to a former guide.
    const {
      rows: [job]
    } = await this.resolve(tx).query(
      `SELECT recipient_id,status FROM visit_work_assignments
      WHERE visit_id=$1 AND position='GUIDE' ORDER BY assigned_at DESC,id DESC LIMIT 1 FOR SHARE`,
      [visitId]
    )
    return job?.recipient_id === accountId && job.status !== 'CANCELLED'
  }
  async assigned(tx: Tx, id: string, employeeId: string, stepId?: string) {
    const found = await this.resolve(tx).query(
      `SELECT st.id FROM treatment_session_steps st
      WHERE st.session_id=$1 AND ($3::uuid IS NULL OR st.id=$3)
      AND (CASE WHEN st.step_kind='MACHINE_RUN' THEN st.monitor_employee_id ELSE st.assigned_employee_id END)=$2
      AND st.step_kind<>'HISTORICAL' AND (st.status<>'SKIPPED' OR ($3 IS NULL AND EXISTS(
        SELECT 1 FROM treatment_sessions t WHERE t.id=st.session_id AND t.status='AWAITING_CLEANUP'
          AND t.actual_started_at IS NULL AND t.primary_employee_id=$2))) FOR SHARE`,
      [id, employeeId, stepId ?? null]
    )
    return !!found.rowCount
  }
  async examBusy(tx: Tx, id: string) {
    return (
      await this.resolve(tx).query<{ employee: string; desk: string }>(
        `SELECT examiner_employee_id AS employee,
      exam_desk_id AS desk FROM initial_examinations WHERE id<>$1 AND status IN ('WAITING','IN_PROGRESS')
      AND exam_desk_id IS NOT NULL`,
        [id]
      )
    ).rows
  }
  async assign(
    tx: Tx,
    v: FlowVisit,
    employee: string,
    desk: string,
    start: number,
    due: number,
    staffEnd: number,
    deskEnd: number
  ) {
    const db = this.resolve(tx)
    changed(
      (
        await db.query(
          `UPDATE initial_examinations SET examiner_employee_id=$1,exam_desk_id=$2,
      planned_range=tstzrange($3,$4,'[)'),version=version+1 WHERE id=$5 AND version=$6 AND status='WAITING'`,
          [employee, desk, new Date(start), new Date(due), v.examId, v.examVersion]
        )
      ).rowCount
    )
    await db.query(
      "UPDATE resource_reservations SET status='RELEASED' WHERE initial_exam_id=$1 AND reservation_phase='PLANNED' AND status='ACTIVE'",
      [v.examId]
    )
    await db.query(
      `INSERT INTO resource_reservations(id,resource_kind,resource_id,reservation_phase,initial_exam_id,occupied_range)
      VALUES(uuidv4(),'EXAM_DESK',$1,'PLANNED',$3,tstzrange($4,$5,'[)')),
            (uuidv4(),'STAFF_DIRECT',$2,'PLANNED',$3,tstzrange($4,$6,'[)'))`,
      [desk, employee, v.examId, new Date(start), new Date(deskEnd), new Date(staffEnd)]
    )
  }
  async awaitingGuidance(tx: Tx, ids: string[]) {
    const rows = await this.resolve(tx).query<{ id: string }>(
      `SELECT visit_id AS id FROM visit_work_assignments
      WHERE visit_id=ANY($1::uuid[]) AND position='GUIDE' AND ended_at IS NULL
        AND status IN ('ASSIGNED','IN_PROGRESS')`,
      [ids]
    )
    return rows.rows.map((r) => r.id)
  }

  async timers(tx: Tx, employee: string) {
    return (
      await this.resolve(tx).query<{
        visitId: string
        stepId: string
        method: string
        bed: string
        end: number
        paused: boolean
      }>(
        `
      SELECT t.visit_id AS "visitId",s.id AS "stepId",p.display_name AS method,b.code AS bed,
        floor(extract(epoch FROM (s.actual_started_at+(upper(s.planned_range)-lower(s.planned_range))))*1000)::float8 AS "end",
        s.status='PAUSED' AS paused
      FROM treatment_sessions t JOIN treatment_session_steps s ON s.session_id=t.id
        JOIN procedure_versions p ON p.id=s.procedure_version_id JOIN beds b ON b.id=t.bed_id
        JOIN visits v ON v.id=t.visit_id
      WHERE NOT v.is_retroactive_backfill AND t.status='IN_PROGRESS' AND v.status='IN_TREATMENT'
        AND s.status IN ('IN_PROGRESS','PAUSED') AND s.actual_started_at IS NOT NULL
        AND (CASE WHEN s.step_kind='MACHINE_RUN' THEN s.monitor_employee_id ELSE s.assigned_employee_id END)=$1
      ORDER BY "end",s.id`,
        [employee]
      )
    ).rows
  }
  // Keep an unanswered message visible after cleanup without exposing a historical chart.
  async outstanding(tx: Tx) {
    return (
      await this.resolve(tx).query<{ visitId: string; sessionVersion: number; bedCode: string; issues: WorkIssue[] }>(`
      SELECT t.visit_id AS "visitId",t.version AS "sessionVersion",b.code AS "bedCode",
        jsonb_agg(message ORDER BY message->>'at') AS issues
      FROM treatment_sessions t JOIN beds b ON b.id=t.bed_id
        CROSS JOIN LATERAL jsonb_array_elements(t.dispatch_explanation->'workIssues') message
      WHERE t.status IN ('COMPLETED','INTERRUPTED','AWAITING_CLEANUP') AND t.dispatch_source<>'RETROACTIVE'
        AND t.dispatch_explanation ? 'workIssues' AND NOT (message ? 'ackAt')
      GROUP BY t.id,b.code ORDER BY t.id`)
    ).rows
  }
  async issues(tx: Tx, id: string) {
    const result = await this.resolve(tx).query<{ issues: WorkIssue[] }>(
      "SELECT coalesce(dispatch_explanation->'workIssues','[]'::jsonb) AS issues FROM treatment_sessions WHERE id=$1",
      [id]
    )
    return result.rows[0]?.issues ?? []
  }
  async saveIssues(tx: Tx, id: string, version: number, issues: WorkIssue[]) {
    changed(
      (
        await this.resolve(tx).query(
          `UPDATE treatment_sessions SET
      dispatch_explanation=jsonb_set(dispatch_explanation,'{workIssues}',$3::jsonb),
      version=version+1,updated_at=clock_timestamp() WHERE id=$1 AND version=$2`,
          [id, version, JSON.stringify(issues)]
        )
      ).rowCount
    )
  }
  async dispatchVisits(tx: Tx, key: string) {
    // Operational data only. The worklist supplies identities, and the API never sends clinical notes.
    return (
      await this.resolve(tx).query<BoardVisit>(
        `SELECT v.id AS "visitId",v.status AS state,v.version,
      floor(extract(epoch FROM coalesce(v.queued_for_bed_at,v.arrived_at))*1000)::float8 AS since,
      v.bp_measured_at IS NOT NULL AS measured, e.exam_desk_id AS desk,e.examiner_employee_id AS doctor,
      (v.bp_review_required AND v.bp_reviewed_at IS NULL) AS "screeningPending",
      e.version AS "examVersion",t.bed_id AS bed,t.status AS "sessionStatus",
      CASE WHEN t.status IN ('RESERVED','IN_PROGRESS') AND NOT t.dispatch_explanation ? 'pendingReview'
        THEN floor(extract(epoch FROM t.planned_bed_release_at)*1000)::float8 END AS "plannedRelease",
      CASE WHEN t.status='AWAITING_CLEANUP' THEN (
        SELECT CASE WHEN r.cleanup_started_at IS NOT NULL THEN 'CLEANING'
                    WHEN r.bed_vacated_at IS NOT NULL THEN 'VACATED' ELSE 'WAITING' END
        FROM resource_reservations r WHERE r.session_id=t.id AND r.resource_kind='BED'
          AND r.resource_id=t.bed_id AND r.status='ACTIVE' AND r.reservation_phase='ACTUAL' AND r.cleanup_confirmed_at IS NULL
        ORDER BY lower(r.occupied_range) DESC,r.id DESC LIMIT 1
      ) END AS "cleanupStage",
      t.treatment_outcome AS "treatmentOutcome",
      CASE WHEN t.status='RESERVED' THEN EXISTS(
        SELECT FROM resource_reservations r WHERE r.session_id=t.id AND r.resource_id=t.bed_id AND r.resource_kind='BED'
        AND r.status='ACTIVE' AND r.bed_contact_at IS NOT NULL AND r.cleanup_confirmed_at IS NULL
      ) ELSE false END AS "reservedContact",
      t.actual_started_at IS NOT NULL AS "hasStarted",
        COALESCE(t.dispatch_explanation->'execution'->>'awaitingPlan','false') = 'true' AS "awaitingPlan",
        CASE WHEN t.dispatch_explanation #>> '{execution,remainderHold,startedAt}' IS NOT NULL THEN 'MOVING'
          WHEN (t.dispatch_explanation #>> '{execution,remainderHold,expiresAt}')::bigint > extract(epoch FROM statement_timestamp()) * 1000 THEN 'HELD'
          END AS "transferState",
        t.version AS "sessionVersion",coalesce(t.dispatch_explanation->'workIssues','[]'::jsonb) AS issues,
      CASE WHEN c.status='ACTIVE' AND c.completed_sessions>=c.total_sessions
        AND v.status IN ('WAITING_INITIAL_EXAM','IN_INITIAL_EXAM','PENDING_EXTERNAL','PENDING_ORDER_DETAILS','QUEUED_FOR_BED')
        AND t.id IS NULL THEN jsonb_build_object('courseVersion',c.version,'completed',c.completed_sessions,
          'total',c.total_sessions,'approved',COALESCE(v.course_overrun_ack @> jsonb_build_object('visitId',v.id,
            'courseId',c.id,'courseVersion',c.version,'completed',c.completed_sessions,'total',c.total_sessions),false))
      END AS overrun,
      CASE WHEN review.id IS NOT NULL THEN jsonb_build_object('id',review.id,'version',review.version,'status',
        CASE WHEN review.status='OPEN' AND (NOT review.needs_category OR review.category IS NOT NULL)
          AND (NOT review.needs_diagnosis OR review.diagnosis IS NOT NULL) THEN 'READY' ELSE review.status END)
      END AS "reviewStatus",
      EXISTS(SELECT FROM visit_work_assignments a WHERE a.visit_id=v.id AND a.position='GUIDE'
        AND a.ended_at IS NULL AND a.status IN ('ASSIGNED','IN_PROGRESS')) AS guiding,
      EXISTS(SELECT FROM visit_work_assignments a WHERE a.visit_id=v.id AND a.position='GUIDE'
        AND a.status='DONE') AS "guidanceDone",
      coalesce((SELECT jsonb_object_agg(i.value->>'orderItemId',pv.display_name)
        FROM jsonb_array_elements(o.ordered_items) i JOIN procedure_versions pv ON pv.id::text=i.value->>'procedureVersionId'
        WHERE i.value->>'orderItemId' IS NOT NULL),'{}'::jsonb) AS "itemNames",
      coalesce(o.clinical_review ? 'runWithDirect',false) AS "signedPair",
      ARRAY(SELECT pv.display_name FROM jsonb_array_elements(o.ordered_items) WITH ORDINALITY item(data,n)
        JOIN procedure_versions pv ON pv.id::text=item.data->>'procedureVersionId' ORDER BY item.n) AS methods,
      coalesce((SELECT jsonb_agg(jsonb_build_object('id',s.id,'kind',s.step_kind,'status',s.status,'method',pv.display_name,
        'employee',coalesce(s.monitor_employee_id,s.assigned_employee_id),'equipment',s.machine_id,
        'plannedStart',floor(extract(epoch FROM lower(s.planned_range))*1000),
        'plannedEnd',floor(extract(epoch FROM upper(s.planned_range))*1000),
        'actualStart',floor(extract(epoch FROM s.actual_started_at)*1000),
        'actualEnd',floor(extract(epoch FROM s.actual_ended_at)*1000),
        'start',floor(extract(epoch FROM coalesce(s.actual_started_at,lower(s.planned_range)))*1000),
        'end',floor(extract(epoch FROM coalesce(s.actual_ended_at,s.actual_started_at+
          (upper(s.planned_range)-lower(s.planned_range)),upper(s.planned_range)))*1000)) ORDER BY s.sequence_no)
        FROM treatment_session_steps s JOIN procedure_versions pv ON pv.id=s.procedure_version_id
        WHERE s.session_id=t.id AND s.status<>'SKIPPED'),'[]'::jsonb) AS phases
      FROM visits v JOIN treatment_courses c ON c.id=v.course_id AND c.patient_id=v.patient_id
      LEFT JOIN initial_examinations e ON e.visit_id=v.id AND e.status<>'CANCELLED'
      LEFT JOIN visit_clinical_reviews review ON review.visit_id=v.id AND review.status IN ('OPEN','RETURNED','DECLINED')
      LEFT JOIN treatment_orders o ON o.visit_id=v.id
      LEFT JOIN treatment_sessions t ON t.visit_id=v.id AND t.status IN ('RESERVED','IN_PROGRESS','AWAITING_CLEANUP')
      WHERE NOT v.is_retroactive_backfill AND v.status NOT IN ('COMPLETED','INTERRUPTED','LEFT_WAITING')
        AND (v.intake_window_snapshot->>'windowKey'=$1 OR t.id IS NOT NULL)
      ORDER BY since,v.id`,
        [key]
      )
    ).rows
  }
  async measured(tx: Tx, ids: string[]) {
    return (
      await this.resolve(tx).query<{ id: string }>(
        `SELECT v.id FROM visits v WHERE v.id=ANY($1::uuid[])
      AND v.bp_measured_at IS NOT NULL AND (NOT v.bp_review_required OR v.bp_reviewed_at IS NOT NULL)`,
        [ids]
      )
    ).rows.map((r) => r.id)
  }
  async daily(tx: Tx, patientId: string, now: number) {
    const result = await this.resolve(tx).query<{ day: string; used: number; allowed: number }>(
      `
      WITH local_day AS (SELECT ($2::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS d)
      SELECT to_char(d,'YYYY-MM-DD') AS day,
        (SELECT count(DISTINCT t.visit_id)::int FROM treatment_sessions t JOIN visits v ON v.id=t.visit_id
          WHERE v.patient_id=$1 AND t.actual_started_at>=d::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'
            AND t.actual_started_at<(d+1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') AS used,
        COALESCE((SELECT max(total) FROM patient_day_limits WHERE patient_id=$1 AND treatment_day=d),1) AS allowed
      FROM local_day`,
      [patientId, new Date(now)]
    )
    return result.rows[0]!
  }
  async usedToday(tx: Tx, patientId: string, now: number) {
    const { used, allowed } = await this.daily(tx, patientId, now)
    return used >= allowed
  }
  async approveDay(tx: Tx, v: FlowVisit, doctor: string, total: number, reason: string, now: number) {
    changed(
      (
        await this.resolve(tx).query(
          `INSERT INTO patient_day_limits
      (patient_id,treatment_day,total,visit_id,actor_id,doctor_id,reason,confirmed_at)
      SELECT $1,($7::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,$2,$3,$4,$5,$6,$7
      FROM treatment_orders o JOIN patient_diagnoses d ON d.id=(SELECT patient_diagnosis_id FROM visits WHERE id=$3)
      WHERE o.visit_id=$3 AND o.confirmed_by_user_id=$4 AND d.confirmed_by_employee_id=$5
      ON CONFLICT DO NOTHING`,
          [v.patientId, total, v.visitId, v.signerId, doctor, reason, new Date(now)]
        )
      ).rowCount
    )
  }
  async deferred(tx: Tx, courseId: string, patientId: string) {
    const row = (
      await this.resolve(tx).query<{ id: string; deferred: boolean }>(
        `SELECT id,
      status='LEFT_WAITING' AND cancel_or_stop_reason='SHIFT_CAPACITY_DEFERRED' AS deferred
      FROM visits WHERE course_id=$1 AND patient_id=$2 ORDER BY arrived_at DESC,id LIMIT 1 FOR UPDATE`,
        [courseId, patientId]
      )
    ).rows[0]
    return row?.deferred ? row.id : null
  }
  async lastOrder(tx: Tx, v: Parameters<FlowStore['lastOrder']>[1]) {
    const rows = await this.resolve(tx).query<{
      visitId: string
      orderId: string
      version: number
      diagnosisId: string
      employeeId: string
      signerId: string
      primaryGroupId: string | null
    }>(
      `
      WITH recent AS (
        SELECT po.id,po.version,po.clinical_review->'resumeOrder' AS resume,p.status
        FROM visits p JOIN treatment_orders po ON po.visit_id=p.id
        WHERE p.course_id=$1 AND p.patient_id=$2 AND p.id IS DISTINCT FROM $3::uuid
        ORDER BY p.arrived_at DESC,p.id LIMIT 1
      )
      SELECT prior.id AS "visitId",o.id AS "orderId",o.version,d.diagnosis_code_id AS "diagnosisId",
        o.clinical_review->>'primaryGroupId' AS "primaryGroupId",d.confirmed_by_employee_id AS "employeeId",o.confirmed_by_user_id AS "signerId"
      FROM visits prior JOIN treatment_orders o ON o.visit_id=prior.id
      JOIN patient_diagnoses d ON d.id=prior.patient_diagnosis_id AND d.effective_to IS NULL
      WHERE prior.patient_id=$2 AND NOT prior.is_retroactive_backfill
      AND o.clinical_review->>'actor'=o.confirmed_by_user_id::text
      AND o.clinical_review->>'employeeId'=d.confirmed_by_employee_id::text
      AND nullif(btrim(d.source_ref),'') IS NOT NULL
      AND prior.course_id=$1 AND prior.id IS DISTINCT FROM $3::uuid
      AND (o.id,o.version)=(SELECT CASE WHEN resume IS NULL THEN id ELSE (resume->>'orderId')::uuid END,
        CASE WHEN resume IS NULL THEN version ELSE (resume->>'version')::integer END
        FROM recent WHERE resume IS NULL OR status='COMPLETED')
      AND (prior.status='COMPLETED' OR (prior.status='LEFT_WAITING' AND prior.cancel_or_stop_reason='SHIFT_CAPACITY_DEFERRED'
        AND prior.id=CASE WHEN $3::uuid IS NULL THEN $4::uuid ELSE (SELECT deferred_from_visit_id FROM visits WHERE id=$3) END))
      FOR SHARE OF o,d`,
      [v.courseId, v.patientId, v.visitId, v.deferred]
    )
    return rows.rows[0] ?? null
  }
  async endGuidance(tx: Tx, id: string) {
    await this.resolve(tx).query(
      `UPDATE visit_work_assignments SET status='CANCELLED',ended_at=clock_timestamp(),
      version=version+1 WHERE visit_id=$1 AND position='GUIDE' AND ended_at IS NULL`,
      [id]
    )
  }
  async copyOrder(tx: Tx, v: FlowVisit, source: string, version: number, actor: string, now: number) {
    const db = this.resolve(tx)
    const stamp = new Date(now)
    // Preserve the signed source. Never attribute a clinical signature to reception.
    changed(
      (
        await db.query(
          `INSERT INTO treatment_orders(id,visit_id,service_package_id,package_snapshot,sequence_mode,
      ordered_items,confirmed_by_user_id,clinical_review)
      SELECT uuidv4(),$1,o.service_package_id,o.package_snapshot,'FIXED',
        (SELECT jsonb_agg(jsonb_set(item,'{orderItemId}',to_jsonb(uuidv4())) ORDER BY n)
          FROM jsonb_array_elements(o.ordered_items) WITH ORDINALITY AS s(item,n)),
        o.confirmed_by_user_id,jsonb_build_object('sourceOrder',o.id,'sourceVersion',o.version,'checkedBy',$4::uuid,
          'checkedAt',$5::timestamptz,'employeeId',o.clinical_review->'employeeId','actor',o.confirmed_by_user_id)
          || jsonb_strip_nulls(jsonb_build_object('primaryGroupId',o.clinical_review->'primaryGroupId','template',o.clinical_review->'template','secondaryDiagnoses',o.clinical_review->'secondaryDiagnoses'))
      FROM treatment_orders o WHERE o.id=$2 AND o.version=$3`,
          [v.visitId, source, version, actor, stamp]
        )
      ).rowCount
    )
    changed(
      (
        await db.query(
          `UPDATE visits v SET diagnosis_snapshot=p.diagnosis_snapshot,patient_diagnosis_id=p.patient_diagnosis_id,
      queued_for_bed_at=$3,status='QUEUED_FOR_BED',version=v.version+1,updated_at=$3
      FROM treatment_orders o JOIN visits p ON p.id=o.visit_id WHERE v.id=$1 AND o.id=$2 AND p.course_id=v.course_id
      AND p.patient_id=v.patient_id AND v.status=$5 AND v.version=$4`,
          [v.visitId, source, stamp, v.version, v.state]
        )
      ).rowCount
    )
  }
  async close(tx: Tx, v: FlowVisit, actor: FlowActor, recipient: string, decision: string) {
    const db = this.resolve(tx)
    changed(
      (
        await db.query(
          `UPDATE treatment_courses SET closure_decision=$2 WHERE id=$1 AND status='COMPLETED'
      AND closure_decision IS NULL AND completed_by_user_id=$3`,
          [v.courseId, decision, actor.accountId]
        )
      ).rowCount
    )
    await db.query(
      `INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by)
      VALUES(uuidv4(),$1,'RECORDS',$2,$3)`,
      [v.visitId, recipient, actor.accountId]
    )
  }
  async reviewWork(tx: Tx, code: string) {
    // The course is locked by visit() on write. Check all visits, including a discrepancy
    // discovered after the next visit. A transfer keeps a single live assignment.
    return (
      await this.resolve(tx).query<ClosureWork>(
        `SELECT v.id AS "visitId",p.display_name AS "patientName",
      p.internal_code AS "patientCode",c.course_no AS "courseNo",'CHECK' AS status,false AS discharged,
      (v.arrived_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS day,
      (c.started_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS "startedOn",
      c.completed_sessions AS completed,c.total_sessions AS total
      FROM patients p JOIN treatment_courses c ON c.patient_id=p.id AND c.status='ACTIVE'
      JOIN visits v ON v.course_id=c.id AND v.patient_id=p.id
      JOIN treatment_sessions t ON t.visit_id=v.id AND t.status IN ('COMPLETED','INTERRUPTED')
      JOIN treatment_orders o ON o.visit_id=v.id AND o.confirmed_by_user_id IS NOT NULL
      WHERE p.internal_code=$1 AND NOT v.is_retroactive_backfill AND v.status IN ('COMPLETED','INTERRUPTED')
        AND t.cleanup_confirmed_at IS NOT NULL AND t.dispatch_source<>'RETROACTIVE'
        AND NOT EXISTS(SELECT FROM visits other JOIN visit_work_assignments a ON a.visit_id=other.id
          WHERE other.course_id=c.id AND a.position='RECORDS' AND a.ended_at IS NULL)
      ORDER BY v.arrived_at DESC,v.id`,
        [code]
      )
    ).rows
  }
  async assignCheck(tx: Tx, v: FlowVisit, actor: string, recipient: string) {
    const db = this.resolve(tx)
    // Invalidate a second open dispatch form even after the first reviewer finishes.
    changed(
      (
        await db.query('UPDATE visits SET version=version+1 WHERE id=$1 AND version=$2 AND course_id=$3', [
          v.visitId,
          v.version,
          v.courseId
        ])
      ).rowCount
    )
    const {
      rows: [row]
    } = await db.query<{ id: string }>(
      `INSERT INTO visit_work_assignments
      (id,visit_id,position,recipient_id,assigned_by) VALUES(uuidv4(),$1,'RECORDS',$2,$3) RETURNING id`,
      [v.visitId, recipient, actor]
    )
    return row!.id
  }
  async resolveCheck(tx: Tx, v: FlowVisit, actor: string) {
    changed(
      (
        await this.resolve(tx).query(
          `UPDATE visit_work_assignments SET status='DONE',
      version=version+1,ended_at=clock_timestamp() WHERE id=$1 AND visit_id=$2 AND recipient_id=$3
        AND version=$4 AND position='RECORDS' AND ended_at IS NULL`,
          [v.recordId, v.visitId, actor, v.recordVersion]
        )
      ).rowCount
    )
  }
  async closureWork(tx: Tx, code: string, mayClose: boolean, mayCorrect: boolean) {
    const result = await this.resolve(tx).query<ClosureWork>(
      `SELECT v.id AS "visitId",p.display_name AS "patientName",
      p.internal_code AS "patientCode",c.course_no AS "courseNo",
      (c.started_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS "startedOn",
      c.completed_sessions AS completed,c.total_sessions AS total,
      c.discharge_recorded_at IS NOT NULL AS discharged,
      CASE WHEN c.status='ACTIVE' THEN 'OPEN' WHEN d.request_reason IS NOT NULL THEN 'CORRECTION_REQUESTED'
        WHEN d.revision>1 AND d.reviewed_at IS NULL THEN 'REVIEW_PENDING' ELSE 'PAPER' END AS status
      FROM patients p JOIN treatment_courses c ON c.patient_id=p.id
      LEFT JOIN LATERAL (SELECT * FROM course_closure_documents WHERE course_id=c.id ORDER BY revision DESC LIMIT 1) d ON true
      JOIN LATERAL (SELECT id,status FROM visits WHERE course_id=c.id AND NOT is_retroactive_backfill
        AND (CASE WHEN d.visit_id IS NOT NULL THEN id=d.visit_id ELSE status<>'LEFT_WAITING' END)
        ORDER BY arrived_at DESC,id DESC LIMIT 1) v ON true
      WHERE p.internal_code=$1 AND (($2 AND c.status='ACTIVE' AND v.status IN ('COMPLETED','INTERRUPTED'))
        OR ($3 AND c.status='COMPLETED' AND d.source='SIGNED_PAPER'))
      ORDER BY c.started_at DESC,c.id`,
      [code, mayClose, mayCorrect]
    )
    return result.rows
  }
  async paperSigners(tx: Tx, id?: string) {
    return (
      await this.resolve(tx).query<{ id: string; name: string }>(
        `SELECT u.id,u.display_name AS name
      FROM user_positions p JOIN users u ON u.id=p.user_id JOIN employees e ON e.id=p.employee_id
      WHERE p.position='DOCTOR' AND e.can_examine AND ($1::uuid IS NULL OR u.id=$1)
      ORDER BY u.display_name,u.id`,
        [id ?? null]
      )
    ).rows
  }
  async writeClosure(tx: Tx, v: FlowVisit, actor: string, doc: Parameters<FlowStore['writeClosure']>[3]) {
    const db = this.resolve(tx)
    const revision = (v.closure?.revision ?? 0) + 1
    const saved = await db.query<{ at: number }>(
      `INSERT INTO course_closure_documents
      (course_id,visit_id,revision,source,outcome,decision,destination,signed_by,signed_on,recorded_by,correction_reason)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING floor(extract(epoch FROM recorded_at)*1000)::float8 AS at`,
      [
        v.courseId,
        v.visitId,
        revision,
        doc.source,
        doc.outcome,
        doc.decision,
        doc.destination ?? null,
        doc.signedBy,
        doc.signedOn,
        actor,
        doc.reason ?? null
      ]
    )
    const recordedAt = saved.rows[0]!.at
    if (revision === 1) return recordedAt
    changed(
      (
        await db.query(
          `UPDATE treatment_courses SET closure_decision=$1,version=version+1
      WHERE id=$2 AND version=$3 AND status='COMPLETED'`,
          [doc.decision, v.courseId, v.courseVersion]
        )
      ).rowCount
    )
    if (v.discharged) {
      await db.query(
        `INSERT INTO visit_work_assignments(id,visit_id,position,recipient_id,assigned_by)
        SELECT uuidv4(),visit_id,position,recipient_id,$2 FROM visit_work_assignments
        WHERE id=$1 AND status='DONE'
        ON CONFLICT (visit_id,position) WHERE ended_at IS NULL DO NOTHING`,
        [v.recordId, actor]
      )
    }
    changed(
      (
        await db.query(
          `UPDATE visit_work_assignments SET version=version+1
      WHERE visit_id=$1 AND position='RECORDS' AND ended_at IS NULL`,
          [v.visitId]
        )
      ).rowCount
    )
    return recordedAt
  }
  recordHistory(tx: Tx, v: FlowVisit, actor: string) {
    return recordHistory(this.resolve(tx), v, actor)
  }
  reviewExecution(tx: Tx, v: FlowVisit, actor: string, reviewId: string, closeIfLast: boolean) {
    return confirmExecutionReview(this.resolve(tx), v, actor, reviewId, closeIfLast)
  }
  async reviewClosure(tx: Tx, v: FlowVisit, actor: string, revision: number, reason?: string) {
    const db = this.resolve(tx)
    const query = reason
      ? `UPDATE course_closure_documents SET requested_by=$3,requested_at=clock_timestamp(),request_reason=$4
      WHERE course_id=$1 AND revision=$2 AND request_reason IS NULL`
      : `UPDATE course_closure_documents SET reviewed_by=$3,reviewed_at=clock_timestamp()
      WHERE course_id=$1 AND revision=$2 AND revision>1 AND reviewed_at IS NULL AND request_reason IS NULL`
    changed(
      (await db.query(query, reason ? [v.courseId, revision, actor, reason] : [v.courseId, revision, actor])).rowCount
    )
    changed(
      (
        await db.query(
          `UPDATE visit_work_assignments SET version=version+1,
      status=CASE WHEN $4 THEN 'DONE' ELSE status END,
      ended_at=CASE WHEN $4 THEN clock_timestamp() ELSE ended_at END
      WHERE id=$1 AND recipient_id=$2 AND version=$3 AND ended_at IS NULL`,
          [v.recordId, actor, v.recordVersion, v.discharged && !reason && !v.pendingExecutionReview]
        )
      ).rowCount
    )
    changed(
      (
        await db.query('UPDATE treatment_courses SET version=version+1 WHERE id=$1 AND version=$2', [
          v.courseId,
          v.courseVersion
        ])
      ).rowCount
    )
  }
  async clarify(
    tx: Tx,
    v: FlowVisit,
    actor: FlowActor,
    detail: { reason: string } | { queryId: string; reply: string }
  ) {
    const db = this.resolve(tx)
    if ('reason' in detail) {
      changed(
        (
          await db.query(
            `INSERT INTO course_record_queries(id,course_id,visit_id,requested_by,reason,signer_id)
        SELECT uuidv4(),c.id,v.id,$3,$4,o.confirmed_by_user_id
        FROM treatment_courses c JOIN visits v ON v.course_id=c.id AND v.patient_id=c.patient_id
        JOIN treatment_orders o ON o.visit_id=v.id
        WHERE c.id=$1 AND v.id=$2 AND o.confirmed_by_user_id=$5
        AND c.status IN ('ACTIVE','COMPLETED') AND c.record_completed_at IS NULL`,
            [v.courseId, v.visitId, actor.accountId, detail.reason, v.signerId]
          )
        ).rowCount
      )
    } else {
      changed(
        (
          await db.query(
            `UPDATE course_record_queries SET reply=$1,replied_at=clock_timestamp()
        WHERE id=$2 AND visit_id=$3 AND course_id=$4 AND signer_id=$5 AND replied_at IS NULL`,
            [detail.reply, detail.queryId, v.visitId, v.courseId, actor.accountId]
          )
        ).rowCount
      )
    }
    changed(
      (
        await db.query(
          `UPDATE visit_work_assignments SET version=version+1 WHERE id=$1
      AND version=$2 AND ended_at IS NULL`,
          [v.recordId, v.recordVersion]
        )
      ).rowCount
    )
  }
  async record(tx: Tx, v: FlowVisit, actor: FlowActor, action: Parameters<FlowStore['record']>[3]) {
    const db = this.resolve(tx)
    const complete = action !== 'DISCHARGE'
    const discharge = action !== 'COMPLETE_RECORD'
    changed(
      (
        await db.query(
          `WITH recorded AS (SELECT clock_timestamp() AS at)
      UPDATE treatment_courses c SET
        record_completed_at=CASE WHEN $4 THEN recorded.at ELSE c.record_completed_at END,
        record_completed_by=CASE WHEN $4 THEN $2 ELSE c.record_completed_by END,
        discharge_recorded_at=CASE WHEN $5 THEN recorded.at ELSE c.discharge_recorded_at END,
        discharge_recorded_by=CASE WHEN $5 THEN $2 ELSE c.discharge_recorded_by END,
        version=version+1
      FROM recorded WHERE id=$1
      AND status='COMPLETED' AND version=$3 AND closure_decision=$6 AND discharge_recorded_at IS NULL
      AND (SELECT d.revision FROM course_closure_documents d WHERE d.course_id=c.id
           ORDER BY d.revision DESC LIMIT 1) IS NOT DISTINCT FROM $7::integer
      AND (record_completed_at IS NULL)=$4
      AND NOT EXISTS(SELECT FROM course_execution_reviews r WHERE r.course_id=c.id AND r.reviewed_at IS NULL)
      AND NOT EXISTS(SELECT FROM course_record_queries q WHERE q.course_id=c.id AND q.replied_at IS NULL)
      AND NOT EXISTS (
        SELECT 1 FROM visits v WHERE v.course_id=c.id AND v.status NOT IN ('COMPLETED','INTERRUPTED','LEFT_WAITING'))`,
          [v.courseId, actor.accountId, v.courseVersion, complete, discharge, v.decision, v.closure?.revision ?? null]
        )
      ).rowCount
    )
    changed(
      (
        await db.query(
          `UPDATE visit_work_assignments SET version=version+1,status=$1,
      ended_at=CASE WHEN $1='DONE' THEN clock_timestamp() END WHERE id=$2 AND recipient_id=$3 AND version=$4 AND ended_at IS NULL`,
          [discharge ? 'DONE' : 'IN_PROGRESS', v.recordId, actor.accountId, v.recordVersion]
        )
      ).rowCount
    )
  }
  async earlierExchanges(tx: Tx, actor: FlowActor, v: FlowVisit) {
    if (
      !v.query ||
      v.recipient !== actor.accountId ||
      !(v.dedicatedRecords ? actor.position === 'RECORDS' : actor.position === 'DOCTOR' && actor.mayCompleteRecord)
    )
      return []
    // Recheck the live assignment, including its version, when reading previous replies.
    const rows = await this.resolve(tx).query<RecordExchange>(
      `SELECT q.id,q.reason,q.reply,
      floor(extract(epoch FROM q.requested_at)*1000)::float8 AS "requestedAt",
      floor(extract(epoch FROM q.replied_at)*1000)::float8 AS "repliedAt"
      FROM course_record_queries q JOIN visit_work_assignments a ON a.visit_id=q.visit_id
      WHERE q.visit_id=$1 AND q.course_id=$2 AND q.id<>$3 AND q.replied_at IS NOT NULL
        AND NOT EXISTS(SELECT FROM visit_work_assignments done WHERE done.visit_id=q.visit_id
          AND done.position='RECORDS' AND done.status='DONE' AND done.ended_at>=q.requested_at)
        AND a.position='RECORDS' AND a.id=$4 AND a.recipient_id=$5 AND a.version=$6 AND a.ended_at IS NULL
      ORDER BY q.requested_at DESC,q.id`,
      [v.visitId, v.courseId, v.query.id, v.recordId, actor.accountId, v.recordVersion]
    )
    return rows.rows
  }
  async followUp(tx: Tx, actor: FlowActor) {
    const rows = await this.resolve(tx).query<{
      visitId: string
      patientCode: string
      patientName: string
      status: string
      measured: boolean
    }>(
      `SELECT v.id AS "visitId",v.bp_measured_at IS NOT NULL AS measured,
      p.internal_code AS "patientCode",p.display_name AS "patientName",CASE WHEN c.status='COMPLETED' OR EXISTS(SELECT FROM course_record_queries q
          WHERE q.visit_id=v.id AND q.signer_id=$2 AND q.replied_at IS NULL) THEN 'DETAIL_REQUESTED'
        WHEN v.status='QUEUED_FOR_BED' AND v.bp_review_required AND v.bp_reviewed_at IS NULL THEN 'SCREENING_REVIEW'
        WHEN v.status='QUEUED_FOR_BED' THEN 'DAY_LIMIT_REVIEW'
        WHEN $1='TECHNICIAN' AND t.status='IN_PROGRESS' THEN 'OLD_CLEANUP'
        WHEN t.status='IN_PROGRESS' AND $4 AND EXISTS(
          SELECT FROM treatment_session_steps st WHERE st.session_id=t.id AND st.status='PAUSED') THEN 'PAUSED'
        WHEN t.status='IN_PROGRESS' THEN 'TREATMENT_REVIEW' ELSE t.status END AS status
      FROM visits v JOIN patients p ON v.patient_id=p.id
      JOIN treatment_courses c ON c.id=v.course_id LEFT JOIN treatment_sessions t ON t.visit_id=v.id AND t.status<>'CANCELLED'
      JOIN treatment_orders o ON o.visit_id=v.id WHERE NOT v.is_retroactive_backfill AND
      (($1='DOCTOR' AND o.confirmed_by_user_id=$2 AND v.status='QUEUED_FOR_BED' AND
        ((v.bp_review_required AND v.bp_reviewed_at IS NULL)
        OR (SELECT count(DISTINCT prior.id) FROM visits prior JOIN treatment_sessions done ON done.visit_id=prior.id
          WHERE prior.patient_id=p.id AND prior.id<>v.id AND (done.actual_started_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date=
          (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)>=COALESCE((SELECT max(total) FROM patient_day_limits
            WHERE patient_id=p.id AND treatment_day=(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date),1)))
      OR ($1='DOCTOR' AND o.confirmed_by_user_id=$2 AND v.status IN ('COMPLETED','INTERRUPTED') AND c.status='ACTIVE'
        AND t.status IN ('COMPLETED','INTERRUPTED') AND NOT EXISTS(SELECT 1 FROM visits n WHERE n.course_id=c.id
          AND n.status<>'LEFT_WAITING' AND (n.arrived_at,n.id)>(v.arrived_at,v.id)))
      OR ($1='DOCTOR' AND (
        EXISTS(SELECT 1 FROM course_record_queries q WHERE q.visit_id=v.id AND q.signer_id=$2 AND q.replied_at IS NULL)
        OR ($5 AND o.confirmed_by_user_id=$2 AND v.status='IN_TREATMENT' AND t.status='IN_PROGRESS')
        OR ($4 AND o.confirmed_by_user_id=$2 AND t.status='IN_PROGRESS' AND
          EXISTS(SELECT 1 FROM treatment_session_steps s WHERE s.session_id=t.id AND s.status='PAUSED'))))
      OR ($1='TECHNICIAN' AND $6 AND t.status IN ('IN_PROGRESS','AWAITING_CLEANUP') AND EXISTS (
          SELECT FROM resource_reservations r WHERE r.session_id=t.id AND r.resource_kind='BED'
          AND r.resource_id<>t.bed_id AND r.reservation_phase='ACTUAL' AND r.status='ACTIVE'
          AND r.cleanup_employee_id=$3 AND r.cleanup_confirmed_at IS NULL))
        OR ($1='TECHNICIAN' AND t.status='AWAITING_CLEANUP' AND $3::uuid=COALESCE((
        SELECT assigned_employee_id FROM treatment_session_steps WHERE session_id=t.id AND actual_started_at IS NOT NULL
        AND step_kind<>'MACHINE_RUN' ORDER BY actual_started_at DESC,sequence_no DESC LIMIT 1),
        CASE WHEN t.actual_started_at IS NULL THEN t.primary_employee_id END)))
      ORDER BY v.arrived_at ASC`,
      [
        actor.position,
        actor.accountId,
        actor.employeeId,
        actor.mayApproveResume,
        !!actor.employeeId && (!actor.actions || actor.actions.includes('SIGN_ORDER')),
        !actor.actions || actor.actions.includes('CLEAN')
      ]
    )
    return rows.rows
  }
  async resolveScreening(tx: Tx, visitId: string, version: number, account: string) {
    const result = await this.resolve(tx).query(
      `
      UPDATE visits SET bp_reviewed_by=$3,bp_reviewed_at=clock_timestamp(),version=version+1,updated_at=clock_timestamp()
      WHERE id=$1 AND version=$2 AND bp_review_required AND bp_reviewed_at IS NULL
        AND status IN ('WAITING_INITIAL_EXAM','IN_INITIAL_EXAM','PENDING_ORDER_DETAILS','QUEUED_FOR_BED')`,
      [visitId, version, account]
    )
    return result.rowCount === 1
  }
  async markWrongPatient(tx: Tx, actor: string, visitId: string, version: number) {
    const saved = await this.resolve(tx).query(
      `
      UPDATE visits v SET status='LEFT_WAITING',cancel_or_stop_reason='WRONG_PATIENT_AT_RECEPTION',
        version=version+1,updated_at=clock_timestamp()
      WHERE v.id=$1 AND v.version=$2 AND v.checked_in_by_user_id=$3 AND NOT v.is_retroactive_backfill
        AND v.status IN ('WAITING_INITIAL_EXAM','PENDING_ORDER_DETAILS','PENDING_EXTERNAL')
        AND v.bp_measured_at IS NULL AND v.patient_diagnosis_id IS NULL
        AND NOT EXISTS(SELECT 1 FROM initial_examinations x WHERE x.visit_id=v.id)
        AND NOT EXISTS(SELECT 1 FROM visit_work_assignments a WHERE a.visit_id=v.id)
        AND NOT EXISTS(SELECT 1 FROM treatment_orders o WHERE o.visit_id=v.id)
        AND NOT EXISTS(SELECT 1 FROM treatment_sessions t WHERE t.visit_id=v.id)`,
      [visitId, version, actor]
    )
    return saved.rowCount === 1
  }
  async today(tx: Tx, day: string, { filter, offset }: TodayQuery) {
    const result = await this.resolve(tx).query(
      `
      WITH today AS MATERIALIZED (
        SELECT v.id,v.patient_id,v.status,v.version,v.arrived_at,v.bp_measured_at IS NOT NULL AS measured,
          CASE WHEN status IN ('COMPLETED','INTERRUPTED') THEN 'COMPLETED'
            WHEN status='LEFT_WAITING' THEN CASE WHEN cancel_or_stop_reason='SHIFT_CAPACITY_DEFERRED'
              AND NOT EXISTS(SELECT 1 FROM visits n WHERE n.deferred_from_visit_id=v.id)
              AND NOT EXISTS(SELECT 1 FROM visits n WHERE n.course_id=v.course_id
                AND n.arrived_at>v.arrived_at AND NOT n.is_retroactive_backfill)
              THEN 'RETURNING' ELSE 'LEFT' END
            ELSE 'OPEN' END AS bucket
        FROM visits v WHERE NOT v.is_retroactive_backfill
          AND v.cancel_or_stop_reason IS DISTINCT FROM 'WRONG_PATIENT_AT_RECEPTION'
          AND v.arrived_at>=($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
          AND v.arrived_at<(($1::date+1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
      ), page AS (
        SELECT * FROM today WHERE $2='ALL' OR bucket=$2 ORDER BY arrived_at DESC,id LIMIT 50 OFFSET $3
      )
      SELECT (SELECT coalesce(jsonb_object_agg(bucket,n),'{}') FROM
        (SELECT bucket,count(*) AS n FROM today GROUP BY bucket) c) AS counts,
        totals.present,totals.patients,
        (SELECT coalesce(jsonb_agg(jsonb_build_object('visitId',v.id,'version',v.version,'status',v.status,
          'bucket',v.bucket,'measured',v.measured,'patientId',p.id,'internalCode',p.internal_code,
          'displayName',p.display_name,'arrivedAt',extract(epoch FROM v.arrived_at)*1000)
          ORDER BY v.arrived_at DESC,v.id),'[]')
          FROM page v JOIN patients p ON p.id=v.patient_id) AS items
      FROM (SELECT count(*) FILTER (WHERE bucket='OPEN' AND status<>'TEMPORARILY_ABSENT')::int AS present,
        count(DISTINCT patient_id)::int AS patients FROM today) totals`,
      [day, filter, offset]
    )
    return { ...result.rows[0], day, offset }
  }
}
