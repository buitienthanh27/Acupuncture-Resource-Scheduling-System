import type { PoolClient } from 'pg'
import type { Desk, RecipientDirectory } from '../../../application/contracts/referrals.js'

export class PgRecipients implements RecipientDirectory {
  constructor(private readonly db: PoolClient) {}
  async linked(position: 'DOCTOR' | 'TECHNICIAN') {
    const rows = await this.db.query<{ id: string }>(
      `SELECT DISTINCT u.employee_id AS id FROM users u
      JOIN user_positions r ON u.id=r.user_id AND r.employee_id=u.employee_id
      LEFT JOIN position_templates t ON t.id=r.template_id
      WHERE (r.template_id IS NULL OR (t.active AND (CASE WHEN r.position='DOCTOR' THEN 'START_EXAM'
        ELSE 'START_STEP' END)=ANY(t.actions))) AND r.position=$1 AND u.is_active AND NOT u.must_change_password`,
      [position]
    )
    return rows.rows.map((r) => r.id)
  }
  async draftRecipients(target?: string) {
    if (target) await this.db.query('SELECT id FROM users WHERE id=$1 FOR SHARE', [target])
    return (
      await this.db.query<{ id: string; name: string }>(
        `SELECT u.id,u.display_name AS name
      FROM users u JOIN user_positions r ON r.user_id=u.id AND r.employee_id IS NOT DISTINCT FROM u.employee_id
      LEFT JOIN position_templates t ON t.id=r.template_id
      WHERE r.position='RECORDS' AND u.is_active AND NOT u.must_change_password
        AND (r.template_id IS NULL OR (t.active AND 'SUBMIT_DRAFT'=ANY(t.actions) AND 'READ_DETAIL'=ANY(t.actions)))
        AND ($1::uuid IS NULL OR u.id=$1) ORDER BY u.display_name,u.id`,
        [target ?? null]
      )
    ).rows
  }
  async candidates(desk: Desk | 'DOCTOR', targetId?: string) {
    // Grant changes update users.token_version in the same transaction. Lock that
    // row before reading grants so the runtime only needs SELECT on user_positions.
    if (targetId) await this.db.query('SELECT id FROM users WHERE id=$1 FOR SHARE', [targetId])
    const rows = await this.db.query(
      `SELECT u.id,u.display_name AS name,u.employee_id AS "employeeId"
      FROM users u JOIN user_positions r ON r.user_id=u.id AND r.employee_id IS NOT DISTINCT FROM u.employee_id
      LEFT JOIN position_templates t ON t.id=r.template_id
      WHERE (r.template_id IS NULL OR (t.active AND (CASE WHEN r.position='GUIDE' THEN 'START_GUIDE'
        ELSE 'COMPLETE_RECORD' END)=ANY(t.actions))) AND u.is_active AND NOT u.must_change_password AND r.position=$1 AND ($2::uuid IS NULL OR u.id=$2)
        AND (r.position='GUIDE' OR ('COMPLETE_RECORD'=ANY(r.permissions)
          AND (r.template_id IS NULL OR 'READ_DETAIL'=ANY(t.actions))
          AND (u.locked_until IS NULL OR u.locked_until<=clock_timestamp())))
      ORDER BY u.display_name,u.id`,
      [desk, targetId ?? null]
    )
    return rows.rows
  }
}
