import { randomUUID } from 'node:crypto'
import type { PoolClient } from 'pg'
import type { AllocationPort, Assignment, Waiting } from '../../../application/ports/clinical/scheduling.js'
import { claims } from '../../../domain/scheduling/availability.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'

export class PgAllocation implements AllocationPort {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async lockOverdue(tx: Tx, now: number) {
    const c = this.resolve(tx)
    const sessions = await c.query<{ id: string; bed: string }>(
      `
      SELECT id,bed_id AS bed FROM treatment_sessions t
      WHERE t.status='IN_PROGRESS' AND NOT t.dispatch_explanation ? 'pendingReview' AND EXISTS(
        SELECT FROM treatment_session_steps st WHERE st.session_id=t.id AND st.status IN ('IN_PROGRESS','PAUSED')
          AND upper(st.planned_range)<=$1) ORDER BY id FOR UPDATE`,
      [new Date(now)]
    )
    const affected = []
    for (const { id, bed } of sessions.rows) {
      const steps = (
        await c.query<{ id: string; employee: string | null; machine: string | null; due: boolean; pending: boolean }>(
          `
        SELECT id,coalesce(assigned_employee_id,monitor_employee_id) AS employee,machine_id AS machine,
          status IN ('IN_PROGRESS','PAUSED') AND upper(planned_range)<=$2 AS due,status='PLANNED' AS pending
        FROM treatment_session_steps WHERE session_id=$1 ORDER BY sequence_no FOR UPDATE`,
          [id, new Date(now)]
        )
      ).rows
      if (!steps.some((step) => step.due)) continue
      await c.query(
        "SELECT id FROM resource_reservations WHERE session_id=$1 AND status='ACTIVE' ORDER BY id FOR UPDATE",
        [id]
      )
      affected.push({
        session: id,
        bed,
        employees: steps.flatMap((x) => (x.employee ? [x.employee] : [])),
        machines: steps.flatMap((x) => (x.machine ? [x.machine] : [])),
        steps: steps.filter((x) => x.pending).map((x) => x.id)
      })
    }
    return affected
  }

  async invalidate(tx: Tx, session: string, steps: string[], at: number) {
    const review = { reason: 'ACTUAL_OVERRUN', steps, at }
    const result = await this.resolve(tx).query(
      `UPDATE treatment_sessions SET dispatch_explanation=
      jsonb_set(dispatch_explanation,'{pendingReview}',$2::jsonb),version=version+1,updated_at=clock_timestamp()
      WHERE id=$1 AND status='IN_PROGRESS' AND NOT dispatch_explanation ? 'pendingReview'`,
      [session, review]
    )
    if (result.rowCount !== 1) throw new DomainError('STALE_REVISION')
  }

  async lock(tx: Tx, rows: readonly Waiting[]) {
    const c = this.resolve(tx)
    const visits = rows.map((r) => r.visit.id)
    await c.query('SELECT id FROM patients WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE', [
      rows.map((r) => r.visit.patientId)
    ])
    await c.query('SELECT id FROM treatment_courses WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE', [
      rows.map((r) => r.course.id)
    ])
    await c.query('SELECT id FROM visits WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE', [visits])
    await c.query('SELECT id FROM treatment_orders WHERE visit_id=ANY($1::uuid[]) ORDER BY id FOR UPDATE', [visits])
    await c.query(
      "SELECT id FROM treatment_sessions WHERE visit_id=ANY($1::uuid[]) AND status<>'CANCELLED' ORDER BY id FOR UPDATE",
      [visits]
    )
  }

  async reserved(tx: Tx, session: string, version: number, visit: string) {
    const c = this.resolve(tx)
    const row = (
      await c.query(
        `SELECT dispatch_explanation AS proof, dispatch_source AS source,
      policy_id, order_id, bed_id, planned_start_at FROM treatment_sessions WHERE id=$1 AND visit_id=$2
      AND version=$3 AND status='RESERVED' AND actual_started_at IS NULL FOR UPDATE`,
        [session, visit, version]
      )
    ).rows[0]
    const plan: Assignment['plan'] = row?.proof?.plan
    if (!plan || plan.bed !== row.bed_id || plan.visit !== visit || row.planned_start_at.getTime() !== plan.start)
      throw new DomainError('RECHECK_REQUIRED')
    const steps = (
      await c.query(
        `SELECT status,actual_started_at,step_kind,order_item_id,
      COALESCE(monitor_employee_id,assigned_employee_id) AS employee,machine_id,
      lower(planned_range) AS start,upper(planned_range) AS finish
      FROM treatment_session_steps WHERE session_id=$1 ORDER BY sequence_no FOR UPDATE`,
        [session]
      )
    ).rows
    const parts = plan.parts.filter((p) => p.kind !== 'MOVE')
    const unstarted =
      parts.length === steps.length &&
      steps.every((x, i) => {
        const p = parts[i]!
        return (
          x.status === 'PLANNED' &&
          x.actual_started_at === null &&
          x.step_kind === p.kind &&
          p.item === x.order_item_id &&
          p.employee === x.employee &&
          p.equipment === x.machine_id &&
          p.start === x.start.getTime() &&
          p.end === x.finish.getTime()
        )
      })
    const held = (
      await c.query(
        `SELECT resource_kind AS kind,resource_id AS id,reservation_phase AS phase,
      lower(occupied_range) AS start,upper(occupied_range) AS finish,bed_contact_at,work_ended_at
      FROM resource_reservations WHERE session_id=$1 AND status='ACTIVE' ORDER BY id FOR UPDATE`,
        [session]
      )
    ).rows
    const actual = held.filter((x) => x.phase === 'ACTUAL')
    const noContact =
      actual.length === 1 &&
      actual[0].id === plan.bed &&
      actual[0].kind === 'BED' &&
      !actual[0].bed_contact_at &&
      !actual[0].finish &&
      !actual[0].work_ended_at
    const projected = held.filter((x) => x.phase === 'PLANNED')
    const expected = claims(plan).filter((h) => h.kind !== 'MONITOR')
    if (
      projected.length !== expected.length ||
      expected.some(
        (h) =>
          !projected.some(
            (x) => x.id === h.id && x.kind === h.kind && x.start.getTime() === h.start && x.finish.getTime() === h.end
          )
      )
    )
      throw new DomainError('RECHECK_REQUIRED')
    return {
      session,
      plan,
      source: row.source,
      orderId: row.order_id,
      orderVersion: row.proof.orderVersion,
      policyId: row.policy_id,
      unstarted,
      noContact
    }
  }

  async replace(
    tx: Tx,
    plan: Assignment['plan'],
    session: string,
    departed: string,
    replacement: string,
    verifier: string,
    reason: string,
    at: number
  ) {
    const c = this.resolve(tx)
    await c.query(
      `UPDATE resource_reservations SET resource_id=$3 WHERE session_id=$1 AND resource_id=$2
      AND resource_kind='STAFF_DIRECT' AND reservation_phase='PLANNED' AND status='ACTIVE'`,
      [session, departed, replacement]
    )
    await c.query(
      `UPDATE treatment_session_steps SET
      assigned_employee_id=CASE WHEN assigned_employee_id=$2 THEN $3 ELSE assigned_employee_id END,
      monitor_employee_id=CASE WHEN monitor_employee_id=$2 THEN $3 ELSE monitor_employee_id END
      WHERE session_id=$1 AND status='PLANNED' AND (assigned_employee_id=$2 OR monitor_employee_id=$2)`,
      [session, departed, replacement]
    )
    const result = await c.query(
      `UPDATE treatment_sessions SET
      primary_employee_id=CASE WHEN primary_employee_id=$2 THEN $3 ELSE primary_employee_id END,
      dispatch_explanation=dispatch_explanation || jsonb_build_object('plan',$4::jsonb,'replacements',
        COALESCE(dispatch_explanation->'replacements','[]'::jsonb) || $5::jsonb),
      version=version+1,updated_at=clock_timestamp() WHERE id=$1 AND status='RESERVED' AND dispatch_source='AUTO_ASSIGN'`,
      [
        session,
        departed,
        replacement,
        plan,
        JSON.stringify([{ departed, replacement, verifier, verifiedUnused: true, reason, at }])
      ]
    )
    if (!result.rowCount) throw new DomainError('STALE_REVISION')
  }

  async wait(tx: Tx, visit: string, until: number, actor: string, reason: string) {
    const saved = await this.resolve(tx).query(
      `UPDATE visits SET wait_review_at=$2,wait_requested_by=$3,
      wait_reason=$4,version=version+1 WHERE id=$1 AND status='QUEUED_FOR_BED'`,
      [visit, new Date(until), actor, reason]
    )
    if (!saved.rowCount) throw new DomainError('STALE_REVISION')
  }

  async reserve(tx: Tx, input: Assignment) {
    const c = this.resolve(tx)
    const { demand: v, plan, policy, bypasses } = input
    const session = randomUUID()
    const primary = plan.parts.find((p) => p.kind === 'DIRECT' || p.kind === 'SETUP_DIRECT')
    if (!primary) throw new DomainError('INCOMPLETE_ORDER')
    // Locking both queue rows makes this pair check safe even after a cancelled assignment is repeated.
    for (const { earlier } of bypasses) {
      await c.query(
        `UPDATE visits SET bypass_count=bypass_count+1,version=version+1
        WHERE id=$1 AND status='QUEUED_FOR_BED' AND NOT EXISTS (
          SELECT FROM treatment_sessions WHERE visit_id=$2 AND dispatch_explanation->'bypasses' @> $3::jsonb)`,
        [earlier, v.id, JSON.stringify([{ earlier }])]
      )
    }
    const saved = await c.query(
      `UPDATE visits SET status='ALLOCATED',version=version+1,
      wait_review_at=NULL,wait_reason=NULL,wait_requested_by=NULL,updated_at=clock_timestamp()
      WHERE id=$1 AND status='QUEUED_FOR_BED' AND version=$2`,
      [v.id, v.version]
    )
    if (saved.rowCount !== 1) throw new DomainError('STALE_REVISION')
    await c.query(
      `INSERT INTO treatment_sessions(id,visit_id,order_id,bed_id,primary_employee_id,policy_id,
      dispatch_source,dispatch_explanation,planned_start_at,planned_treatment_end_at,planned_bed_release_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        session,
        v.id,
        v.orderId,
        plan.bed,
        primary.employee,
        policy.id,
        input.source,
        {
          actor: input.actor,
          reason: input.reason,
          plan,
          bypasses,
          policyVersion: policy.version,
          orderVersion: v.orderVersion,
          tieBreakMode: policy.tieBreakMode,
          reviewed: {
            ...input.reviewed,
            orderVersion: v.orderVersion,
            courseVersion: v.courseVersion,
            diagnosisVersion: v.diagnosisVersion,
            visitVersion: v.version,
            policyVersion: policy.version,
            packageVersion: v.packageVersion,
            checkedAt: plan.start
          }
        },
        new Date(plan.start),
        new Date(plan.treatmentEnd),
        new Date(plan.release)
      ]
    )
    const ids = new Map<string, string>(),
      moves = new Map<string, string>(),
      executions = new Map<string, string>()
    let order = 0
    for (const [i, part] of plan.parts.entries()) {
      const key = plan.visit + '/' + i
      if (part.kind === 'MOVE') {
        moves.set(key, randomUUID())
        continue
      }
      const item = v.items.find((x) => x.id === part.item)
      if (!item || part.kind === 'EXAM') throw new DomainError('INVALID_ORDER')
      const step = randomUUID(),
        run = part.kind === 'MACHINE_RUN'
      ids.set(key, step)
      if (!executions.has(item.id)) executions.set(item.id, randomUUID())
      await c.query(
        `INSERT INTO treatment_session_steps(id,session_id,procedure_id,procedure_version_id,
        procedure_execution_id,order_item_id,method_snapshot,sequence_no,step_kind,assigned_employee_id,
        monitor_employee_id,machine_id,planned_range)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,tstzrange($13,$14,'[)'))`,
        [
          step,
          session,
          item.procedureId,
          item.versionId,
          executions.get(item.id),
          item.id,
          item,
          ++order,
          part.kind,
          run ? null : part.employee,
          run ? part.employee : null,
          part.equipment,
          new Date(part.start),
          new Date(part.end)
        ]
      )
    }
    for (const hold of claims(plan)) {
      if (hold.kind === 'MONITOR') continue // MACHINE_RUN is the single source for this load.
      await c.query(
        `INSERT INTO resource_reservations(id,session_id,session_step_id,portable_move_id,
        resource_kind,resource_id,reservation_phase,occupied_range)
        VALUES (uuidv4(),$1,$2,$3,$4,$5,'PLANNED',tstzrange($6,$7,'[)'))`,
        [
          session,
          ids.get(hold.stepId) ?? null,
          moves.get(hold.stepId) ?? null,
          hold.kind,
          hold.id,
          new Date(hold.start),
          new Date(hold.end!)
        ]
      )
    }
    await c.query(
      `INSERT INTO resource_reservations(id,session_id,resource_kind,resource_id,reservation_phase,occupied_range)
      VALUES (uuidv4(),$1,'BED',$2,'ACTUAL',tstzrange($3,NULL,'[)'))`,
      [session, plan.bed, new Date(plan.start)]
    )
    return session
  }
}
