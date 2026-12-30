import type { PoolClient } from 'pg'
import type { ClinicalReader, LiveSession, Waiting } from '../../../application/ports/clinical/scheduling.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { Hold } from '../../../domain/scheduling/model.js'

const ms = (column: string) => 'floor(extract(epoch FROM ' + column + ')*1000)::float8'
// A handoff changes staff occupancy, never the start of the patient's machine timer.
const monitorStart = `coalesce((SELECT (seg->>'start')::float8 FROM jsonb_array_elements(st.effective_segments) seg
  WHERE seg->>'kind'='MONITOR' AND seg->>'end' IS NULL AND seg->>'employeeId'=st.monitor_employee_id::text
  LIMIT 1),${ms('st.actual_started_at')})`

export class PgClinicalReader implements ClinicalReader {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  // Public read side for the catalog. Called on the caller's transaction, after
  // locking the employee/machine for duty changes and new examinations.
  async responsibilities(tx: Tx, employee: string) {
    const { rows } = await this.resolve(tx).query<{
      owner: string
      kind: string
      actual: boolean
      start: number
      end: number | null
      plannedExamId: string | null
    }>(
      `
      SELECT coalesce(r.session_id,r.initial_exam_id) AS owner,r.resource_kind AS kind,
        r.reservation_phase='ACTUAL' AS actual,${ms('lower(r.occupied_range)')} AS start,${ms('upper(r.occupied_range)')} AS "end",
        CASE WHEN r.reservation_phase='PLANNED' THEN r.initial_exam_id END AS "plannedExamId"
      FROM resource_reservations r LEFT JOIN treatment_session_steps st ON st.id=r.session_step_id
      WHERE r.resource_kind='STAFF_DIRECT' AND r.resource_id=$1 AND r.status='ACTIVE'
        AND (r.reservation_phase='ACTUAL' OR st.id IS NULL OR st.status='PLANNED')
        AND (upper_inf(r.occupied_range) OR upper(r.occupied_range)>statement_timestamp())
      UNION ALL
      SELECT st.session_id,'MONITOR',st.status<>'PLANNED',
        CASE WHEN st.status='PLANNED' THEN ${ms('lower(st.planned_range)')} ELSE ${monitorStart} END,
        CASE WHEN st.status='PLANNED' THEN ${ms('upper(st.planned_range)')} END,NULL
      FROM treatment_session_steps st JOIN treatment_sessions t ON t.id=st.session_id
      WHERE st.monitor_employee_id=$1 AND st.step_kind='MACHINE_RUN' AND t.status IN ('RESERVED','IN_PROGRESS')
        AND (st.status IN ('IN_PROGRESS','PAUSED') OR (st.status='PLANNED' AND upper(st.planned_range)>statement_timestamp()))
      ORDER BY start,owner,kind`,
      [employee]
    )
    // A finite transition buffer blocks scheduling but has no work to hand over.
    const actual = rows.filter((r) => r.actual && r.end === null)
    return {
      actual: new Set(actual.map((r) => r.owner)).size,
      monitors: actual.filter((r) => r.kind === 'MONITOR').length,
      plannedIds: [...new Set(rows.filter((r) => !r.actual).map((r) => r.owner))],
      busy: rows.map(({ kind, start, end, plannedExamId }) => ({ kind, start, end, plannedExamId }))
    }
  }

  async machineOccupied(tx: Tx, machine: string) {
    return (
      await this.resolve(tx).query<{ busy: boolean }>(
        `SELECT EXISTS(SELECT FROM resource_reservations
      WHERE resource_kind='MACHINE' AND resource_id=$1 AND status='ACTIVE'
      AND (upper_inf(occupied_range) OR upper(occupied_range)>statement_timestamp())) AS busy`,
        [machine]
      )
    ).rows[0]!.busy
  }

  async affectedOrders(tx: Tx, kind: string, code: string) {
    const { rows } = await this.resolve(tx).query<{ id: string }>(
      `SELECT o.id FROM treatment_orders o
      JOIN visits v ON v.id=o.visit_id WHERE v.status IN ('QUEUED_FOR_BED','TEMPORARILY_ABSENT','ALLOCATED','IN_TREATMENT')
      AND ($1='policies' OR ($1='packages' AND o.package_snapshot->>'code'=$2)
        OR ($1='diagnosis-codes' AND v.diagnosis_snapshot->>'code'=$2)
        OR ($1='procedures' AND EXISTS(SELECT FROM jsonb_array_elements(o.ordered_items) i
          WHERE i->'method'->>'code'=$2))) ORDER BY o.id`,
      [kind, code]
    )
    return rows.map((r) => r.id)
  }

  async reviewAt(tx: Tx) {
    return (
      await this.resolve(tx).query<{ due: number | null }>(`
      SELECT ceil(extract(epoch FROM min(upper(st.planned_range)))*1000)::float8 AS due
      FROM treatment_sessions t JOIN treatment_session_steps st ON st.session_id=t.id
      WHERE t.status='IN_PROGRESS' AND st.status IN ('IN_PROGRESS','PAUSED')
        AND NOT t.dispatch_explanation ? 'pendingReview'`)
    ).rows[0]!.due
  }
  async active(tx: Tx) {
    return (
      await this.resolve(tx).query<LiveSession>(`
      SELECT t.id,t.visit_id AS visit,t.bed_id AS bed,t.version,t.dispatch_source AS source,t.status,t.dispatch_explanation ? 'pendingReview' AS review,
        ${ms('t.planned_start_at')} AS start,${ms('t.planned_treatment_end_at')} AS finish,
        t.primary_employee_id AS "primary",ARRAY(
          SELECT DISTINCT person FROM (
            SELECT COALESCE(st.assigned_employee_id,st.monitor_employee_id) AS person
            FROM treatment_session_steps st WHERE st.session_id=t.id
            UNION SELECT r.resource_id FROM resource_reservations r WHERE r.session_id=t.id
              AND r.resource_kind='STAFF_DIRECT' AND r.status='ACTIVE'
          ) participants WHERE person IS NOT NULL ORDER BY person
        ) AS employees,EXISTS(SELECT FROM resource_reservations r WHERE r.session_id=t.id
          AND r.resource_kind='BED' AND r.bed_contact_at IS NOT NULL) AS contact
      FROM treatment_sessions t WHERE t.status IN ('RESERVED','IN_PROGRESS','AWAITING_CLEANUP')
        OR EXISTS(SELECT FROM resource_reservations r WHERE r.session_id=t.id AND r.resource_kind='BED'
          AND r.status='ACTIVE' AND r.reservation_phase='ACTUAL' AND r.bed_contact_at IS NOT NULL)
      ORDER BY t.id`)
    ).rows
  }
  async holds(tx: Tx, asOf: number, omitSession?: string) {
    return (
      await this.resolve(tx).query<Hold>(
        `
      SELECT resource_kind AS kind, resource_id AS id, reservation_phase AS phase,
        COALESCE(session_step_id, initial_exam_id, id)::text AS "stepId",
        ${ms('lower(occupied_range)')} AS start, ${ms('upper(occupied_range)')} AS "end",
        initial_exam_id IS NOT NULL AND resource_kind='STAFF_DIRECT' AS examination,
        reservation_phase='PLANNED' AND session_step_id IS NULL AND EXISTS (
          SELECT 1 FROM treatment_sessions t WHERE t.id=r.session_id
          AND (t.dispatch_explanation #> '{execution,remainderHold,rangeIds}') ? r.id::text
        ) AS transfer
      FROM resource_reservations r WHERE ($2::uuid IS NULL OR session_id IS DISTINCT FROM $2::uuid) AND status='ACTIVE' AND occupied_range && tstzrange($1,NULL,'[)')
      UNION ALL
      SELECT 'MONITOR', monitor_employee_id, CASE WHEN status='PLANNED' THEN 'PLANNED' ELSE 'ACTUAL' END, id::text,
        CASE WHEN status='PLANNED' THEN ${ms('lower(planned_range)')} ELSE ${monitorStart} END,
        CASE WHEN status='PLANNED' THEN ${ms('upper(planned_range)')} ELSE NULL END, false, false
      FROM treatment_session_steps st WHERE session_id IS DISTINCT FROM $2::uuid AND step_kind='MACHINE_RUN' AND monitor_employee_id IS NOT NULL AND
        (status IN ('IN_PROGRESS','PAUSED') OR (status='PLANNED' AND upper(planned_range)>$1 AND EXISTS (
          SELECT FROM treatment_sessions t WHERE t.id=st.session_id AND t.status IN ('RESERVED','IN_PROGRESS'))))
      ORDER BY kind,id,start,"stepId"`,
        [new Date(asOf), omitSession ?? null]
      )
    ).rows
  }

  async waiting(tx: Tx, key: string, allocated?: string) {
    return (
      await this.resolve(tx).query<Waiting>(
        `
      SELECT jsonb_build_object('id',v.id,'patientId',v.patient_id,'courseId',v.course_id,
        'version',v.version,'state',v.status,'arrivedAt',${ms('v.arrived_at')},'queuedAt',${ms('v.queued_for_bed_at')},
        'windowKey',v.intake_window_snapshot->>'windowKey','bypassCount',v.bypass_count,
        'deferredFrom',v.deferred_from_visit_id,'exitReason',v.cancel_or_stop_reason) AS visit,
        jsonb_build_object('id',c.id,'patientId',c.patient_id,'version',c.version,'status',c.status,
          'total',c.total_sessions,'completed',c.completed_sessions,'packageId',c.default_package_id) AS course,
        ${ms('v.wait_review_at')} AS "waitUntil",p.history_review_required OR p.status<>'ACTIVE' AS review,
        previous.primary_id AS "previousPrimary", history.staff AS prior
      FROM visits v JOIN treatment_courses c ON c.id=v.course_id JOIN patients p ON p.id=v.patient_id
      LEFT JOIN LATERAL (
        SELECT COALESCE((t.dispatch_explanation->'execution'->>'correctedPrimary')::uuid,t.primary_employee_id) AS primary_id FROM treatment_sessions t JOIN visits old ON old.id=t.visit_id
        WHERE old.patient_id=v.patient_id AND t.status='COMPLETED' AND t.actual_treatment_end_at IS NOT NULL
        ORDER BY COALESCE((t.dispatch_explanation->'execution'->>'correctedEnd')::float8,
          extract(epoch FROM t.actual_treatment_end_at)*1000) DESC,t.id LIMIT 1
      ) previous ON true
      LEFT JOIN LATERAL (
        SELECT ARRAY(SELECT DISTINCT emp FROM treatment_sessions t JOIN visits old ON old.id=t.visit_id
          JOIN treatment_session_steps st ON st.session_id=t.id
          CROSS JOIN LATERAL (
            SELECT st.assigned_employee_id AS emp WHERE st.effective_segments='[]'::jsonb
            UNION SELECT st.monitor_employee_id WHERE st.effective_segments='[]'::jsonb
            UNION SELECT COALESCE(t.dispatch_explanation->'execution'->'effective'->(segment->>'id')->>'employeeId',
              segment->>'employeeId')::uuid FROM jsonb_array_elements(st.effective_segments) segment
              WHERE segment->>'kind' IN ('DIRECT','MONITOR') AND segment->>'end' IS NOT NULL
            UNION SELECT (participant->>'employeeId')::uuid
              FROM jsonb_array_elements(st.historical_participants) participant
          ) people
          WHERE old.patient_id=v.patient_id AND st.status='COMPLETED' AND st.actual_ended_at IS NOT NULL
            AND t.status IN ('COMPLETED','INTERRUPTED') AND emp IS NOT NULL ORDER BY emp) AS staff
      ) history ON true
      WHERE (($2::uuid IS NOT NULL AND v.id=$2 AND v.status='ALLOCATED')
        OR ($2 IS NULL AND v.status IN ('WAITING_INITIAL_EXAM','IN_INITIAL_EXAM','PENDING_EXTERNAL','PENDING_ORDER_DETAILS','QUEUED_FOR_BED')))
        AND v.intake_window_snapshot->>'windowKey'=$1 ORDER BY v.queued_for_bed_at,v.id`,
        [key, allocated ?? null]
      )
    ).rows
  }
}
