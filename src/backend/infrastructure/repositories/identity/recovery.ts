import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { RecoveryEvidence, RestoreMarker } from '../../../application/ports/recovery.js'
import { z } from 'zod'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function pendingRestore(directory: string) {
  try {
    const file = await readFile(join(directory, 'restore.json'), 'utf8')
    return z
      .strictObject({ epoch: z.uuid(), datasetId: z.uuid(), startedAt: z.int().positive(), point: z.int().positive() })
      .parse(JSON.parse(file))
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw new Error('Invalid restore ledger', { cause: e })
  }
}
export class PgRecoveryLedger {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async begin(tx: Tx, m: RestoreMarker, previousEpoch: string) {
    const db = this.resolve(tx)
    // Match the account → session lock order used by concurrent activity checks.
    await db.query(
      `UPDATE users SET owner_recovery_code_hash=NULL,owner_recovery_epoch=NULL WHERE owner_recovery_code_hash IS NOT NULL`
    )
    await this.revoke(tx)
    await db.query(
      `INSERT INTO audit_logs (id,actor_kind,action_code,entity_type,entity_id,after_state)
      VALUES(uuidv4(),'SYSTEM','RECOVERY_STARTED','recovery',$1,$2)`,
      [m.epoch, { ...m, previousEpoch }]
    )
  }
  async revoke(tx: Tx) {
    await this.resolve(tx).query('UPDATE user_sessions SET revoked_at=clock_timestamp() WHERE revoked_at IS NULL')
  }
  async read(tx: Tx, epoch: string) {
    const db = this.resolve(tx)
    const entries = (
      await db.query<{ event: string; data: RecoveryEvidence }>(
        `SELECT action_code AS event,after_state AS data FROM audit_logs
      WHERE entity_type='recovery' AND entity_id=$1 ORDER BY occurred_at,id`,
        [epoch]
      )
    ).rows
    const users = (
      await db.query<{ id: string; name: string; roles: string[] }>(`SELECT u.id,u.display_name AS name,
      ARRAY(SELECT r.role_code FROM user_roles r WHERE r.user_id=u.id ORDER BY r.role_code) AS roles
      FROM users u WHERE is_active ORDER BY u.id`)
    ).rows
    const reports = (
      await db.query<{ day: string }>(`SELECT DISTINCT entity_id AS day FROM audit_logs
      WHERE action_code='DAILY_EXPORT_INVALIDATED' ORDER BY day`)
    ).rows
    return { entries, users, reports }
  }
  async record(tx: Tx, actor: string, epoch: string, event: string, reason: string, item: object) {
    await this.resolve(tx).query(
      `INSERT INTO audit_logs(id,actor_user_id,actor_roles,action_code,entity_type,entity_id,reason,after_state)
      VALUES(uuidv4(),$1,ARRAY(SELECT role_code FROM user_roles WHERE user_id=$1),$2,'recovery',$3,$4,$5)`,
      [actor, event, epoch, reason, item]
    )
  }
}
