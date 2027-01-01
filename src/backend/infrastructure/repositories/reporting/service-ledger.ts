import type { PoolClient } from 'pg'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { ServiceJournal, ServiceRecord } from '../../../application/ports/reporting.js'
import type { ServiceEvent, ServiceWork } from '../../../application/contracts/reporting.js'
import type { SharingPolicy } from '../../../domain/reporting/valuation.js'
import { clinicDate } from '../../../domain/shared/clinic-date.js'
import { distribute, policyAt, recipients } from '../../../domain/reporting/valuation.js'
import { evidence } from '../../../application/use-cases/reporting/service-basis.js'
type Segment = { id: string; kind: string; start: number; end: number | null; employeeId?: string; machineId?: string }

export type Resolver = (tx: Tx) => PoolClient
export interface ShareVersion extends SharingPolicy {
  phases: Record<string, string>
}
export class PgServiceLedger implements ServiceJournal {
  constructor(private db: Resolver) {}
  async policies(tx: Tx, start: number) {
    const { rows } = await this.db(tx).query<ShareVersion>(
      `SELECT version,mode,phases,
    floor(extract(epoch from changed_at)*1000)::float8 AS "changedAt" FROM service_share_policies
    WHERE changed_at < (date_trunc('day',$1::timestamptz,'Asia/Ho_Chi_Minh'))
    ORDER BY changed_at DESC,version DESC LIMIT 1`,
      [new Date(start)]
    )
    return rows
  }
  async exam(tx: Tx, id: string): Promise<ServiceEvent> {
    const { rows } = await this.db(tx).query(
      `SELECT e.visit_id, e.examiner_employee_id, e.actual_started_at,e.actual_completed_at,
      s.employee_id,s.started_at,s.ended_at FROM initial_examinations e
      LEFT JOIN clinical_exam_spans s ON s.exam_id=e.id
      WHERE e.status='COMPLETED' AND e.id=$1 AND e.result_snapshot IS NOT NULL ORDER BY s.version`,
      [id]
    )
    const row = rows[0]
    if (!row?.actual_started_at || !row.actual_completed_at) throw new DomainError('INVALID_REPORT_SOURCE')
    return {
      id,
      kind: 'EXAM',
      status: 'RESULT_SAVED',
      visitId: row.visit_id,
      actualStart: row.actual_started_at.getTime(),
      completedAt: row.actual_completed_at.getTime(),
      finishedBy: row.examiner_employee_id,
      work: rows
        .filter((s) => s.employee_id)
        .map((s) => ({
          phaseId: id,
          role: 'DIRECT',
          employeeId: s.employee_id,
          start: s.started_at.getTime(),
          end: s.ended_at.getTime()
        })),
      gaps: []
    }
  }
  async procedures(tx: Tx, session: string, ids: string[]) {
    const { rows } = await this.db(tx).query<{
      id: string
      visit_id: string
      procedure_id: string
      procedure_execution_id: string
      step_kind: string
      status: string
      actual_started_at: Date | null
      actual_ended_at: Date | null
      effective_segments: Segment[]
      overrides: Record<string, Partial<Segment>> | null
    }>(
      `
    SELECT st.id,t.visit_id,st.procedure_id,st.procedure_execution_id,st.step_kind,st.status,
     st.actual_started_at,st.actual_ended_at,st.effective_segments,t.dispatch_explanation->'execution'->'effective' AS overrides
     FROM treatment_session_steps st JOIN treatment_sessions t ON t.id=st.session_id
     WHERE st.session_id=$1 AND st.procedure_execution_id=ANY($2::uuid[]) ORDER BY st.sequence_no`,
      [session, ids]
    )
    const events: ServiceEvent[] = []
    for (const id of new Set(ids)) {
      const steps = rows.filter((s) => s.procedure_execution_id === id)
      const first = steps[0]
      if (!first || steps.some((s) => s.status !== 'COMPLETED')) continue
      if (steps.some((s) => !s.actual_started_at || !s.actual_ended_at || s.procedure_id !== first.procedure_id))
        throw new DomainError('INVALID_REPORT_SOURCE')
      // Keep the raw clinical segments untouched. Only the corrected phase uses the amended bounds.
      for (const step of steps) {
        if (!step.effective_segments.some((seg) => step.overrides?.[seg.id])) continue
        step.effective_segments = step.effective_segments.map((seg) => ({ ...seg, ...step.overrides?.[seg.id] }))
        step.actual_started_at = new Date(Math.min(...step.effective_segments.map((seg) => seg.start)))
        step.actual_ended_at = new Date(Math.max(...step.effective_segments.map((seg) => seg.end ?? seg.start)))
      }
      const start = Math.min(...steps.map((s) => s.actual_started_at!.getTime()))
      const end = Math.max(...steps.map((s) => s.actual_ended_at!.getTime()))
      const [policy] = await this.policies(tx, start)
      const primaryKind = policy?.phases[first.procedure_id]
      const selected = steps.filter((s) => s.step_kind === primaryKind)
      const phase = selected.length === 1 ? selected[0] : undefined
      const work: ServiceWork[] = [],
        gaps: { start: number; end: number; phaseId: string }[] = []
      const machines: NonNullable<ServiceEvent['machines']>[number][] = []
      const uses = new Map<string, { stepId: string; machineId: string; actualStart: number }>()
      for (const s of steps)
        for (const seg of s.effective_segments) {
          if (seg.end === null) continue
          const span = { phaseId: s.id, start: seg.start, end: seg.end }
          if (seg.kind === 'PAUSE' || seg.kind === 'MONITOR_GAP') gaps.push(span)
          if ((seg.kind === 'DIRECT' || seg.kind === 'MONITOR') && seg.employeeId)
            work.push({ ...span, employeeId: seg.employeeId, role: seg.kind === 'MONITOR' ? 'SUPERVISION' : 'DIRECT' })
          if (seg.kind !== 'MACHINE_RUN' || !seg.machineId || seg.end <= seg.start) continue
          // One use per machine and phase. Resuming after a pause must never turn an included use into a billed one.
          const key = s.id + '/' + seg.machineId
          const firstRun = uses.get(key)
          if (!firstRun || seg.start < firstRun.actualStart)
            uses.set(key, { stepId: s.id, machineId: seg.machineId, actualStart: seg.start })
        }
      for (const use of uses.values()) {
        const {
          rows: [pin]
        } = await this.db(tx).query(
          `SELECT id,version,amount_vnd::text AS amount FROM service_prices
          WHERE kind='MACHINE' AND machine_id=$1 AND effective @> $2::timestamptz FOR SHARE`,
          [use.machineId, new Date(use.actualStart)]
        )
        if (pin) machines.push({ ...use, priceId: pin.id, version: pin.version, amountVnd: pin.amount })
      }
      const last = phase ? work.filter((w) => w.phaseId === phase.id).sort((a, b) => b.end - a.end)[0] : null
      events.push({
        kind: 'PROCEDURE',
        id,
        status: 'COMPLETED',
        visitId: first.visit_id,
        procedureId: first.procedure_id,
        actualStart: start,
        completedAt: end,
        work,
        gaps,
        machines,
        primary: phase ? { phaseId: phase.id, finishedBy: last?.employeeId ?? null } : null
      })
    }
    return events
  }
  async revise(tx: Tx, source: ServiceEvent) {
    if (source.kind !== 'PROCEDURE' || source.actualStart === null || source.completedAt === null)
      throw new DomainError('INVALID_REPORT_SOURCE')
    const db = this.db(tx)
    const {
      rows: [prior]
    } = await db.query(
      `SELECT e.completed_day::text AS day,e.amount_vnd::text AS amount,
      e.basis->'source'->'machines' AS machines,
      CASE WHEN p.id IS NOT NULL AND NOT(p.effective @> $4::timestamptz) THEN
        coalesce(e.held_price_start,e.started_at) END AS held
      FROM service_value_entries e LEFT JOIN service_prices p ON p.id=e.current_price
      WHERE e.kind='PROCEDURE' AND e.source_id=$1 AND e.visit_id=$2 AND e.service_id=$3 FOR UPDATE OF e`,
      [source.id, source.visitId, source.procedureId, new Date(source.actualStart)]
    )
    // A correction to a legacy file is not a new billable event.
    if (!prior) return
    const policy = policyAt(source.actualStart, await this.policies(tx, source.actualStart))
    const ids = recipients(evidence(source), source.actualStart, source.completedAt, policy.mode)
    const day = clinicDate(source.completedAt)
    const revised = {
      source: { ...source, machines: prior.machines ?? [] },
      key: { kind: 'PROCEDURE', procedureId: source.procedureId },
      recipients: ids,
      policy,
      day
    }
    await db.query(
      `UPDATE service_value_entries SET revised_basis=$2,revision=revision+1,started_at=$3,
      completed_day=$4,held_price_start=$5,allocation=$6 WHERE kind='PROCEDURE' AND source_id=$1`,
      [source.id, revised, new Date(source.actualStart), day, prior.held, distribute(prior.amount, ids)]
    )
    const amount = (prior.machines ?? []).reduce(
      (total: bigint, m: { amountVnd: string }) => total + BigInt(m.amountVnd),
      BigInt(prior.amount ?? '0')
    )
    await db.query(
      `UPDATE service_value_periods SET revision=gen_random_uuid(),pending_count=pending_count+1,
      delta=delta+$3::numeric*((($2::date BETWEEN first_day AND last_day)::int)-(($1::date BETWEEN first_day AND last_day)::int))
      WHERE $1::date BETWEEN first_day AND last_day OR $2::date BETWEEN first_day AND last_day`,
      [prior.day, day, String(amount)]
    )
  }
  async insert(tx: Tx, row: ServiceRecord, allocation: Parameters<ServiceJournal['insert']>[2]) {
    const s = row.source
    const { rowCount } = await this.db(tx).query(
      `INSERT INTO service_value_entries
      (kind,source_id,visit_id,service_id,started_at,completed_day,basis,original_price,current_price,amount_vnd,allocation)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8,$9,$10) ON CONFLICT(kind,source_id) DO NOTHING`,
      [
        s.kind,
        s.id,
        s.visitId,
        s.kind === 'EXAM' ? null : s.procedureId,
        new Date(s.actualStart!),
        row.day,
        row,
        row.price?.id,
        row.price?.amountVnd,
        allocation
      ]
    )
    if (rowCount) return 'CREATED' as const
    const prior = await this.db(tx).query(
      "SELECT 1 FROM service_value_entries WHERE kind=$1 AND source_id=$2 AND basis->'source'=$3::jsonb",
      [s.kind, s.id, s]
    )
    return prior.rowCount ? ('REPLAY' as const) : ('CONFLICT' as const)
  }
  async logCreation(tx: Tx, row: ServiceRecord) {
    // The original entry is the immutable creation record. Invalidate intersecting exports only.
    await this.db(tx).query(
      `UPDATE service_value_periods SET revision=gen_random_uuid(),pending_count=pending_count+1,delta=delta+$2::numeric
      WHERE $1::date BETWEEN first_day AND last_day`,
      [
        row.day,
        (row.source.machines ?? [])
          .reduce((n, m) => n + BigInt(m.amountVnd), BigInt(row.price?.amountVnd ?? '0'))
          .toString()
      ]
    )
  }
}
