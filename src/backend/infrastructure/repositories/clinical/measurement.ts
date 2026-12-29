import type { PoolClient } from 'pg'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { Measurement } from '../../../domain/clinical/screening.js'
import type { MeasurementActor } from '../../../application/contracts/worklist.js'
import type { MeasurementPort, MeasurementVisit } from '../../../application/ports/clinical/measurement.js'

export class PgMeasurement implements MeasurementPort {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async lock(tx: Tx, actor: MeasurementActor, visitId: string, windowKey: string | null) {
    const select = `SELECT v.id,v.patient_id AS "patientId",ceil(extract(epoch FROM v.arrived_at)*1000)::float8 AS "arrivedAt",
        v.version,v.bp_measured_at IS NOT NULL AS measured FROM visits v`
    const where = `WHERE v.id=$1 AND NOT v.is_retroactive_backfill`
    const db = this.resolve(tx)
    if (actor.position === 'RECEPTION') {
      if (!windowKey) return null
      const result = await db.query<MeasurementVisit>(
        `${select} ${where}
        AND v.intake_window_snapshot->>'windowKey'=$2
        AND v.status IN ('WAITING_INITIAL_EXAM','PENDING_EXTERNAL','PENDING_ORDER_DETAILS','QUEUED_FOR_BED')
        FOR UPDATE OF v`,
        [visitId, windowKey]
      )
      return result.rows[0] ?? null
    }
    if (actor.position === 'GUIDE') {
      const result = await db.query<MeasurementVisit>(
        `${select} JOIN visit_work_assignments a ON a.visit_id=v.id
        ${where} AND a.position='GUIDE' AND a.recipient_id=$2 AND a.ended_at IS NULL
        AND v.status='QUEUED_FOR_BED' FOR UPDATE OF v,a`,
        [visitId, actor.accountId]
      )
      return result.rows[0] ?? null
    }
    if (actor.position !== 'DOCTOR') throw new DomainError('FORBIDDEN')
    const result = await db.query<MeasurementVisit>(
      `${select} JOIN initial_examinations e ON e.visit_id=v.id
      ${where} AND e.examiner_employee_id=$2
        AND ((v.status='WAITING_INITIAL_EXAM' AND e.status='WAITING')
          OR (v.status='IN_INITIAL_EXAM' AND e.status='IN_PROGRESS'))
      FOR UPDATE OF v,e`,
      [visitId, actor.employeeId]
    )
    return result.rows[0] ?? null
  }
  async save(tx: Tx, value: Measurement, version: number, reviewRequired?: true) {
    const result = await this.resolve(tx).query(
      `
      UPDATE visits SET bp_measured_at=$1,bp_recorded_at=$2,bp_actor_id=$3,bp_employee_id=$4,
        bp_systolic=$5,bp_diastolic=$6,bp_review_required=$10,version=version+1,updated_at=clock_timestamp()
      WHERE id=$7 AND patient_id=$8 AND version=$9 AND bp_measured_at IS NULL`,
      [
        new Date(value.measuredAt),
        new Date(value.recordedAt),
        value.actorId,
        value.employeeId,
        value.systolic,
        value.diastolic,
        value.visitId,
        value.patientId,
        version,
        !!reviewRequired
      ]
    )
    if (result.rowCount !== 1) throw new DomainError('STALE_REVISION')
  }
}
