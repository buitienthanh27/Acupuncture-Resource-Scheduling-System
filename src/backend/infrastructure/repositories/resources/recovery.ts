import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'

export class PgRecoveryState {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async pause(tx: Tx, epoch: string, point: number) {
    await this.resolve(tx).query(
      `UPDATE clinic_operational_state SET recovery_epoch=$1,
      recovery_review_required=true,auto_resume_required=true,intake_gate_status='PAUSED',
      recovery_reviewed_at=NULL,recovery_reviewed_by_user_id=NULL,restored_as_of=$2,
      board_revision=board_revision+1 WHERE id=1`,
      [epoch, new Date(point)]
    )
  }
  async release(tx: Tx, actor: string) {
    await this.resolve(tx).query(
      `UPDATE clinic_operational_state SET recovery_review_required=false,
      recovery_reviewed_at=clock_timestamp(), recovery_reviewed_by_user_id=$1,
      board_revision=board_revision+1,auto_resume_required=true,intake_gate_status='PAUSED' WHERE id=1`,
      [actor]
    )
  }
  async stations(tx: Tx) {
    return (
      await this.resolve(tx).query<{ id: string; code: string; kind: string; state: string }>(`
      SELECT id,code,'BED' AS kind,admin_status||' / '||operational_status AS state FROM beds WHERE admin_status<>'RETIRED'
      UNION ALL SELECT id,code,'MACHINE',admin_status FROM machines WHERE admin_status<>'RETIRED'
      UNION ALL SELECT id,code,'EMPLOYEE',employment_status||' / '||duty_status FROM employees
      ORDER BY kind,code`)
    ).rows
  }
}
