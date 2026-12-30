import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { Assignment, Desk, RecordDeskJobs } from '../../../application/contracts/referrals.js'
import type { ReferralRepository } from '../../../application/ports/clinical/referrals.js'

const fields = 'id,version,visit_id AS "visitId",recipient_id AS "recipientId",status'
export class PgReferrals implements ReferralRepository, RecordDeskJobs<Tx> {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async previewRecords(tx: Tx) {
    return (
      await this.resolve(tx).query<{
        visitId: string
        id: string
        version: number
        code: string
        recipientId: string
      }>(`
      SELECT a.visit_id AS "visitId",a.id,a.version,p.internal_code AS code,a.recipient_id AS "recipientId"
      FROM visit_work_assignments a JOIN visits v ON v.id=a.visit_id JOIN patients p ON p.id=v.patient_id
      WHERE a.position='RECORDS' AND a.ended_at IS NULL ORDER BY a.assigned_at,a.id`)
    ).rows
  }
  // The caller already holds the workflow settings lock, shared with all assignment writes.
  async openRecords(tx: Tx) {
    const rows = await this.resolve(tx).query<Assignment>(`SELECT ${fields} FROM visit_work_assignments
      WHERE position='RECORDS' AND ended_at IS NULL ORDER BY visit_id FOR UPDATE`)
    return rows.rows
  }
  async transferRecord(tx: Tx, previous: Assignment, recipient: string, by: string) {
    await this.close(tx, previous, 'CANCELLED')
    return this.assign(tx, previous.visitId, 'RECORDS', recipient, by)
  }
  async reportAssignments(tx: Tx) {
    // The reporting reader also serves pre-062 datasets. Missing guidance is not a zero workload.
    const source = await this.resolve(tx).query<{ available: boolean }>(
      "SELECT to_regclass('visit_work_assignments') IS NOT NULL AS available"
    )
    return source.rows[0]?.available ? this.assignments(tx) : null
  }
  async assignments(tx: Tx) {
    const rows = await this.resolve(tx).query<Assignment>(`SELECT ${fields} FROM visit_work_assignments
      WHERE position='GUIDE' AND ended_at IS NULL AND visit_id IN
        (SELECT id FROM visits WHERE NOT is_retroactive_backfill AND status IN ('QUEUED_FOR_BED','ALLOCATED','IN_TREATMENT'))
      ORDER BY assigned_at,id`)
    return rows.rows
  }
  async lock(tx: Tx, visitId: string, desk: Desk) {
    const db = this.resolve(tx)
    const visit = await db.query<{ version: number }>(
      `SELECT version FROM visits WHERE id=$1 AND NOT is_retroactive_backfill
      AND ($2::text='RECORDS' OR (status IN ('QUEUED_FOR_BED','ALLOCATED','IN_TREATMENT')
        AND EXISTS(SELECT 1 FROM treatment_orders WHERE visit_id=$1))) FOR UPDATE`,
      [visitId, desk]
    )
    if (!visit.rows[0]) return null
    const current = await db.query<Assignment>(
      `SELECT ${fields} FROM visit_work_assignments
      WHERE visit_id=$1 AND position=$2 AND (ended_at IS NULL OR status='DONE')
      ORDER BY ended_at DESC NULLS FIRST LIMIT 1 FOR UPDATE`,
      [visitId, desk]
    )
    return { visitVersion: visit.rows[0].version, assignment: current.rows[0] ?? null }
  }
  async close(tx: Tx, assignment: Assignment, status: 'CANCELLED' | 'IN_PROGRESS' | 'DONE') {
    const result = await this.resolve(tx).query(
      `UPDATE visit_work_assignments SET status=$1,version=version+1,
      ended_at=CASE WHEN $1='IN_PROGRESS' THEN NULL ELSE clock_timestamp() END
      WHERE id=$2 AND version=$3 AND ended_at IS NULL`,
      [status, assignment.id, assignment.version]
    )
    if (result.rowCount !== 1) throw new DomainError('STALE_REVISION')
  }
  async assign(tx: Tx, visitId: string, desk: Desk, recipient: string, by: string) {
    const result = await this.resolve(tx).query<Assignment>(
      `INSERT INTO visit_work_assignments
      (id,visit_id,position,recipient_id,assigned_by) VALUES(uuidv4(),$1,$2,$3,$4) RETURNING ${fields}`,
      [visitId, desk, recipient, by]
    )
    return result.rows[0]!
  }
}
