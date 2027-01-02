import type { PoolClient } from 'pg'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { Station } from '../../../domain/identity/station.js'
import type { WorkstationAccessPort, WebPrincipal } from '../../../application/ports/workstations.js'
import type { RepositoryScope } from '../../../application/ports/repository-scope.js'

const ms = (field: string) => `floor(extract(epoch FROM ${field})*1000)::float8`

export class PgWorkstationScope implements RepositoryScope<WorkstationAccessPort> {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  forTransaction(tx: Tx): WorkstationAccessPort {
    const db = () => this.resolve(tx)
    return {
      async now() {
        return (await db().query(`SELECT ${ms('clock_timestamp()')} AS now`)).rows[0].now
      },
      async station(fingerprint, exclusive) {
        const result = await db().query<Station>(
          `SELECT id,fingerprint,recovery_epoch AS epoch,
          approved_by AS "approvedBy",revoked_by AS "revokedBy",${ms('approved_at')} AS "approvedAt",
          ${ms('expires_at')} AS expires,${ms('revoked_at')} AS "revokedAt"
          FROM workstations WHERE fingerprint=$1 FOR ${exclusive ? 'UPDATE' : 'SHARE'}`,
          [fingerprint]
        )
        return result.rows[0] ?? null
      },
      async register(s) {
        const result = await db().query(
          `INSERT INTO workstations
          (id,fingerprint,recovery_epoch,approved_by,approved_at,expires_at)
          VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT (fingerprint) DO NOTHING`,
          [s.id, s.fingerprint, s.epoch, s.approvedBy, new Date(s.approvedAt), new Date(s.expires)]
        )
        if (!result.rowCount) throw new DomainError('STATION_ALREADY_REGISTERED')
      },
      async revoke(s) {
        const result = await db().query(
          `UPDATE workstations SET revoked_by=$2,revoked_at=$3
          WHERE id=$1 AND revoked_at IS NULL`,
          [s.id, s.revokedBy, new Date(s.revokedAt!)]
        )
        if (!result.rowCount) throw new DomainError('INVALID_STATION')
      },
      async current(hash, stationId, epoch) {
        // Lock separately so a reader queued behind a revocation observes the
        // newly committed version and activity time, not its initial snapshot.
        const args = [hash, stationId, epoch]
        const predicate =
          "token_sha256=$1 AND workstation_id=$2 AND recovery_epoch=$3 AND active_position <> 'MANAGEMENT'"
        const lock = await db().query(
          `SELECT id FROM users WHERE id=(
          SELECT user_id FROM user_sessions WHERE ${predicate}) FOR SHARE`,
          args
        )
        if (!lock.rowCount) return null
        await db().query(`SELECT id FROM user_sessions WHERE ${predicate} FOR UPDATE`, args)
        const result = await db().query<WebPrincipal>(
          `SELECT u.id,u.display_name AS "displayName",u.employee_id AS "employeeId",
          u.token_version AS version, u.is_active AS active, u.must_change_password AS limited,
          ${ms('u.temporary_password_expires_at')} AS "temporaryUntil", ARRAY[]::text[] AS roles, s.active_position AS position,
          s.workstation_id AS "stationId",s.id AS "sessionId",s.revoked_at IS NOT NULL AS revoked,
          s.completion_exit_id AS "completionExitId",
          ${ms('s.last_seen_at')} AS "lastActivity",${ms('s.expires_at')} AS expires,
          ${ms('clock_timestamp()')} AS now
          FROM user_sessions s JOIN users u ON u.id=s.user_id
          WHERE ${predicate} AND s.permission_version=u.token_version`,
          args
        )
        return result.rows[0] ?? null
      },
      async prepareExit(session, key) {
        const saved = await db().query(
          `UPDATE user_sessions SET completion_exit_id=$1
          WHERE id=$2 AND revoked_at IS NULL AND completion_exit_id IS NULL`,
          [key, session]
        )
        if (saved.rowCount !== 1) throw new DomainError('UNAUTHENTICATED')
      },
      async positions(accountId, employeeId) {
        return (
          await db().query(
            `SELECT p.position,p.permissions,p.medical_staff AS "medicalStaff",t.actions FROM user_positions p
          LEFT JOIN position_templates t ON t.id=p.template_id
          WHERE p.user_id=$1 AND p.employee_id IS NOT DISTINCT FROM $2::uuid AND (p.template_id IS NULL OR t.active)`,
            [accountId, employeeId]
          )
        ).rows
      },
      async endSessions(id) {
        return (
          await db().query(
            `UPDATE user_sessions SET revoked_at=clock_timestamp()
          WHERE workstation_id=$1 AND revoked_at IS NULL RETURNING user_id AS "user",id AS session`,
            [id]
          )
        ).rows
      },
      async issue(row) {
        await db().query(
          `INSERT INTO user_sessions (id,user_id,token_sha256,expires_at,recovery_epoch,
          workstation_id,active_position,permission_version,last_seen_at)
          VALUES (uuidv4(),$1,$2,$3,$4,$5,$6,$7,clock_timestamp())`,
          [row.user, row.digest, new Date(row.expires), row.epoch, row.stationId, row.position, row.version]
        )
      }
    }
  }
}
