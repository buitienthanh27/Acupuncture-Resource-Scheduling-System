import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { Position } from '../../../domain/identity/positions.js'
import type { Template } from '../../../domain/identity/templates.js'
import type { Templates, Member } from '../../../application/ports/browser.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

const members = `SELECT u.id AS "userId",u.username,u.display_name AS "displayName",u.token_version AS version,
  p.position,p.template_id AS "templateId",p.employee_id AS "employeeId"
  FROM users u JOIN user_positions p ON p.user_id=u.id AND p.employee_id IS NOT DISTINCT FROM u.employee_id
  WHERE u.is_active AND NOT u.must_change_password AND NOT EXISTS
  (SELECT FROM user_roles r WHERE r.user_id=u.id AND r.role_code IN ('OWNER','ADMIN'))`

export class PgTemplates implements Templates {
  constructor(private readonly db: (tx: Tx) => PoolClient) {}
  async list(tx: Tx) {
    const templates = (await this.db(tx).query<Template>('SELECT * FROM position_templates ORDER BY position,name,id'))
      .rows
    return { templates, members: (await this.db(tx).query<Member>(members + ' ORDER BY u.username,p.position')).rows }
  }
  async lock(tx: Tx, id: string) {
    return (await this.db(tx).query<Template>('SELECT * FROM position_templates WHERE id=$1 FOR UPDATE', [id])).rows[0]
  }
  private async write(tx: Tx, sql: string, t: Template) {
    try {
      const saved = (await this.db(tx).query<Template>(sql, [t.id, t.name, t.actions, t.active, t.version, t.position]))
        .rows[0]
      if (!saved) throw new DomainError('STALE_REVISION')
      return saved
    } catch (e) {
      if (e instanceof Error && 'code' in e && e.code === '23505') throw new DomainError('DUPLICATE_TEMPLATE')
      throw e
    }
  }
  create(tx: Tx, t: Template) {
    return this.write(
      tx,
      `INSERT INTO position_templates (id,name,actions,active,version,position)
      VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
      t
    )
  }
  save(tx: Tx, t: Template) {
    return this.write(
      tx,
      `UPDATE position_templates SET name=$2,actions=$3,active=$4,version=$5
      WHERE id=$1 AND position=$6 RETURNING *`,
      t
    )
  }
  async member(tx: Tx, id: string, position: Position) {
    await this.db(tx).query('SELECT id FROM users WHERE id=$1 FOR UPDATE', [id])
    return (await this.db(tx).query<Member>(members + ' AND u.id=$1 AND p.position=$2', [id, position])).rows[0]
  }
  async assign(tx: Tx, userId: string, t: Template, actor: string) {
    const result = await this.db(tx).query(
      `UPDATE user_positions SET template_id=$3,granted_by=$4,granted_at=clock_timestamp()
      WHERE user_id=$1 AND position=$2`,
      [userId, t.position, t.id, actor]
    )
    if (!result.rowCount) throw new DomainError('STALE_REVISION')
  }
  async affected(tx: Tx, id: string) {
    return (
      await this.db(tx).query<{ id: string }>(
        `SELECT u.id FROM users u JOIN user_positions p
      ON p.user_id=u.id WHERE p.template_id=$1 ORDER BY u.id FOR UPDATE OF u`,
        [id]
      )
    ).rows.map((u) => u.id)
  }
}
