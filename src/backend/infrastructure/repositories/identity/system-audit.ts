import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'

const reasons = {
  DISPATCH_AUTO: 'AUTO_ASSIGN',
  DISPATCH_REPLAN: 'ACTUAL_OVERRUN',
  DISPATCH_AUTO_HELD: 'HOST_RESTART'
}

export class PgSystemAudit {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async record(tx: Tx, key: string, assignment: unknown, action: keyof typeof reasons = 'DISPATCH_AUTO') {
    await this.resolve(tx).query(
      `INSERT INTO audit_logs(id,actor_kind,action_code,entity_type,entity_id,reason,after_state)
      VALUES (uuidv4(),'SYSTEM',$3,'dispatch',$1,$4,$2)`,
      [key, assignment, action, reasons[action]]
    )
  }
}
