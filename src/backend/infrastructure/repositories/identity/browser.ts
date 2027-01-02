import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { BrowserSession, TokenStore } from '../../../application/ports/browser.js'
import { idleMs } from '../../../domain/identity/permissions.js'

export class PgTokens implements TokenStore {
  constructor(private readonly db: (tx: Tx) => PoolClient) {}
  async find(tx: Tx, key: 'session' | 'refresh', digest: string) {
    const db = this.db(tx)
    const predicate = key === 'session' ? 's.token_sha256=$1' : 'r.digest=$1'
    const join = key === 'session' ? '' : 'JOIN session_refresh_tokens r ON r.session_id=s.id'
    const source = ' FROM user_sessions s ' + join + ' WHERE ' + predicate
    // Acquire account before session, then take a fresh snapshot after a competing rotation.
    const user = await db.query('SELECT id FROM users WHERE id=(SELECT s.user_id' + source + ') FOR SHARE', [digest])
    if (!user.rowCount) return null
    await db.query('SELECT s.id' + source + ' FOR UPDATE OF s', [digest])
    const row = await db.query<BrowserSession>(
      `SELECT s.id,s.token_sha256 AS digest,s.user_id AS "user",
      s.active_position AS position,w.fingerprint,
      floor(extract(epoch FROM s.expires_at)*1000)::float8 AS expires,
      floor(extract(epoch FROM s.last_seen_at)*1000)::float8+$2::float8 AS "idleUntil",
      ${key === 'refresh' ? 'r.used_at IS NOT NULL' : 'false'} AS used,
      (u.is_active AND s.revoked_at IS NULL AND s.completion_exit_id IS NULL AND s.recovery_epoch=o.recovery_epoch AND NOT o.recovery_review_required
      AND (s.workstation_id IS NULL OR (w.revoked_at IS NULL AND w.expires_at>clock_timestamp()
        AND w.recovery_epoch=o.recovery_epoch AND s.permission_version=u.token_version
        AND (s.active_position <> 'MANAGEMENT' OR EXISTS (
          SELECT 1 FROM user_roles WHERE user_id=u.id
          HAVING count(*)=1 AND count(*) FILTER (WHERE role_code IN ('OWNER','ADMIN'))=1
        ))
        AND (NOT u.must_change_password OR (u.temporary_password_expires_at > clock_timestamp()
          AND s.expires_at <= u.temporary_password_expires_at)))))
      AS valid FROM user_sessions s ${join}
      JOIN users u ON s.user_id=u.id JOIN clinic_operational_state o ON o.id=1
      LEFT JOIN workstations w ON w.id=s.workstation_id WHERE ${predicate}`,
      [digest, idleMs]
    )
    return row.rows[0] ?? null
  }
  async replace(tx: Tx, id: string, old: string | null, next: string) {
    if (old)
      await this.db(tx).query(
        'UPDATE session_refresh_tokens SET used_at=clock_timestamp() WHERE session_id=$1 AND digest=$2',
        [id, old]
      )
    await this.db(tx).query('INSERT INTO session_refresh_tokens(session_id,digest) VALUES($1,$2)', [id, next])
  }
  async revoke(tx: Tx, id: string) {
    await this.db(tx).query(
      'UPDATE user_sessions SET revoked_at=clock_timestamp() WHERE id=$1 AND revoked_at IS NULL',
      [id]
    )
  }
}
