import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { WebAdmin, AssignmentInput } from '../../../application/ports/browser.js'
import { idleMs } from '../../../domain/identity/permissions.js'

export class PgWebAdmin implements WebAdmin {
  constructor(private readonly db: (tx: Tx) => PoolClient) {}
  async suspend(tx: Tx, id: string) {
    await this.db(tx).query(
      `UPDATE users SET is_active=false,token_version=token_version+1,
      updated_at=clock_timestamp() WHERE id=$1`,
      [id]
    )
  }
  async directory(tx: Tx) {
    return (
      await this.db(tx).query(`SELECT u.id,u.username,u.display_name AS "displayName",
      u.employee_id AS "employeeId",u.is_active AS active,u.token_version AS version,
      u.must_change_password AS temporary,coalesce(u.temporary_password_expires_at<=clock_timestamp(),false) AS expired,
      ARRAY(SELECT role_code FROM user_roles WHERE user_id=u.id ORDER BY role_code) AS roles,
      coalesce((SELECT jsonb_agg(jsonb_build_object('position',p.position,'permissions',p.permissions,
        'medicalStaff',p.medical_staff,'templateId',p.template_id,'templateVersion',t.version) ORDER BY p.position)
        FROM user_positions p LEFT JOIN position_templates t ON p.template_id=t.id WHERE p.user_id=u.id),'[]') AS grants
      FROM users u ORDER BY lower(u.username),u.id`)
    ).rows
  }
  async grants(tx: Tx, id: string) {
    return (
      await this.db(tx).query<AssignmentInput>(
        `SELECT position,permissions,medical_staff AS "medicalStaff",
      template_id AS "templateId" FROM user_positions WHERE user_id=$1 ORDER BY position`,
        [id]
      )
    ).rows
  }
  async replace(tx: Tx, id: string, grants: AssignmentInput[], actor: string) {
    await this.db(tx).query('SELECT replace_position_grants($1,$2,$3::jsonb)', [actor, id, JSON.stringify(grants)])
  }
  async sessions(tx: Tx, epoch: string, current: string) {
    return (
      await this.db(tx).query(
        `SELECT s.id,s.user_id AS "userId",u.display_name AS "displayName",u.username,
      s.active_position AS position,s.last_seen_at AS "lastSeen",s.expires_at AS expires,s.id=$2 AS current
      FROM user_sessions s JOIN users u ON u.id=s.user_id LEFT JOIN workstations w ON w.id=s.workstation_id
      WHERE s.recovery_epoch=$1 AND u.is_active AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp()
        AND s.last_seen_at+($3*interval '1 millisecond')>clock_timestamp()
        AND (s.workstation_id IS NULL OR (s.permission_version=u.token_version AND w.revoked_at IS NULL AND w.expires_at>clock_timestamp()))
      ORDER BY s.last_seen_at DESC`,
        [epoch, current, idleMs]
      )
    ).rows
  }
  async revoke(tx: Tx, epoch: string, session: string) {
    return (
      await this.db(tx).query<{ user: string }>(
        `UPDATE user_sessions SET revoked_at=clock_timestamp()
      WHERE id=$1 AND recovery_epoch=$2 AND revoked_at IS NULL RETURNING user_id AS "user"`,
        [session, epoch]
      )
    ).rows[0]
  }
}
