import { queueReview } from './record-reviews.js'
import type { ServiceCapture } from '../../../application/contracts/reporting.js'
import type { PoolClient } from 'pg'
import type { ClosedPart, ExecutionStore, RecordOfCare, Range } from '../../../application/ports/clinical/execution.js'
import type { BedSegment, Step } from '../../../domain/clinical/execution.js'
import type { Hold } from '../../../domain/scheduling/model.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'

const ms = (expr: string) => 'floor(extract(epoch FROM ' + expr + ')*1000)::float8'
const time = (n: number | null) => (n === null ? null : new Date(n))
const changed = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b)

export class PgExecution implements ExecutionStore {
  constructor(
    private readonly resolve: (tx: Tx) => PoolClient,
    private readonly capture?: ServiceCapture<Tx>
  ) {}
  queueRecordReview(tx: Tx, change: Parameters<ExecutionStore['queueRecordReview']>[1]) {
    return queueReview(this.resolve(tx), change)
  }
  async deadlines(tx: Tx) {
    const rows = (
      await this.resolve(tx).query<{ id: string; deadline: number; seen: string[] }>(`
      SELECT st.id,${ms('st.actual_started_at + (upper(st.planned_range) - lower(st.planned_range))')} AS deadline,
        coalesce(t.dispatch_explanation->'execution'->'acknowledged','[]') AS seen
      FROM treatment_session_steps st JOIN treatment_sessions t ON t.id=st.session_id
      WHERE t.status='IN_PROGRESS' AND st.status IN ('IN_PROGRESS','PAUSED') AND st.actual_started_at IS NOT NULL`)
    ).rows
    return rows
      .map((r) => ({ alarm: r.id + '/' + r.deadline, deadline: r.deadline, seen: r.seen }))
      .filter((r) => !r.seen.includes(r.alarm))
  }
  async closed(tx: Tx, term: string) {
    return (
      await this.resolve(tx).query<ClosedPart>(
        `
      SELECT t.id,t.version,v.id AS visit,t.bed_id AS bed,p.internal_code AS code,p.display_name AS name,
        st.id AS "stepId",st.method_snapshot->>'name' AS method,seg->>'kind' AS kind,seg->>'id' AS "segmentId",
        (applied->>'start')::float8 AS start,(applied->>'end')::float8 AS "end",applied->>'employeeId' AS "employeeId"
      FROM treatment_sessions t JOIN visits v ON v.id=t.visit_id JOIN patients p ON p.id=v.patient_id
      JOIN treatment_session_steps st ON st.session_id=t.id
      CROSS JOIN LATERAL jsonb_array_elements(st.effective_segments) seg
      CROSS JOIN LATERAL (SELECT COALESCE(t.dispatch_explanation->'execution'->'effective'->(seg->>'id'),seg) AS applied) current_part
      WHERE t.status IN ('COMPLETED','INTERRUPTED') AND t.dispatch_source<>'RETROACTIVE'
        AND seg->>'kind' IN ('DIRECT','MONITOR') AND seg->>'end' IS NOT NULL AND seg ? 'employeeId'
        AND (strpos(lower(p.internal_code),lower($1))>0 OR strpos(lower(p.display_name),lower($1))>0)
      ORDER BY t.cleanup_confirmed_at DESC,t.id,st.sequence_no,start LIMIT 60`,
        [term]
      )
    ).rows
  }
  async load(tx: Tx, id: string, lock: boolean) {
    const db = this.resolve(tx)
    // Patient -> course -> visit -> order -> session -> steps -> actual and planned holds.
    if (lock) {
      const link = (
        await db.query(
          `SELECT v.patient_id,v.course_id,v.id,t.order_id FROM treatment_sessions t
        JOIN visits v ON v.id=t.visit_id WHERE t.id=$1 AND t.dispatch_source<>'RETROACTIVE'`,
          [id]
        )
      ).rows[0]
      check(link, 'STALE_REVISION')
      await db.query('SELECT id FROM patients WHERE id=$1 FOR UPDATE', [link.patient_id])
      await db.query('SELECT id FROM treatment_courses WHERE id=$1 FOR UPDATE', [link.course_id])
      await db.query('SELECT id FROM visits WHERE id=$1 FOR UPDATE', [link.id])
      await db.query('SELECT id FROM treatment_orders WHERE id=$1 FOR UPDATE', [link.order_id])
    }
    const suffix = lock ? ' FOR UPDATE' : ''
    const session = (
      await db.query<RecordOfCare>(
        `SELECT t.id,t.status,t.version,t.visit_id AS visit,
      t.bed_id AS bed,t.primary_employee_id AS "primary",t.treatment_outcome AS outcome,
      t.order_id AS "order",(t.dispatch_explanation->>'orderVersion')::int AS "orderVersion",
      t.dispatch_explanation ? 'pendingReview' AS review,coalesce(t.dispatch_explanation->'execution','{}') AS notes,
      t.dispatch_explanation->'pendingReview' AS "pendingReview",
      ${ms('t.actual_started_at')} AS start,${ms('t.actual_treatment_end_at')} AS "end",
      v.patient_id AS patient,v.course_id AS course,v.intake_window_snapshot->>'windowKey' AS "window",
      v.counted_in_course AS counted,${ms('v.course_counted_at')} AS "countedAt"
      FROM treatment_sessions t JOIN visits v ON v.id=t.visit_id
      WHERE t.id=$1 AND t.status<>'CANCELLED' AND t.dispatch_source<>'RETROACTIVE'` + (lock ? ' FOR UPDATE OF t' : ''),
        [id]
      )
    ).rows[0]
    check(session, 'STALE_REVISION')
    session.steps = (
      await db.query<Step>(
        `SELECT id,order_item_id AS item,procedure_execution_id AS execution,
      procedure_id AS procedure,procedure_version_id AS "versionId",step_kind AS kind,status,
      COALESCE(assigned_employee_id,monitor_employee_id) AS employee,machine_id AS machine,
      method_snapshot->>'device' AS device,method_snapshot->>'name' AS name,
      (method_snapshot->>'cycleStartedAt')::float8 AS "cycleStart",
      coalesce(method_snapshot->'steps' @> '[{"stepKind":"CLOSEOUT","allowCloseoutHandoff":true}]',false) AS "allowHandoff",
      ${ms('lower(planned_range)')} AS planned,${ms('upper(planned_range)')} AS due,
      ${ms('actual_started_at')} AS start,${ms('actual_ended_at')} AS "end",
      effective_segments AS segments,confirmed_by_user_id AS confirmer
      FROM treatment_session_steps WHERE session_id=$1 ORDER BY sequence_no` + suffix,
        [id]
      )
    ).rows
    session.ranges = (
      await db.query<Range>(
        `SELECT id,resource_id AS resource,resource_kind AS kind,
      reservation_phase AS phase,session_step_id AS step,portable_move_id AS move,status='RELEASED' AS released,
      ${ms('lower(occupied_range)')} AS start,${ms('upper(occupied_range)')} AS "end",${ms('work_ended_at')} AS "workEnd"
      FROM resource_reservations WHERE session_id=$1 ORDER BY id` + suffix,
        [id]
      )
    ).rows
    session.beds = (
      await db.query<BedSegment>(
        `SELECT id,resource_id AS bed,${ms('lower(occupied_range)')} AS held,
      ${ms('bed_contact_at')} AS contact,${ms('bed_vacated_at')} AS vacated,${ms('cleanup_started_at')} AS cleaning,
      cleanup_min_minutes AS minimum,cleanup_employee_id AS cleaner,${ms('cleanup_confirmed_at')} AS confirmed,
      coalesce((SELECT sum(extract(epoch FROM upper(r)-lower(r))*1000) FROM unnest(cleanup_pauses) r
        WHERE NOT upper_inf(r)),0)::float8 AS "pausedMs",
      (SELECT ${ms('lower(p)')} FROM unnest(cleanup_pauses) p WHERE upper_inf(p)) AS "pausedAt"
      FROM resource_reservations WHERE session_id=$1 AND resource_kind='BED' AND reservation_phase='ACTUAL'
      ORDER BY lower(occupied_range),id`,
        [id]
      )
    ).rows
    return session
  }

  async history(tx: Tx, exclude: string, from: number) {
    // Include closed holds when checking a late entry. Preserve physical buffers and include corrected performers.
    return (
      await this.resolve(tx).query<Hold>(
        `SELECT resource_kind AS kind,resource_id AS id,
      reservation_phase AS phase,coalesce(session_step_id,id)::text AS "stepId",
      ${ms('lower(occupied_range)')} AS start,${ms('upper(occupied_range)')} AS "end"
      FROM resource_reservations WHERE session_id IS DISTINCT FROM $1 AND reservation_phase='ACTUAL'
        AND status='RELEASED' AND NOT upper_inf(occupied_range) AND upper(occupied_range)>$2
      UNION ALL
      SELECT CASE WHEN part->>'kind'='MONITOR' THEN 'MONITOR' ELSE 'STAFF_DIRECT' END,
        (applied->>'employeeId')::uuid,'ACTUAL',s.id::text,
        (applied->>'start')::float8,(applied->>'end')::float8
      FROM treatment_session_steps s JOIN treatment_sessions t ON t.id=s.session_id
      CROSS JOIN LATERAL jsonb_array_elements(s.effective_segments) part
      CROSS JOIN LATERAL (SELECT COALESCE(t.dispatch_explanation->'execution'->'effective'->(part->>'id'),part) AS applied) current_part
      WHERE s.session_id<>$1 AND (part->>'kind'='MONITOR' OR (part->>'kind'='DIRECT' AND applied<>part))
        AND (applied->>'end')::float8>$3`,
        [exclude, new Date(from), from]
      )
    ).rows
  }

  async save(tx: Tx, before: RecordOfCare, t: RecordOfCare, actor: string, now: number, reason: string) {
    const db = this.resolve(tx)
    const stamp = new Date(now)
    for (const s of t.steps) {
      const old = before.steps.find((x) => x.id === s.id)
      if (!old) {
        const method = {
          procedureId: s.procedure,
          name: s.name,
          versionId: s.versionId,
          device: s.device,
          steps: [{ stepKind: 'CLOSEOUT', allowCloseoutHandoff: s.allowHandoff }]
        }
        await db.query(
          `INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,
          procedure_execution_id,order_item_id,method_snapshot,sequence_no,step_kind,assigned_employee_id,
          monitor_employee_id,machine_id,planned_range)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,tstzrange($13,$14,'[)'))`,
          [
            s.id,
            t.id,
            s.procedure,
            s.versionId,
            s.execution,
            s.item,
            method,
            t.steps.indexOf(s) + 1,
            s.kind,
            s.kind === 'MACHINE_RUN' ? null : s.employee,
            s.kind === 'MACHINE_RUN' ? s.employee : null,
            s.machine,
            time(s.planned),
            time(s.due)
          ]
        )
        continue
      }
      if (!changed(old, s)) continue
      await db.query(
        `UPDATE treatment_session_steps SET status=$2,actual_started_at=$3,actual_ended_at=$4,
        confirmed_by_user_id=$5,effective_segments=$6,assigned_employee_id=$7,monitor_employee_id=$8,machine_id=$9,
        method_snapshot=CASE WHEN $10::bigint IS NULL THEN method_snapshot
          ELSE jsonb_set(method_snapshot,'{cycleStartedAt}',to_jsonb($10::bigint)) END WHERE id=$1`,
        [
          s.id,
          s.status,
          time(s.start),
          time(s.end),
          s.confirmer,
          JSON.stringify(s.segments),
          s.kind === 'MACHINE_RUN' ? null : s.employee,
          s.kind === 'MACHINE_RUN' ? s.employee : null,
          s.machine,
          s.cycleStart
        ]
      )
    }
    for (const h of t.ranges) {
      const old = before.ranges.find((x) => x.id === h.id)
      if (!old) {
        await db.query(
          `INSERT INTO resource_reservations
          (id,session_id,session_step_id,portable_move_id,resource_kind,resource_id,reservation_phase,occupied_range)
          VALUES ($1,$2,$3,$4,$5,$6,$9,tstzrange($7,$8,'[)'))`,
          [h.id, t.id, h.step, h.move, h.kind, h.resource, time(h.start), time(h.end), h.phase]
        )
      } else if (changed(old, h)) {
        if (h.phase === 'PLANNED')
          await db.query("UPDATE resource_reservations SET status='RELEASED' WHERE id=$1", [h.id])
        else
          await db.query(
            `UPDATE resource_reservations SET occupied_range=tstzrange(lower(occupied_range),$2,'[)'),
          work_ended_at=$3,status=$4 WHERE id=$1`,
            [h.id, time(h.end), time(h.workEnd), h.released ? 'RELEASED' : 'ACTIVE']
          )
      }
    }
    for (const b of t.beds) {
      const old = before.beds.find((x) => x.id === b.id)
      if (!changed(old, b)) continue
      await db.query(
        `UPDATE resource_reservations SET bed_contact_at=$2,bed_vacated_at=$3,cleanup_started_at=$4,
        cleanup_employee_id=$5,cleanup_min_minutes=$6,cleanup_confirmed_at=$7,cleanup_confirmed_by=$8,
        status=CASE WHEN $7::timestamptz IS NULL THEN status ELSE 'RELEASED' END,
        occupied_range=CASE WHEN $7 IS NULL THEN occupied_range ELSE tstzrange(lower(occupied_range),$9,'[)') END,
        cleanup_pauses=CASE WHEN $10::timestamptz IS NOT NULL AND $11::timestamptz IS NULL THEN
          cleanup_pauses-tstzmultirange(tstzrange($12::timestamptz,NULL,'[)'))
          WHEN $11 IS NOT NULL AND $10 IS NULL THEN cleanup_pauses+tstzmultirange(tstzrange($11,NULL,'[)'))
          ELSE cleanup_pauses END WHERE id=$1`,
        [
          b.id,
          time(b.contact),
          time(b.vacated),
          time(b.cleaning),
          b.cleaner,
          b.minimum,
          time(b.confirmed),
          b.confirmed === null ? null : actor,
          stamp,
          time(old?.pausedAt ?? null),
          time(b.pausedAt),
          time(old?.pausedAt == null ? null : old.pausedAt + b.pausedMs - old.pausedMs)
        ]
      )
    }
    const final = t.beds.find((b) => b.bed === t.bed && b.confirmed !== null)
    const closed = t.status === 'COMPLETED' || t.status === 'INTERRUPTED'
    const saved = await db.query(
      `UPDATE treatment_sessions SET status=$2,actual_started_at=$3,actual_treatment_end_at=$4,
      treatment_outcome=$5,bed_id=$6,version=version+1,updated_at=$7,
      dispatch_explanation=jsonb_set(jsonb_set(CASE WHEN $8 THEN dispatch_explanation ELSE dispatch_explanation-'pendingReview' END,
        '{execution}',$9::jsonb),'{orderVersion}',to_jsonb($13::int)),
      planned_bed_release_at=coalesce($15,planned_bed_release_at),
      planned_treatment_end_at=coalesce($14,planned_treatment_end_at),cleanup_confirmed_at=coalesce(cleanup_confirmed_at,$10),
      cleanup_confirmed_by=coalesce(cleanup_confirmed_by,$11)
      WHERE id=$1 AND version=$12`,
      [
        t.id,
        t.status,
        time(t.start),
        time(t.end),
        t.outcome,
        t.bed,
        stamp,
        t.review,
        t.notes,
        closed ? time(final?.confirmed ?? null) : null,
        closed ? actor : null,
        before.version,
        t.orderVersion,
        time(t.plannedEnd ?? null),
        time(t.plannedRelease ?? null)
      ]
    )
    check(saved.rowCount === 1, 'STALE_REVISION')
    const newlyDone = t.steps
      .filter((s) => s.status === 'COMPLETED' && before.steps.find((old) => old.id === s.id)?.status !== 'COMPLETED')
      .map((s) => s.execution)
    if (newlyDone.length) await this.capture?.(tx, { kind: 'PROCEDURE', sessionId: t.id, ids: newlyDone })
    const revised = t.steps
      .filter(
        (s) =>
          s.status === 'COMPLETED' &&
          s.segments.some(
            (seg) => JSON.stringify(t.notes.effective?.[seg.id]) !== JSON.stringify(before.notes.effective?.[seg.id])
          )
      )
      .map((s) => s.execution)
    if (revised.length) await this.capture?.(tx, { kind: 'REVISE', sessionId: t.id, ids: revised })
    if (before.status !== t.status) {
      const visit = await db.query(
        `UPDATE visits SET version=version+1,updated_at=$3,status=$2,
        counted_in_course=$4,course_counted_at=$5,cancel_or_stop_reason=coalesce($6,cancel_or_stop_reason)
        WHERE id=$1 AND status IN ('ALLOCATED','IN_TREATMENT') AND course_counted_at IS NULL`,
        [
          t.visit,
          closed ? t.status : 'IN_TREATMENT',
          stamp,
          t.counted,
          time(t.countedAt),
          t.outcome?.startsWith('INTERRUPTED') && !before.outcome ? reason : null
        ]
      )
      check(visit.rowCount === 1, 'STALE_REVISION')
      if (t.countedAt !== null) {
        const increment = await db.query(
          `UPDATE treatment_courses SET completed_sessions=completed_sessions+1,
          version=version+1,last_primary_employee_id=$2 WHERE id=$1 AND status='ACTIVE'`,
          [t.course, t.primary]
        )
        check(increment.rowCount === 1, 'STALE_REVISION')
      }
    }
  }
}
