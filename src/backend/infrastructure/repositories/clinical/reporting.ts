import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type {
  DischargeFilter,
  DischargeRow,
  CourseOverrun,
  DailyFilter,
  ExecutionParticipant,
  OverrunFilter,
  TreatmentExecutionReader
} from '../../../application/contracts/reporting.js'

const dischargeScope = `WHERE c.record_completed_at IS NOT NULL AND c.status='COMPLETED'
        AND ($3='ALL' OR (c.discharge_recorded_at IS NOT NULL)=($3='DISCHARGED'))
        AND ($4::uuid IS NULL OR c.id=$4)
        AND coalesce(c.discharge_recorded_at,c.record_completed_at)>=($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
        AND coalesce(c.discharge_recorded_at,c.record_completed_at)<(($2::date+1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')`

// Candidate sessions only. Aggregate all related steps before applying the final day and employee filter.
// Corrections can move the only finishing step across midnight without touching actual_ended_at.
const dailySessions = `AND t.id IN (
    SELECT session_id FROM treatment_session_steps
    WHERE actual_ended_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
      AND actual_ended_at < (($1::date+1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
    UNION ALL
    SELECT x.id FROM treatment_sessions x
    WHERE x.dispatch_explanation->'execution' ? 'stepEnds'
      AND EXISTS (
        SELECT FROM jsonb_each_text(x.dispatch_explanation->'execution'->'stepEnds') e
        WHERE e.value::float8 >= extract(epoch FROM ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))*1000
          AND e.value::float8 < extract(epoch FROM (($1::date+1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))*1000
      )
  )`

export class PgTreatmentExecutionReader implements TreatmentExecutionReader<Tx> {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async overruns(tx: Tx, q: OverrunFilter) {
    return (
      await this.resolve(tx).query<CourseOverrun>(
        `
      SELECT c.id AS "courseId",c.course_no AS "courseNo",c.status,p.id AS "patientId",
        p.internal_code AS "patientCode",p.display_name AS "patientName",
        c.completed_sessions AS "completedSessions",c.total_sessions AS "totalSessions",
        c.completed_sessions-c.total_sessions AS excess
      FROM treatment_courses c JOIN patients p ON p.id=c.patient_id
      WHERE c.completed_sessions>c.total_sessions
        AND ($1::uuid IS NULL OR p.id=$1) AND ($2::uuid IS NULL OR c.id=$2)
        AND ($3::text IS NULL OR c.status=$3) AND ($4::uuid IS NULL OR c.id>$4)
        AND ($6::text IS NULL OR strpos(lower(p.internal_code),lower($6))>0 OR strpos(lower(p.display_name),lower($6))>0)
        AND ($7::int IS NULL OR c.course_no=$7)
      ORDER BY c.id LIMIT $5`,
        [q.patientId, q.courseId, q.status, q.after, q.limit + 1, q.patient, q.courseNo]
      )
    ).rows
  }

  async ongoing(tx: Tx, q: DailyFilter) {
    const result = await this.resolve(tx).query<{ count: number }>(
      `
      SELECT count(*)::int AS count FROM (
        SELECT s.procedure_execution_id FROM treatment_session_steps s
        JOIN treatment_sessions t ON t.id=s.session_id WHERE t.status='IN_PROGRESS'
          AND ($2::uuid IS NULL OR s.procedure_id=$2)
        GROUP BY s.procedure_execution_id
        HAVING bool_or(s.status IN ('PLANNED','PAUSED','IN_PROGRESS'))
          AND min(s.actual_started_at)<(($1::date+1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
          AND $1::date<=(clock_timestamp() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
          AND ($3::uuid IS NULL OR bool_or(s.effective_segments @> jsonb_build_array(jsonb_build_object('employeeId',$3::text))))
      ) active`,
      [q.date, q.procedureId, q.employeeId]
    )
    return result.rows[0]!.count
  }

  async dischargeActivity(tx: Tx, q: DischargeFilter) {
    // The summary skips patient, diagnosis and staff lookups. Same scope as the paginated list.
    return (
      await this.resolve(tx).query<{ at: number; waiting: number; discharged: number }>(
        `SELECT extract(epoch FROM date_trunc('hour',coalesce(c.discharge_recorded_at,c.record_completed_at),
          'Asia/Ho_Chi_Minh'))::float8 * 1000 AS at,
        count(*) FILTER (WHERE c.discharge_recorded_at IS NULL)::int AS waiting,
        count(c.discharge_recorded_at)::int AS discharged
      FROM treatment_courses c ${dischargeScope}
      GROUP BY 1`,
        [q.from, q.to, q.status, q.courseId]
      )
    ).rows
  }

  async discharges(tx: Tx, q: DischargeFilter, limit: number, offset: number) {
    return (
      await this.resolve(tx).query<DischargeRow>(
        `
      SELECT c.id AS "courseId",c.course_no AS "courseNo",p.internal_code AS "patientCode",
        p.display_name AS "patientName",p.birth_year AS "birthYear",c.completed_sessions AS completed,c.total_sessions AS total,
        (c.started_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS admitted,
        (c.record_completed_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS checked,
        (c.discharge_recorded_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS discharged,
        to_char(c.record_completed_at AT TIME ZONE 'Asia/Ho_Chi_Minh','HH24:MI:SS') AS "checkedTime",
        to_char(c.discharge_recorded_at AT TIME ZONE 'Asia/Ho_Chi_Minh','HH24:MI:SS') AS "dischargedTime",
        checker.display_name AS "checkedBy",confirmer.display_name AS "recordedBy",doctor.full_name AS doctor,
        nullif(concat_ws(' · ',d.info->>'code',d.info->>'name'),'') AS diagnosis,
        ARRAY(SELECT DISTINCT trim(concat_ws(' · ',x->>'code',x->>'name'))
          FROM jsonb_array_elements(CASE WHEN jsonb_typeof(d.info->'secondary')='array'
            THEN d.info->'secondary' ELSE '[]' END) x WHERE x->>'code' IS NOT NULL OR x->>'name' IS NOT NULL) AS secondary
      FROM (
        SELECT c.id,c.patient_id,c.course_no,c.completed_sessions,c.total_sessions,c.started_at,
               c.record_completed_at,c.discharge_recorded_at,c.record_completed_by,c.discharge_recorded_by
        FROM treatment_courses c ${dischargeScope}
        ORDER BY coalesce(c.discharge_recorded_at,c.record_completed_at) DESC,c.id LIMIT $5 OFFSET $6
      ) c JOIN patients p ON p.id=c.patient_id
      LEFT JOIN users checker ON checker.id=c.record_completed_by
      LEFT JOIN users confirmer ON confirmer.id=c.discharge_recorded_by
      LEFT JOIN LATERAL (
        SELECT v.diagnosis_snapshot AS info,pd.confirmed_by_employee_id AS clinician
        FROM visits v LEFT JOIN patient_diagnoses pd ON pd.id=v.patient_diagnosis_id AND pd.patient_id=v.patient_id
        WHERE v.course_id=c.id AND v.patient_id=c.patient_id AND v.diagnosis_snapshot IS NOT NULL
          AND v.status IN ('COMPLETED','INTERRUPTED')
        ORDER BY v.arrived_at DESC,v.id DESC LIMIT 1
      ) d ON true LEFT JOIN employees doctor ON doctor.id=d.clinician
      ORDER BY coalesce(c.discharge_recorded_at,c.record_completed_at) DESC,c.id`,
        [q.from, q.to, q.status, q.courseId, limit, offset]
      )
    ).rows
  }

  // Select a whole method by its effective end BEFORE filtering employees. A
  // monitor may have left on the previous day. Ongoing methods have no final day.
  async participants(tx: Tx, q: DailyFilter, maxRows: number, courseIds?: string[]) {
    return this.readParticipants(tx, q, maxRows + 1, courseIds)
  }
  async forVisits(tx: Tx, visitIds: string[]) {
    if (!visitIds.length) return []
    return this.readParticipants(tx, undefined, null, undefined, visitIds)
  }
  private async readParticipants(
    tx: Tx,
    q: DailyFilter | undefined,
    limit: number | null,
    courseIds?: string[],
    visitIds?: string[]
  ) {
    return (
      await this.resolve(tx).query<ExecutionParticipant>(
        `
      WITH steps AS (
        SELECT st.session_id,st.procedure_execution_id,st.procedure_id,st.procedure_version_id,
          st.step_kind,st.status,st.effective_segments,st.historical_participants,
          t.dispatch_explanation->'execution'->'effective' AS edits,
          floor(extract(epoch FROM st.actual_started_at)*1000)::float8 AS started,
          coalesce((t.dispatch_explanation->'execution'->'stepEnds'->>st.id::text)::float8,
            floor(extract(epoch FROM st.actual_ended_at)*1000)::float8) AS ended
        FROM treatment_session_steps st JOIN treatment_sessions t ON t.id=st.session_id
        WHERE t.status NOT IN ('CANCELLED','RESERVED') AND ($2::uuid IS NULL OR st.procedure_id=$2)
          AND ($5::uuid[] IS NULL OR t.visit_id IN (SELECT id FROM visits WHERE course_id=ANY($5)))
          AND ($6::uuid[] IS NULL OR t.visit_id=ANY($6))
          ${q && !courseIds && !visitIds ? dailySessions : ''}
      ), methods AS (
        SELECT session_id,procedure_execution_id,max(ended) AS finished,bool_or(status<>'COMPLETED') AS interrupted
        FROM steps GROUP BY session_id,procedure_execution_id
        HAVING bool_and(status IN ('COMPLETED','INTERRUPTED','SKIPPED'))
          AND ($5::uuid[] IS NOT NULL OR $6::uuid[] IS NOT NULL OR (to_timestamp(max(ended)/1000) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date=$1::date)
      ), parts AS (
        SELECT s.session_id,s.procedure_execution_id,s.procedure_id,s.procedure_version_id,
          m.finished,m.interrupted,s.step_kind='HISTORICAL' AS history,
          (current_part->>'employeeId')::uuid AS employee,
          jsonb_build_object('role',role,'direct',direct,'start',current_part->'start','end',current_part->'end') AS part
        FROM methods m JOIN steps s USING (session_id,procedure_execution_id)
        CROSS JOIN LATERAL (
          SELECT coalesce(s.edits->(seg->>'id'),seg) AS current_part,
            CASE WHEN seg->>'kind'='MONITOR' THEN 'MONITOR' ELSE s.step_kind END AS role,
            seg->>'kind'='DIRECT' AS direct
          FROM jsonb_array_elements(s.effective_segments) seg
          WHERE s.step_kind<>'HISTORICAL' AND seg->>'kind' IN ('DIRECT','MONITOR')
          UNION ALL
          SELECT person||jsonb_build_object('start',s.started,'end',s.ended),person->>'role',false
          FROM jsonb_array_elements(s.historical_participants) person WHERE s.step_kind='HISTORICAL'
        ) participation
        WHERE s.status IN ('COMPLETED','INTERRUPTED')
      ), selected AS (
        SELECT session_id,procedure_execution_id FROM parts
        GROUP BY session_id,procedure_execution_id HAVING $3::uuid IS NULL OR bool_or(employee=$3)
        ORDER BY session_id,procedure_execution_id LIMIT $4
      ), people AS (
        SELECT session_id,procedure_execution_id,procedure_id,procedure_version_id,employee,
          finished,interrupted,history,jsonb_agg(part) AS parts
        FROM parts JOIN selected USING(session_id,procedure_execution_id)
        GROUP BY session_id,procedure_execution_id,procedure_id,procedure_version_id,employee,finished,interrupted,history
      )
      SELECT a.session_id AS "sessionId",a.procedure_execution_id AS "procedureExecutionId",
        v.course_id AS "courseId",v.id AS "visitId",
        a.finished AS "finishedAt",a.procedure_id AS "procedureId",a.procedure_version_id AS "versionId",a.employee AS "employeeId",
        a.parts,a.history AS "isBackfill",CASE WHEN a.interrupted THEN 'INTERRUPTED' ELSE 'COMPLETED' END AS "executionStatus",
        p.internal_code AS "patientCode",p.display_name AS "patientName",
        coalesce(v.diagnosis_snapshot->>'code','') AS "diagnosisCode",coalesce(v.diagnosis_snapshot->>'name','') AS "diagnosisName"
      FROM people a JOIN treatment_sessions t ON t.id=a.session_id JOIN visits v ON v.id=t.visit_id
        JOIN patients p ON p.id=v.patient_id ORDER BY a.procedure_execution_id,a.employee`,
        [q?.date, q?.procedureId, q?.employeeId, limit, courseIds, visitIds]
      )
    ).rows
  }
}
