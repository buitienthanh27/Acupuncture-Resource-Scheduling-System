import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type {
  Chart,
  OrderStore,
  SignedOrder,
  DiagnosisRecord,
  CurrentOrder,
  Amendment
} from '../../../application/ports/clinical/orders.js'
import type { DiagnosisFact, Execution, UsageHistory } from '../../../domain/clinical/history.js'

const ms = (column: string) => 'floor(extract(epoch FROM ' + column + ')*1000)::float8'
export class PgOrders implements OrderStore {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async categoryOrigins(tx: Tx, patientId: string, courseId: string, now: number) {
    return (
      await this.resolve(tx).query<Awaited<ReturnType<OrderStore['categoryOrigins']>>[number]>(
        `
      WITH issued AS (
        SELECT coalesce(first.clinical_review,o.clinical_review) AS clinical_review,
          coalesce(first.signer_id,o.confirmed_by_user_id) AS confirmed_by_user_id
        FROM visits v JOIN treatment_orders o ON o.visit_id=v.id
        LEFT JOIN LATERAL (
          SELECT r.signer_id,r.clinical_review FROM treatment_order_revisions r
          WHERE r.order_id=o.id AND r.version<o.version AND r.patient_id=v.patient_id AND r.course_id=v.course_id
          ORDER BY r.version LIMIT 1
        ) first ON o.version>1
        WHERE v.patient_id=$1 AND v.course_id=$2 AND NOT v.is_retroactive_backfill
      ), confirmations AS (
        SELECT o.clinical_review->>'primaryGroupId' AS "categoryId",
          CASE WHEN jsonb_typeof(o.clinical_review->'at')='number'
            AND o.clinical_review->>'actor'=o.confirmed_by_user_id::text
            AND nullif(btrim(o.clinical_review->>'source'),'') IS NOT NULL
            AND nullif(btrim(o.clinical_review->>'employeeId'),'') IS NOT NULL
          THEN (o.clinical_review->>'at')::float8 END AS "confirmedAt"
        FROM issued o
        WHERE o.clinical_review ? 'primaryGroupId' AND NOT (o.clinical_review ? 'sourceOrder')
      )
      SELECT "categoryId",CASE WHEN count(*)=count(*) FILTER (WHERE "confirmedAt" BETWEEN 0 AND $3)
        THEN min("confirmedAt") END AS "confirmedAt",
        max("confirmedAt") FILTER (WHERE "confirmedAt" BETWEEN 0 AND $3) AS "lastConfirmedAt"
      FROM confirmations WHERE "categoryId"<>'' GROUP BY "categoryId"
      ORDER BY "lastConfirmedAt" DESC NULLS LAST,"categoryId"`,
        [patientId, courseId, now]
      )
    ).rows
  }
  async recent(tx: Tx, patientId: string) {
    return (
      await this.resolve(tx).query<Awaited<ReturnType<OrderStore['recent']>>[number]>(
        `
      SELECT t.id,COALESCE((t.dispatch_explanation->'execution'->>'correctedEnd')::float8,${ms('t.actual_treatment_end_at')}) AS at,t.treatment_outcome AS outcome,
        COALESCE((t.dispatch_explanation->'execution'->>'correctedPrimary')::uuid,t.primary_employee_id) AS "primary",
        ARRAY(SELECT DISTINCT coalesce(st.method_snapshot->>'name',st.method_snapshot->>'code')
          FROM treatment_session_steps st WHERE st.session_id=t.id AND st.status='COMPLETED') AS methods,
        ARRAY(SELECT DISTINCT emp FROM treatment_session_steps st CROSS JOIN LATERAL (
          SELECT st.assigned_employee_id AS emp WHERE st.effective_segments='[]'::jsonb
          UNION SELECT st.monitor_employee_id WHERE st.effective_segments='[]'::jsonb
          UNION SELECT COALESCE(t.dispatch_explanation->'execution'->'effective'->(segment->>'id')->>'employeeId',
              segment->>'employeeId')::uuid FROM jsonb_array_elements(st.effective_segments) segment
            WHERE segment->>'kind' IN ('DIRECT','MONITOR') AND segment->>'end' IS NOT NULL
          UNION SELECT (p->>'employeeId')::uuid FROM jsonb_array_elements(st.historical_participants) p
        ) actual WHERE st.session_id=t.id AND st.status='COMPLETED' AND emp IS NOT NULL ORDER BY emp) AS staff
        FROM treatment_sessions t JOIN visits v ON v.id=t.visit_id
        WHERE v.patient_id=$1 AND t.status IN ('COMPLETED','INTERRUPTED') AND t.actual_treatment_end_at IS NOT NULL
        ORDER BY COALESCE((t.dispatch_explanation->'execution'->>'correctedEnd')::float8,
          extract(epoch FROM t.actual_treatment_end_at)*1000) DESC,t.id LIMIT 5`,
        [patientId]
      )
    ).rows
  }
  async history(tx: Tx, patientId: string): Promise<UsageHistory> {
    const rows = await this.resolve(tx).query<Execution & { boundary: number | null; unclear: boolean }>(
      `
      SELECT v.patient_id AS "patientId",s.procedure_id AS "procedureId",s.order_item_id AS "orderItemId",
        s.procedure_execution_id AS "executionId",
        CASE WHEN bool_and(s.status='COMPLETED') THEN 'COMPLETED' ELSE 'IN_PROGRESS' END AS status,
        CASE WHEN bool_and(s.status='COMPLETED') THEN max(COALESCE((t.dispatch_explanation->'execution'->'stepEnds'->>s.id::text)::float8,${ms('s.actual_ended_at')})) END AS "completedAt",
        bool_or(s.status='COMPLETED' AND s.actual_ended_at IS NULL)
          OR count(DISTINCT s.method_snapshot->>'cycleStartedAt')>1 AS unclear,
        max((s.method_snapshot->>'cycleStartedAt')::float8) FILTER (WHERE s.status='COMPLETED') AS boundary
      FROM visits v JOIN treatment_sessions t ON t.visit_id=v.id JOIN treatment_session_steps s ON s.session_id=t.id
      WHERE v.patient_id=$1 AND t.status<>'CANCELLED'
      GROUP BY v.patient_id,t.id,s.procedure_id,s.order_item_id,s.procedure_execution_id
      HAVING bool_or(s.status IN ('COMPLETED','IN_PROGRESS','PAUSED'))
      ORDER BY s.procedure_execution_id,s.order_item_id`,
      [patientId]
    )
    const cycleStart = new Map<string, number>()
    let reviewRequired = false
    for (const r of rows.rows) {
      reviewRequired ||= r.unclear
      if (r.boundary !== null && r.status === 'COMPLETED') {
        if (!Number.isFinite(r.boundary) || r.completedAt === null || r.boundary > r.completedAt) reviewRequired = true
        else cycleStart.set(r.procedureId, Math.max(cycleStart.get(r.procedureId) ?? -Infinity, r.boundary))
      }
    }
    return { patientId, cycleStart, executions: rows.rows, reviewRequired }
  }

  async chart(tx: Tx, patientId: string) {
    const db = this.resolve(tx)
    const history = await this.history(tx, patientId)
    const diagnoses = await db.query<Chart['diagnoses'][number]>(
      `SELECT v.id AS "visitId",v.patient_id AS "patientId",
      v.diagnosis_snapshot->>'code' AS "primaryCode",v.diagnosis_snapshot->>'id' AS "catalogId",
      (v.diagnosis_snapshot->>'version')::int AS "catalogVersion",v.diagnosis_snapshot->>'source' AS source,
      v.diagnosis_snapshot->>'employeeId' AS "employeeId",v.status,${ms('t.actual_treatment_end_at')} AS "completedAt"
      FROM visits v LEFT JOIN treatment_sessions t ON t.visit_id=v.id AND t.status='COMPLETED'
      WHERE v.patient_id=$1 AND v.status='COMPLETED' ORDER BY t.actual_treatment_end_at DESC,v.id`,
      [patientId]
    )
    const live = await db.query<DiagnosisFact>(
      `SELECT d.id,d.patient_id AS "patientId",d.diagnosis_code_id AS "catalogId",
      (SELECT diagnosis_snapshot->>'code' FROM visits WHERE patient_diagnosis_id=d.id ORDER BY arrived_at DESC LIMIT 1) AS code,
      ${ms('d.effective_from')} AS "effectiveFrom",NULL AS "effectiveTo",d.confirmed_by_user_id AS actor,
      d.confirmed_by_employee_id AS "employeeId",d.source_ref AS source,d.reason
      FROM patient_diagnoses d WHERE d.patient_id=$1 AND d.effective_to IS NULL ORDER BY d.effective_from DESC LIMIT 2`,
      [patientId]
    )
    if (live.rows.length > 1 || diagnoses.rows.some((v) => !v.primaryCode || !v.catalogId || v.completedAt === null))
      throw new DomainError('HISTORY_REVIEW')
    return { history, current: live.rows[0] ?? null, diagnoses: diagnoses.rows }
  }

  async readOrder(tx: Tx, visitId: string, lock = true) {
    const row = await this.resolve(tx).query<CurrentOrder>(
      `SELECT o.id,o.version,o.ordered_items AS items,
      o.package_snapshot AS pkg,o.sequence_mode AS sequence,o.concurrent_pairs AS pairs,o.clinical_review AS evidence,
      v.diagnosis_snapshot AS code,v.patient_diagnosis_id AS "diagnosisId",v.diagnosis_review AS review,
      v.course_overrun_ack AS ack,ARRAY(SELECT DISTINCT s.order_item_id FROM treatment_sessions t
        JOIN treatment_session_steps s ON s.session_id=t.id WHERE t.visit_id=v.id AND
        (s.actual_started_at IS NOT NULL OR s.status IN ('IN_PROGRESS','PAUSED','COMPLETED','INTERRUPTED'))
        ORDER BY s.order_item_id) AS started
      FROM treatment_orders o JOIN visits v ON v.id=o.visit_id WHERE o.visit_id=$1 ${lock ? 'FOR UPDATE OF o' : ''}`,
      [visitId]
    )
    return row.rows[0] ?? null
  }
  async revise(tx: Tx, c: Amendment) {
    const db = this.resolve(tx)
    const order = await db.query(
      `UPDATE treatment_orders SET version=version+1,ordered_items=$1,concurrent_pairs=$2,
      clinical_review=$3,amended_at=$4,confirmed_by_user_id=$5 WHERE id=$6 AND version=$7 AND visit_id=$8`,
      [
        JSON.stringify(c.items),
        JSON.stringify(c.pairs),
        c.evidence,
        new Date(c.at),
        c.actor,
        c.id,
        c.version,
        c.visit.id
      ]
    )
    if (order.rowCount !== 1) throw new DomainError('STALE_REVISION')
    const visit = await db.query(
      `UPDATE visits SET version=version+1,patient_diagnosis_id=$1,diagnosis_snapshot=$2,
      diagnosis_review=$3,updated_at=$4 WHERE id=$5 AND version=$6 AND patient_id=$7`,
      [c.diagnosisId, c.code, c.review, new Date(c.at), c.visit.id, c.visit.version, c.visit.patientId]
    )
    if (visit.rowCount !== 1) throw new DomainError('STALE_REVISION')
  }

  async progress(tx: Tx, patientId: string) {
    return (
      await this.resolve(tx).query<{
        id: string
        number: number
        completed: number
        total: number | null
        version: number
        status: string
      }>(
        `
      SELECT id,course_no AS number,completed_sessions AS completed,total_sessions AS total,version,status
      FROM treatment_courses WHERE patient_id=$1 ORDER BY course_no DESC`,
        [patientId]
      )
    ).rows
  }
  async diagnoses(tx: Tx, patientId: string) {
    return (
      await this.resolve(tx).query<DiagnosisRecord>(
        `SELECT id,patient_id AS "patientId",diagnosis_code_id AS "catalogId",
      version,confirmed_by_user_id AS actor,confirmed_by_employee_id AS "employeeId",supersedes_id AS "supersedesId",
      ${ms('effective_from')} AS "effectiveFrom",${ms('effective_to')} AS "effectiveTo",source_ref AS source,reason,
      historical_evidence IS NOT NULL AS historical FROM patient_diagnoses WHERE patient_id=$1 ORDER BY effective_from DESC,id`,
        [patientId]
      )
    ).rows
  }
  async recordDiagnosis(tx: Tx, d: DiagnosisFact, prior: string | null) {
    const db = this.resolve(tx)
    const now = new Date(d.effectiveFrom)
    if (prior) {
      const closed = await db.query(
        'UPDATE patient_diagnoses SET effective_to=$1,version=version+1 WHERE patient_id=$2 AND id=$3 AND effective_to IS NULL',
        [now, d.patientId, prior]
      )
      if (closed.rowCount !== 1) throw new DomainError('STALE_REVISION')
    }
    await db.query(
      `INSERT INTO patient_diagnoses
      (id,patient_id,diagnosis_code_id,confirmed_by_employee_id,confirmed_by_user_id,verified_at,effective_from,reason,source_ref,supersedes_id)
      VALUES($1,$2,$3,$4,$5,$6,$6,$7,$8,$9)`,
      [d.id, d.patientId, d.catalogId, d.employeeId, d.actor, now, d.reason, d.source, prior]
    )
    await db.query(
      `UPDATE treatment_orders o SET clinical_review=clinical_review||'{"historyChanged":true}'::jsonb,
      version=o.version+1 FROM visits v WHERE v.id=o.visit_id AND v.patient_id=$1 AND
      v.status IN ('QUEUED_FOR_BED','ALLOCATED','TEMPORARILY_ABSENT','IN_TREATMENT')`,
      [d.patientId]
    )
  }
  async save(tx: Tx, o: SignedOrder) {
    const db = this.resolve(tx)
    const { visit: v, diagnosis: d } = o
    const now = new Date(d.effectiveFrom)
    if (!o.resumeOrder) await this.recordDiagnosis(tx, d, o.previousId)
    const evidence = {
      actor: d.actor,
      employeeId: d.employeeId,
      at: d.effectiveFrom,
      reason: d.reason,
      source: d.source
    }
    await db.query(
      `INSERT INTO treatment_orders
      (id,visit_id,service_package_id,package_snapshot,sequence_mode,reorder_permission,ordered_items,confirmed_by_user_id,clinical_review,concurrent_pairs)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        o.orderId,
        v.id,
        o.pkg.id,
        o.pkg,
        o.sequence,
        o.sequence === 'FLEXIBLE' ? evidence : null,
        JSON.stringify(o.items),
        d.actor,
        {
          ...evidence,
          policyVersion: o.policyVersion,
          ...(o.template ? { template: o.template } : {}),
          ...(o.secondaryDiagnoses?.length ? { secondaryDiagnoses: o.secondaryDiagnoses } : {}),
          ...(o.orderScope ? { orderScope: o.orderScope } : {}),
          ...(o.resumeOrder ? { resumeOrder: o.resumeOrder } : {}),
          ...(o.draftVersion ? { draftVersion: o.draftVersion } : {}),
          scope: o.items.map((i) => i.orderItemId),
          ...(o.primaryGroupId ? { primaryGroupId: o.primaryGroupId } : {}),
          ...(o.overlapRuleId ? { overlapRuleId: o.overlapRuleId } : {}),
          ...(o.categoryAssessment ? { categoryAssessment: o.categoryAssessment } : {}),
          ...(o.runWithDirect ? { runWithDirect: o.runWithDirect } : {})
        },
        JSON.stringify(o.runWithDirect ? [o.runWithDirect] : [])
      ]
    )
    await db.query(
      `UPDATE treatment_courses SET version=version+1,status='ACTIVE',default_package_id=$1,total_sessions=$2
      WHERE id=$3 AND patient_id=$4 AND status='PENDING_INITIAL_EXAM'`,
      [o.pkg.id, o.total, v.courseId, v.patientId]
    )
    const updated = await db.query(
      `UPDATE visits SET version=version+1,status='QUEUED_FOR_BED',queued_for_bed_at=$1,
      patient_diagnosis_id=$2,diagnosis_snapshot=$3,diagnosis_review=$4,updated_at=$1,
      external_verified_order=COALESCE($5,external_verified_order),external_order_evidence=COALESCE($6,external_order_evidence)
      WHERE id=$7 AND version=$8 AND patient_id=$9 AND course_id=$10 AND status IN ('PENDING_EXTERNAL','PENDING_ORDER_DETAILS')`,
      [
        now,
        o.resumeOrder ? o.previousId : d.id,
        { ...o.code, ...evidence },
        o.review,
        o.external ? d.source : null,
        o.external ? evidence : null,
        v.id,
        v.version - 1,
        v.patientId,
        v.courseId
      ]
    )
    if (updated.rowCount !== 1) throw new DomainError('STALE_REVISION')
  }
}
