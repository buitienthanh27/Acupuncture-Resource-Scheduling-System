import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type {
  Account,
  Audit,
  Command,
  Receipt,
  SessionLock,
  Store,
  UserData
} from '../../../application/ports/identity.js'
import type { RepositoryScope } from '../../../application/ports/repository-scope.js'
import type { Principal, Role } from '../../../domain/identity/permissions.js'
import { secrets } from '../../security/argon.js'
import { auditSnapshot } from '../../../domain/identity/audit.js'

const roleList = 'ARRAY(SELECT role_code::text FROM user_roles WHERE user_id=u.id ORDER BY role_code)'
const basic = `u.id,u.username,u.display_name AS "displayName",u.employee_id AS "employeeId",
  u.is_active AS active,u.token_version AS version,${roleList} AS roles`
const milliseconds = (field: string) => `floor(extract(epoch FROM ${field})*1000)::float8`

function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']'
  if (value !== null && typeof value === 'object') {
    const data = value as Record<string, unknown>
    return (
      '{' +
      Object.keys(data)
        .sort()
        .map((k) => JSON.stringify(k) + ':' + canonical(data[k]))
        .join(',') +
      '}'
    )
  }
  return JSON.stringify(value)
}

function commandDigest(c: Command) {
  return secrets.digest(canonical([c.operation, c.expectedConfigVersion, c.reason, c.payload]))
}

export type Binding = (tx: Tx, lock: boolean) => ReturnType<Store['binding']>
export class PgIdentityScope implements RepositoryScope<Store> {
  constructor(
    private readonly resolve: (tx: Tx) => PoolClient,
    private readonly readBinding: Binding,
    private readonly managementStation?: () => string
  ) {}
  forTransaction(tx: Tx) {
    return new Identity(
      () => this.resolve(tx),
      (lock) => this.readBinding(tx, lock),
      this.managementStation?.()
    )
  }
}

class Identity implements Store {
  constructor(
    private readonly db: () => PoolClient,
    readonly binding: Store['binding'],
    private readonly managementStation?: string
  ) {}

  async approvedReviewer(epoch: string, id: string) {
    const current = await this.db().query<{ name: string; roles: string[]; proof: { match: boolean; digest: string } }>(
      `SELECT u.display_name AS name,${roleList} AS roles,a.after_state AS proof FROM users u
       JOIN audit_logs a ON a.entity_type='recovery' AND a.entity_id=$1 AND a.action_code='RECOVERY_CHECKED'
         AND a.after_state->>'key'=$2 AND 'OWNER'=ANY(a.actor_roles)
       WHERE u.id=$3 AND u.is_active ORDER BY a.occurred_at DESC,a.id DESC LIMIT 1`,
      [epoch, 'USER-' + id, id]
    )
    const u = current.rows[0]
    return (
      !!u &&
      u.proof.match === true &&
      u.proof.digest === secrets.digest(JSON.stringify([epoch, 'USER-' + id, u.roles.join(' · '), u.name]))
    )
  }
  async account(by: 'id' | 'username', value: string) {
    const result = await this.db().query<Account>(
      `SELECT ${basic},u.password_hash AS hash,u.must_change_password AS limited,
      ${milliseconds('temporary_password_expires_at')} AS until, ${milliseconds('clock_timestamp()')} AS now,
      u.owner_recovery_code_hash AS "recoveryHash", u.owner_recovery_epoch AS "recoveryEpoch",
      COALESCE(locked_until>clock_timestamp(),false) AS locked FROM users u
      WHERE ${by === 'id' ? 'u.id=$1' : 'lower(u.username)=lower($1)'} FOR UPDATE`,
      [value]
    )
    return result.rows[0] ?? null
  }
  async list() {
    return (
      await this.db().query<UserData & { id: string; active: boolean; version: number }>(
        `SELECT ${basic} FROM users u ORDER BY u.username`
      )
    ).rows
  }
  async session(hash: string, lock: SessionLock) {
    const fingerprint = this.managementStation
    if (fingerprint !== undefined && lock !== 'none') {
      // Serialize a management write with station replacement and revocation,
      // in the same order as the clinical session path (station, user, session).
      await this.db().query('SELECT id FROM workstations WHERE fingerprint=$1 FOR SHARE', [fingerprint])
    }
    // Credential changes need the write lock before the session lock. Upgrading later can deadlock with activity.
    if (lock !== 'none') {
      const accountLock = lock === 'update-account' ? 'UPDATE' : 'SHARE'
      await this.db().query(
        `SELECT id FROM users WHERE id=(SELECT user_id FROM user_sessions WHERE token_sha256=$1) FOR ${accountLock}`,
        [hash]
      )
      await this.db().query('SELECT id FROM user_sessions WHERE token_sha256=$1 FOR UPDATE', [hash])
    }
    const state = await this.binding(false)
    const guard =
      fingerprint === undefined
        ? "to_jsonb(s)->>'workstation_id' IS NULL"
        : `s.active_position='MANAGEMENT' AND s.permission_version=u.token_version
         AND EXISTS (SELECT 1 FROM workstations w WHERE w.id=s.workstation_id AND w.fingerprint=$3
           AND w.recovery_epoch=$2 AND w.revoked_at IS NULL AND w.expires_at>clock_timestamp())`
    const result = await this.db().query<Principal>(
      `SELECT u.id,u.display_name AS "displayName",u.is_active AS active,${roleList} AS roles,
      u.must_change_password AS limited,${milliseconds('u.temporary_password_expires_at')} AS "temporaryUntil",
      s.revoked_at IS NOT NULL AS revoked,s.id AS "sessionId",${milliseconds('s.expires_at')} AS expires,
      ${milliseconds('s.last_seen_at')} AS "lastActivity",${milliseconds('clock_timestamp()')} AS now
      FROM user_sessions s JOIN users u ON u.id=s.user_id WHERE s.token_sha256=$1 AND s.recovery_epoch=$2
        AND ${guard}`,
      fingerprint === undefined ? [hash, state.epoch] : [hash, state.epoch, fingerprint]
    )
    const account = result.rows[0]
    if (
      fingerprint !== undefined &&
      account &&
      (account.roles.length !== 1 || !['OWNER', 'ADMIN'].includes(account.roles[0]!))
    )
      return null
    return account ?? null
  }
  async loginAttempt(id: string, success: boolean, threshold: number, durationMs: number) {
    await this.db().query(
      `UPDATE users SET
      locked_until=CASE WHEN NOT $2 AND failed_login_count+1 >= $3 THEN clock_timestamp()+$4*interval '1 ms' END,
      failed_login_count=CASE WHEN $2 OR failed_login_count+1 >= $3 THEN 0 ELSE failed_login_count+1 END
      WHERE id=$1`,
      [id, success, threshold, durationMs]
    )
  }
  async issue(id: string, hash: string, expires: number, epoch: string) {
    await this.db().query(
      `INSERT INTO user_sessions(id,user_id,token_sha256,expires_at,recovery_epoch,last_seen_at)
      VALUES(uuidv4(),$1,$2,$3,$4,clock_timestamp())`,
      [id, hash, new Date(expires), epoch]
    )
  }
  async touch(sessionId: string) {
    await this.db().query(
      `UPDATE user_sessions SET last_seen_at=clock_timestamp()
      WHERE id=$1 AND last_seen_at <= clock_timestamp()-interval '1 second'`,
      [sessionId]
    )
  }
  async revoke(id: string, session?: string) {
    await this.db().query(
      `UPDATE user_sessions SET revoked_at=clock_timestamp()
      WHERE user_id=$1 AND ($2::uuid IS NULL OR id=$2) AND revoked_at IS NULL`,
      [id, session ?? null]
    )
  }
  private async grant(id: string, roles: Role[], actor: string | null) {
    await this.db().query(
      `INSERT INTO user_roles (user_id,role_code,granted_by_user_id)
      SELECT $1,role,$3 FROM unnest($2::text[]) AS role`,
      [id, roles, actor]
    )
  }
  async create(data: UserData, hash: string, actor: string | null, recovery?: { digest: string; epoch: string }) {
    const result = await this.db().query<{ id: string }>(
      `INSERT INTO users(id,username,display_name,employee_id,
      password_hash,must_change_password,temporary_password_expires_at,owner_recovery_code_hash,owner_recovery_epoch)
      VALUES(uuidv4(),$1,$2,$3,$4,$5,CASE WHEN $5 THEN clock_timestamp()+interval '24 hours' END,$6,$7)
      RETURNING id`,
      [data.username, data.displayName, data.employeeId, hash, !recovery, recovery?.digest, recovery?.epoch]
    )
    const id = result.rows[0]!.id
    await this.grant(id, data.roles, actor)
    return id
  }
  async update(id: string, data: UserData, active: boolean, actor: string) {
    await this.db().query(
      `UPDATE users SET username=$2,display_name=$3,employee_id=$4,is_active=$5,
      token_version=token_version+1,updated_at=clock_timestamp() WHERE id=$1`,
      [id, data.username, data.displayName, data.employeeId, active]
    )
    await this.db().query('DELETE FROM user_roles WHERE user_id=$1', [id])
    await this.grant(id, data.roles, actor)
  }
  async password(id: string, hash: string, temporary: boolean) {
    await this.db().query(
      `UPDATE users SET password_hash=$2,must_change_password=$3,
      temporary_password_expires_at=CASE WHEN $3 THEN clock_timestamp()+interval '24 hours' END,
      locked_until=NULL,failed_login_count=0,token_version=token_version+1,updated_at=clock_timestamp() WHERE id=$1`,
      [id, hash, temporary]
    )
  }
  async recoveryCode(id: string, digest: string, epoch: string) {
    await this.db().query('UPDATE users SET owner_recovery_code_hash=$2,owner_recovery_epoch=$3 WHERE id=$1', [
      id,
      digest,
      epoch
    ])
  }

  async hasDailyExport(days: string[]) {
    const r = await this.db().query(
      `SELECT 1 FROM audit_logs WHERE entity_type='DAILY_EXPORT'
      AND entity_id=ANY($1::text[]) AND action_code IN ('DAILY_EXPORT_ISSUED','DAILY_EXPORT_SAVED','DAILY_EXPORT_INVALIDATED') LIMIT 1`,
      [days]
    )
    return !!r.rowCount
  }
  async historyProof(key: string) {
    const r = await this.db().query<{ actor: string; at: number; after: unknown }>(
      `
      SELECT actor_user_id AS actor,${milliseconds('occurred_at')} AS at,after_state AS after
      FROM audit_logs WHERE entity_type='intake' AND entity_id=$1 AND action_code='HISTORY_VERIFIED'
      ORDER BY occurred_at DESC,id DESC LIMIT 1`,
      [key]
    )
    return r.rows[0] ?? null
  }

  async audit(event: Audit, roles: Role[]) {
    await this.db().query(
      `INSERT INTO audit_logs (id,request_id,actor_user_id,actor_roles,action_code,
      entity_type,entity_id,reason,before_state,after_state,occurred_at)
      VALUES(uuidv4(),$1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10::timestamptz,clock_timestamp()))
      ON CONFLICT (request_id) DO NOTHING`,
      [
        event.requestId ?? null,
        event.actor,
        roles,
        event.event,
        event.entityType ?? (event.entity ? 'identity' : 'catalog'),
        event.entity ?? event.event,
        event.reason,
        event.before === null ? null : JSON.stringify(auditSnapshot(event.before)),
        event.after === null ? null : JSON.stringify(auditSnapshot(event.after)),
        event.at ? new Date(event.at) : null
      ]
    )
  }

  async findReceipt(c: Command) {
    // A lookup must never reserve an unused key or replay a write.
    const saved = (
      await this.db().query<{ request_sha256: string; response_body: Receipt; status_code: number }>(
        `
      SELECT request_sha256,response_body,status_code FROM idempotency_keys
      WHERE recovery_epoch=$1 AND actor_user_id=$2 AND key=$3`,
        [c.epoch, c.actor, c.key]
      )
    ).rows[0]
    if (!saved) return null
    if (saved.request_sha256 !== commandDigest(c)) throw new DomainError('IDEMPOTENCY_KEY_REUSED')
    return saved.status_code ? saved.response_body : null
  }
  async claim(c: Command) {
    const digest = commandDigest(c)
    const values = [c.epoch, c.actor, c.key]
    const result = await this.db().query(
      `INSERT INTO idempotency_keys
      (recovery_epoch,actor_user_id,key,endpoint,request_sha256,status_code,response_body,expires_at)
      VALUES ($1,$2,$3,$4,$5,0,'{}',clock_timestamp()+interval '24 hours') ON CONFLICT DO NOTHING`,
      [...values, c.operation, digest]
    )
    if (result.rowCount) return null
    const saved = (
      await this.db().query<{ request_sha256: string; response_body: Receipt; status_code: number }>(
        'SELECT * FROM idempotency_keys WHERE recovery_epoch=$1 AND actor_user_id=$2 AND key=$3 FOR UPDATE',
        values
      )
    ).rows[0]
    if (!saved || saved.request_sha256 !== digest || !saved.status_code) throw new DomainError('IDEMPOTENCY_KEY_REUSED')
    return saved.response_body
  }
  async remember(c: Command, result: Receipt) {
    const saved = await this.db().query(
      `UPDATE idempotency_keys SET response_body=$4,status_code=$5
      WHERE recovery_epoch=$1 AND actor_user_id=$2 AND key=$3 AND status_code=0`,
      [c.epoch, c.actor, c.key, result, result.pending ? 202 : 200]
    )
    if (saved.rowCount !== 1) throw new DomainError('IDEMPOTENCY_KEY_REUSED')
  }
}
