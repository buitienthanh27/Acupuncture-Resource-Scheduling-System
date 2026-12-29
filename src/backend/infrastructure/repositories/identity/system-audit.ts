import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'

export class PgSystemAudit {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async record(
    tx: Tx,
    key: string,
    assignment: unknown,
    action: 'DISPATCH_AUTO' | 'DISPATCH_REPLAN' = 'DISPATCH_AUTO'
  ) {
    await this.resolve(tx).query(
      `INSERT INTO audit_logs(id,actor_kind,action_code,entity_type,entity_id,reason,after_state)
      VALUES (uuidv4(),'SYSTEM',$3,'dispatch',$1,$4,$2)`,
      [key, assignment, action, action === 'DISPATCH_AUTO' ? 'AUTO_ASSIGN' : 'ACTUAL_OVERRUN']
    )
  }
}
