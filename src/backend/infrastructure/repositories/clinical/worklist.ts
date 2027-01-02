import { withVisitSummary } from './visit-summary.js'
import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { WorkFilter, WorkViewer } from '../../../application/contracts/worklist.js'
import type { Candidate, WorklistReader } from '../../../application/ports/clinical/worklist.js'

// All branches produce the same narrow projection. Scope in SQL, including detail reads.
// No raw snapshots, phone, diagnosis, price, internal notes or other participants.
const patient = `v.id AS "visitId",p.internal_code AS "patientCode",p.display_name AS "patientName",
  v.version AS "visitVersion",v.bp_measured_at IS NOT NULL AS measured,v.arrived_at AS arrival`
const fromVisits = `FROM visits v JOIN patients p ON p.id=v.patient_id`
const visit = `SELECT v.id,'VISIT' AS kind,${patient},v.status,v.version,NULL::uuid AS assignee,
  NULL::text AS phase,'{}'::text[] AS services,false AS reminder,false AS unconfirmed
  ${fromVisits} WHERE NOT v.is_retroactive_backfill AND v.status IN ('WAITING_INITIAL_EXAM','IN_INITIAL_EXAM',
    'PENDING_EXTERNAL','PENDING_ORDER_DETAILS','QUEUED_FOR_BED','TEMPORARILY_ABSENT','ALLOCATED','IN_TREATMENT')`

const exam = `SELECT e.id,'EXAM' AS kind,${patient},e.status,e.version,e.examiner_employee_id AS assignee,
  NULL::text AS phase,NULL::text AS "recordReview",'{}'::text[] AS services,false AS reminder,false AS "closedCourse"
  ${fromVisits} JOIN initial_examinations e ON e.visit_id=v.id
  WHERE e.examiner_employee_id=$3 AND NOT v.is_retroactive_backfill AND
  ((e.status='WAITING' AND v.status='WAITING_INITIAL_EXAM') OR
   (e.status='IN_PROGRESS' AND v.status='IN_INITIAL_EXAM') OR
   (e.status='COMPLETED' AND v.status='PENDING_ORDER_DETAILS'))`

// W5 keeps clinical processing at the doctor desk. In RECORDS, return the
// assigned delivery without the doctor's review, backlog or clinical summary.
const delivery = `SELECT a.id,'RECORD' AS kind,${patient},
  a.status,a.version,a.recipient_id AS assignee,NULL::text AS phase,'DELIVERY' AS "recordReview",
  '{}'::text[] AS services,false AS reminder,false AS "closedCourse"
  ${fromVisits} JOIN visit_work_assignments a ON a.visit_id=v.id
  WHERE a.recipient_id=$3 AND a.position='RECORDS' AND a.ended_at IS NULL AND NOT v.is_retroactive_backfill
    AND NOT (SELECT dedicated_record_desk FROM clinic_operational_state WHERE id=1)`

const referral = (
  doctor: boolean
) => `SELECT a.id,CASE WHEN a.position='GUIDE' THEN 'GUIDANCE' ELSE 'RECORD' END AS kind,
  ${patient},a.status,a.version,a.recipient_id AS assignee,NULL::text AS phase,
  CASE WHEN a.position='RECORDS' THEN
    COALESCE((SELECT 'EXECUTION_REVIEW' WHERE EXISTS(SELECT FROM course_execution_reviews r
      WHERE r.course_id=v.course_id AND r.visit_id=v.id AND r.reviewed_at IS NULL)),
    (SELECT CASE WHEN d.request_reason IS NOT NULL THEN 'PAPER_WAITING'
      WHEN d.revision>1 AND d.reviewed_at IS NULL THEN 'PAPER_REVIEW' END FROM course_closure_documents d
      WHERE d.course_id=v.course_id ORDER BY d.revision DESC LIMIT 1),
    CASE WHEN EXISTS(SELECT FROM treatment_courses c WHERE c.id=v.course_id AND c.record_completed_at IS NOT NULL)
      THEN 'VERIFIED' ELSE (SELECT CASE WHEN q.replied_at IS NULL THEN 'WAITING' ELSE 'ANSWERED' END
        FROM course_record_queries q WHERE q.visit_id=v.id AND q.course_id=v.course_id
          AND NOT EXISTS(SELECT FROM visit_work_assignments done WHERE done.visit_id=v.id
            AND done.position='RECORDS' AND done.status='DONE' AND done.ended_at>=q.requested_at)
        ORDER BY q.requested_at DESC,q.id LIMIT 1)
    END)
  END AS "recordReview",
  CASE WHEN a.position='GUIDE' THEN ARRAY(
    SELECT pv.display_name FROM treatment_orders o
    CROSS JOIN LATERAL jsonb_array_elements(o.ordered_items) WITH ORDINALITY item(data,n)
    JOIN procedure_versions pv ON pv.id::text=item.data->>'procedureVersionId'
      AND pv.procedure_id::text=item.data->>'procedureId'
    WHERE o.visit_id=v.id ORDER BY item.n
  ) ELSE '{}'::text[] END AS services,false AS reminder,
  (a.position='RECORDS' AND EXISTS(SELECT FROM treatment_courses c WHERE c.id=v.course_id
    AND c.status='COMPLETED' AND NULLIF(btrim(c.closure_decision),'') IS NOT NULL)) AS "closedCourse"
  ${fromVisits} JOIN visit_work_assignments a ON a.visit_id=v.id
  WHERE ${doctor ? "a.recipient_id=$4 AND a.position='RECORDS'" : 'a.recipient_id=$3 AND a.position=$4'}
    AND (a.position='GUIDE' OR (SELECT dedicated_record_desk FROM clinic_operational_state WHERE id=1)=${doctor ? 'false' : 'true'})
    AND a.ended_at IS NULL AND NOT v.is_retroactive_backfill
    AND (a.position='RECORDS' OR v.status IN ('QUEUED_FOR_BED','ALLOCATED','IN_TREATMENT'))`

const performer = "CASE WHEN st.step_kind='MACHINE_RUN' THEN st.monitor_employee_id ELSE st.assigned_employee_id END"
const phase = `SELECT st.id,'PHASE' AS kind,${patient},st.status,t.version,${performer} AS assignee,
  st.step_kind AS phase,ARRAY[pv.display_name] AS services,
  (t.status='IN_PROGRESS' AND st.status IN ('IN_PROGRESS','PAUSED')
    AND due.at IS NOT NULL AND due.at<=statement_timestamp()
    AND NOT (coalesce(t.dispatch_explanation->'execution'->'acknowledged','[]'::jsonb)
      ? (st.id::text||'/'||floor(extract(epoch FROM due.at)*1000)::bigint::text))) AS reminder,
  (t.status='IN_PROGRESS' AND st.status IN ('IN_PROGRESS','PAUSED') AND due.at<=statement_timestamp()) AS unconfirmed
  ${fromVisits} JOIN treatment_sessions t ON t.visit_id=v.id JOIN treatment_session_steps st ON st.session_id=t.id
  JOIN procedure_versions pv ON pv.id=st.procedure_version_id AND pv.procedure_id=st.procedure_id
  CROSS JOIN LATERAL (SELECT st.actual_started_at+(upper(st.planned_range)-lower(st.planned_range)) AS at) due
  WHERE NOT v.is_retroactive_backfill AND t.dispatch_source<>'RETROACTIVE'
    AND v.status IN ('ALLOCATED','IN_TREATMENT') AND t.status IN ('RESERVED','IN_PROGRESS')
    AND st.status IN ('PLANNED','IN_PROGRESS','PAUSED') AND st.step_kind<>'HISTORICAL'`

export class PgWorklist implements WorklistReader {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async read(tx: Tx, viewer: WorkViewer, filter: WorkFilter) {
    const args: (string | boolean | null)[] = [filter.id ?? null, !!filter.reminders]
    if (viewer.position === 'DOCTOR' || viewer.position === 'TECHNICIAN') args.push(viewer.employeeId)
    if (viewer.position === 'GUIDE' || viewer.position === 'RECORDS') args.push(viewer.accountId, viewer.position)
    const records =
      viewer.position === 'DOCTOR' &&
      viewer.mayCompleteRecord &&
      (!viewer.actions || viewer.actions.includes('READ_DETAIL'))
    if (records) args.push(viewer.accountId)
    const canDeliver =
      viewer.position === 'RECORDS' &&
      !filter.summary &&
      (!viewer.actions || viewer.actions.includes('READ_DETAIL')) &&
      viewer.delivery?.some((k) => k === 'PERIOD_LIST' || (k.startsWith('ENTRY_') && k.endsWith('_READ')))
    const scope = {
      RECEPTION: visit,
      DISPATCH: visit + ' UNION ALL SELECT * FROM (' + phase + ') pending WHERE reminder',
      DOCTOR: records ? exam + ' UNION ALL ' + referral(true) : exam,
      TECHNICIAN: phase + ' AND (' + performer + ')=$3',
      GUIDE: referral(false),
      RECORDS: referral(false) + (canDeliver ? ' UNION ALL ' + delivery : '')
    }[viewer.position]
    const sql = `SELECT * FROM (${scope}) work
      WHERE ($1::uuid IS NULL OR id=$1) AND (NOT $2::boolean OR reminder)
      ORDER BY arrival,"visitId",id`
    const query = filter.id && filter.summary ? withVisitSummary(sql, viewer) : sql
    return (await this.resolve(tx).query<Candidate>(query, args)).rows
  }
}
