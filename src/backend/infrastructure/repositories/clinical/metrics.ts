import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type {
  AttendanceFact,
  ClinicalMetrics,
  ClinicalMetricsReader,
  ReportPeriod,
  SessionMetric,
  VisitMetric,
  WorkSpan
} from '../../../application/contracts/reporting.js'

const ms = (field: string) => 'floor(extract(epoch FROM ' + field + ')*1000)::float8'
interface Fact extends SessionMetric {
  history: boolean
  execution: string
  methodId: string
  methodEnd: number | null
  methodComplete: boolean
  stepEnd: number | null
  due: number | null
  segments: { kind: string; employeeId?: string; start: number; end: number | null }[]
}

// Select whole sessions first. A method can span multiple employees, steps and calendar dates.
export class PgClinicalMetrics implements ClinicalMetricsReader<Tx> {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async read(tx: Tx, w: ReportPeriod, windowKey: string | null = null): Promise<ClinicalMetrics> {
    const db = this.resolve(tx)
    const period = [new Date(w.from), new Date(w.to)]
    const facts = await db.query<Fact>(
      `
      WITH source AS (
        SELECT t.id,t.dispatch_source='RETROACTIVE' OR v.is_retroactive_backfill AS history,
          coalesce((t.dispatch_explanation#>>'{execution,correctedEnd}')::float8,${ms('t.actual_treatment_end_at')}) AS "end",
          t.treatment_outcome AS outcome,coalesce(o.service_package_id::text,'UNKNOWN') AS "packageId",
          st.procedure_execution_id AS execution,st.procedure_version_id AS "methodId",st.status,
          ${ms('upper(st.planned_range)')} AS due,
          coalesce((t.dispatch_explanation->'execution'->'stepEnds'->>st.id::text)::float8,
            ${ms('st.actual_ended_at')}) AS "stepEnd",
          coalesce((SELECT jsonb_agg(jsonb_build_object('kind',seg->>'kind','employeeId',eff->>'employeeId',
            'start',eff->'start','end',eff->'end'))
            FROM jsonb_array_elements(st.effective_segments) seg
            CROSS JOIN LATERAL (SELECT coalesce(t.dispatch_explanation->'execution'->'effective'->(seg->>'id'),seg) AS eff) part
            WHERE seg->>'kind' IN ('DIRECT','MACHINE_RUN')), '[]'::jsonb) AS segments
        FROM treatment_sessions t JOIN visits v ON v.id=t.visit_id JOIN treatment_orders o ON o.id=t.order_id
        JOIN treatment_session_steps st ON st.session_id=t.id
        WHERE t.status NOT IN ('CANCELLED','RESERVED') AND
          ((t.actual_started_at<$2 AND (t.actual_treatment_end_at IS NULL OR t.actual_treatment_end_at>=$1))
           OR (t.actual_started_at IS NULL AND t.treatment_outcome='INTERRUPTED_PRESERVED'
               AND t.actual_treatment_end_at>=$1 AND t.actual_treatment_end_at<$2)
           OR t.dispatch_explanation->'execution'?'effective')
      )
      SELECT *,bool_and(status='COMPLETED') OVER (PARTITION BY id) AS complete,
        bool_and(status='COMPLETED') OVER (PARTITION BY execution) AS "methodComplete",
        max("stepEnd") OVER (PARTITION BY execution) AS "methodEnd" FROM source`,
      period
    )
    const beds = await db.query<WorkSpan & { session: string }>(
      `
      SELECT session_id AS session,resource_id AS id,${ms('lower(occupied_range)')} AS start,
        ${ms('coalesce(bed_vacated_at,upper(occupied_range))')} AS "end" FROM resource_reservations
      WHERE reservation_phase='ACTUAL' AND resource_kind='BED' AND occupied_range && tstzrange($1,$2,'[)')`,
      period
    )
    const bySession = new Map<string, WorkSpan[]>()
    for (const b of beds.rows) {
      const intervals = bySession.get(b.session) ?? []
      intervals.push(b)
      bySession.set(b.session, intervals)
    }
    // Read visits directly: an exam, multiple referrals and parallel procedures must not multiply arrivals.
    // A snapshot of an older schema (before 062) has no measurement column.
    const attendance = await db.query<AttendanceFact>(
      `
      SELECT v.id AS visit, v.patient_id AS patient, ${ms('v.arrived_at')} AS arrived,
        CASE WHEN v.intake_window_snapshot->>'windowKey'=$4 OR EXISTS (
          SELECT 1 FROM treatment_sessions t WHERE t.visit_id=v.id AND t.status IN ('RESERVED','IN_PROGRESS','AWAITING_CLEANUP')
        ) THEN v.status END AS state,
        ${ms('v.queued_for_bed_at')} AS queued, CASE WHEN v.status='QUEUED_FOR_BED'
          THEN (to_jsonb(v)->>'bp_measured_at') IS NOT NULL ELSE false END AS measured
      FROM visits v WHERE NOT v.is_retroactive_backfill AND v.arrived_at<=$3
        AND v.cancel_or_stop_reason IS DISTINCT FROM 'WRONG_PATIENT_AT_RECEPTION'
        AND ((v.arrived_at>=$1 AND v.arrived_at<$2) OR v.status IN ('WAITING_INITIAL_EXAM','PENDING_EXTERNAL',
          'PENDING_ORDER_DETAILS','TEMPORARILY_ABSENT','QUEUED_FOR_BED','ALLOCATED'))`,
      [...period, new Date(w.asOf), windowKey]
    )
    const result: ClinicalMetrics = {
      attendance: attendance.rows,
      actual: { sessions: [], methods: [] },
      history: { sessions: [], methods: [] },
      steps: [],
      bedWork: [],
      direct: [],
      exams: [],
      cleaning: [],
      waitingForCleaner: [],
      visits: []
    }
    const sessions = new Set<string>(),
      executions = new Set<string>()
    for (const f of facts.rows) {
      const source = f.history ? result.history : result.actual
      if (!sessions.has(f.id)) {
        source.sessions.push({ id: f.id, end: f.end, outcome: f.outcome, packageId: f.packageId, complete: f.complete })
        sessions.add(f.id)
      }
      if (!executions.has(f.execution)) {
        source.methods.push({
          execution: f.execution,
          end: f.methodEnd,
          methodId: f.methodId,
          completed: f.methodComplete
        })
        executions.add(f.execution)
      }
      if (f.history) continue
      if (f.due !== null) result.steps.push({ session: f.id, end: f.stepEnd, due: f.due })
      for (const p of f.segments) {
        if (p.kind === 'DIRECT' && p.employeeId) result.direct.push({ id: p.employeeId, start: p.start, end: p.end })
        for (const b of bySession.get(f.id) ?? []) {
          const start = Math.max(b.start, p.start)
          const end = b.end === null ? p.end : p.end === null ? b.end : Math.min(b.end, p.end)
          if (end === null || start < end) result.bedWork.push({ id: b.id, start, end })
        }
      }
    }
    // Range subtraction excludes every pause, including a pause still open at the snapshot.
    const cleanup = await db.query<WorkSpan & { waiting: boolean }>(
      `
      WITH turns AS (
        SELECT resource_id AS id,bed_vacated_at AS vacated,cleanup_started_at AS started,
          cleanup_confirmed_at AS finished,cleanup_pauses AS pauses
        FROM resource_reservations WHERE reservation_phase='ACTUAL' AND resource_kind='BED'
          AND bed_vacated_at<$2 AND (cleanup_confirmed_at IS NULL OR cleanup_confirmed_at>=$1)
      )
      SELECT id,true AS waiting,${ms('vacated')} AS start,${ms('started')} AS "end" FROM turns
      UNION ALL
      SELECT id,false,${ms('lower(part)')},${ms('upper(part)')} FROM turns
        CROSS JOIN LATERAL unnest(tstzmultirange(tstzrange(started,finished,'[)'))-pauses) part
      WHERE started IS NOT NULL`,
      period
    )
    for (const { waiting, ...span } of cleanup.rows) (waiting ? result.waitingForCleaner : result.cleaning).push(span)
    result.exams = (
      await db.query<WorkSpan>(
        `
      SELECT examiner_employee_id AS id,${ms('actual_started_at')} AS start,${ms('actual_completed_at')} AS "end"
      FROM initial_examinations WHERE actual_started_at<$2 AND (actual_completed_at IS NULL OR actual_completed_at>=$1)
        AND status IN ('IN_PROGRESS','COMPLETED')`,
        period
      )
    ).rows
    result.visits = (
      await db.query<VisitMetric>(
        `
      SELECT v.id AS visit,${ms('v.queued_for_bed_at')} AS queued,${ms('t.actual_started_at')} AS started,
        e.actual_completed_at IS NOT NULL AS examined,v.status='LEFT_WAITING' AS "left",
        coalesce(v.cancel_or_stop_reason='SHIFT_CAPACITY_DEFERRED',false) AS deferred
      FROM visits v LEFT JOIN treatment_sessions t ON t.visit_id=v.id AND t.status<>'CANCELLED'
      LEFT JOIN initial_examinations e ON e.visit_id=v.id
      WHERE NOT v.is_retroactive_backfill AND v.arrived_at<$2
        AND (t.actual_started_at>=$1 OR (t.actual_started_at IS NULL AND
          (v.status NOT IN ('LEFT_WAITING','INTERRUPTED','COMPLETED') OR v.updated_at>=$1)))`,
        period
      )
    ).rows
    return result
  }
}
