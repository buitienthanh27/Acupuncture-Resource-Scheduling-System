import type {PoolClient} from 'pg'
import type {TransactionContext as Tx} from '../../../domain/shared/transaction-context.js'
import type {CourseOverrun,DailyFilter,ExecutionParticipant,OverrunFilter,TreatmentExecutionReader} from '../../../application/contracts/reporting.js'

export class PgTreatmentExecutionReader implements TreatmentExecutionReader<Tx> {
  constructor(private readonly resolve:(tx:Tx)=>PoolClient){}
  async overruns(tx:Tx,q:OverrunFilter){
    return (await this.resolve(tx).query<CourseOverrun>(`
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
      ORDER BY c.id LIMIT $5`,[q.patientId,q.courseId,q.status,q.after,q.limit+1,q.patient,q.courseNo])).rows
  }

  async ongoing(tx:Tx,q:DailyFilter){
    const result=await this.resolve(tx).query<{count:number}>(`
      SELECT count(*)::int AS count FROM (
        SELECT s.procedure_execution_id FROM treatment_session_steps s
        JOIN treatment_sessions t ON t.id=s.session_id WHERE t.status='IN_PROGRESS'
          AND ($2::uuid IS NULL OR s.procedure_id=$2)
        GROUP BY s.procedure_execution_id
        HAVING bool_or(s.status IN ('PLANNED','PAUSED','IN_PROGRESS'))
          AND min(s.actual_started_at)<(($1::date+1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
          AND $1::date<=(clock_timestamp() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
          AND ($3::uuid IS NULL OR bool_or(s.effective_segments @> jsonb_build_array(jsonb_build_object('employeeId',$3::text))))
      ) active`,[q.date,q.procedureId,q.employeeId])
    return result.rows[0]!.count
  }

  // Select a whole method by its effective end BEFORE filtering employees. A
  // monitor may have left on the previous day. Ongoing methods have no final day.
  async participants(tx:Tx,q:DailyFilter,maxRows:number){
    return (await this.resolve(tx).query<ExecutionParticipant>(`
      WITH steps AS (
        SELECT st.session_id,st.procedure_execution_id,st.procedure_id,st.procedure_version_id,
          st.step_kind,st.status,st.effective_segments,st.historical_participants,
          t.dispatch_explanation->'execution'->'effective' AS edits,
          floor(extract(epoch FROM st.actual_started_at)*1000)::float8 AS started,
          coalesce((t.dispatch_explanation->'execution'->'stepEnds'->>st.id::text)::float8,
            floor(extract(epoch FROM st.actual_ended_at)*1000)::float8) AS ended
        FROM treatment_session_steps st JOIN treatment_sessions t ON t.id=st.session_id
        WHERE t.status NOT IN ('CANCELLED','RESERVED') AND ($2::uuid IS NULL OR st.procedure_id=$2)
      ), methods AS (
        SELECT session_id,procedure_execution_id,bool_or(status<>'COMPLETED') AS interrupted
        FROM steps GROUP BY session_id,procedure_execution_id
        HAVING bool_and(status IN ('COMPLETED','INTERRUPTED','SKIPPED'))
          AND (to_timestamp(max(ended)/1000) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date=$1::date
      ), parts AS (
        SELECT s.session_id,s.procedure_execution_id,s.procedure_id,s.procedure_version_id,
          m.interrupted,s.step_kind='HISTORICAL' AS history,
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
      ), people AS (
        SELECT session_id,procedure_execution_id,procedure_id,procedure_version_id,employee,
          interrupted,history,jsonb_agg(part) AS parts
        FROM parts WHERE ($3::uuid IS NULL OR employee=$3)
        GROUP BY session_id,procedure_execution_id,procedure_id,procedure_version_id,employee,interrupted,history
        ORDER BY procedure_execution_id,employee LIMIT $4
      )
      SELECT a.session_id AS "sessionId",a.procedure_execution_id AS "procedureExecutionId",
        a.procedure_id AS "procedureId",a.procedure_version_id AS "versionId",a.employee AS "employeeId",
        a.parts,a.history AS "isBackfill",CASE WHEN a.interrupted THEN 'INTERRUPTED' ELSE 'COMPLETED' END AS "executionStatus",
        p.internal_code AS "patientCode",p.display_name AS "patientName",
        coalesce(v.diagnosis_snapshot->>'code','') AS "diagnosisCode",coalesce(v.diagnosis_snapshot->>'name','') AS "diagnosisName"
      FROM people a JOIN treatment_sessions t ON t.id=a.session_id JOIN visits v ON v.id=t.visit_id
        JOIN patients p ON p.id=v.patient_id ORDER BY a.procedure_execution_id,a.employee`,
      [q.date,q.procedureId,q.employeeId,maxRows+1])).rows
  }
}
