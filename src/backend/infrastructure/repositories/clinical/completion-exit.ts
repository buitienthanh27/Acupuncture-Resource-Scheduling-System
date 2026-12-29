import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { CompletionExit, FlowActor } from '../../../application/contracts/clinical-flow.js'

export class PgCompletionExits {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}

  async prepare(tx: Tx, actor: FlowActor, input: CompletionExit) {
    const db = this.resolve(tx)
    await db.query('DELETE FROM completion_exits WHERE expires_at<=clock_timestamp()')
    return !!(
      await db.query(
        `INSERT INTO completion_exits(id,recovery_epoch,actor_id,employee_id,command)
      VALUES($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING`,
        [input.key, input.expectedRecoveryEpoch, actor.accountId, actor.employeeId, input]
      )
    ).rowCount
  }

  async find(tx: Tx, actor: FlowActor, epoch: string, key: string, lock: boolean) {
    return (
      await this.resolve(tx).query<{ command: CompletionExit | null }>(
        `
      SELECT command FROM completion_exits WHERE id=$1 AND recovery_epoch=$2 AND actor_id=$3 AND employee_id=$4
        AND expires_at>clock_timestamp()` + (lock ? ' FOR UPDATE' : ''),
        [key, epoch, actor.accountId, actor.employeeId]
      )
    ).rows[0]
  }

  async complete(tx: Tx, key: string) {
    return !!(
      await this.resolve(tx).query(
        `
      UPDATE completion_exits SET command=NULL,completed_at=clock_timestamp()
      WHERE id=$1 AND completed_at IS NULL`,
        [key]
      )
    ).rowCount
  }
}
