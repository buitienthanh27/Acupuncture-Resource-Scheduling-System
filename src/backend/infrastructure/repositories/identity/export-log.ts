import type { IssuedExport } from '../../../application/ports/reporting.js'
import type { ExecutionEdit } from '../../../application/contracts/reporting.js'
import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'

export class PgExportLog {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  // Use the existing (entity_type,entity_id) index. No evidence, names or prior values cross the boundary.
  async executionEdits(tx: Tx, sessions: string[]) {
    if (!sessions.length) return []
    const { rows } = await this.resolve(tx).query<{ event: ExecutionEdit }>(
      `
      SELECT (after_state->'periodCorrection') || jsonb_build_object(
        'timeChanged', (after_state#>>'{previous,start}',after_state#>>'{previous,end}')
          IS DISTINCT FROM (after_state#>>'{corrected,start}',after_state#>>'{corrected,end}'),
        'employeeChanged', after_state#>>'{previous,employeeId}' IS DISTINCT FROM after_state#>>'{corrected,employeeId}'
      ) AS event FROM audit_logs
      WHERE entity_type='session' AND entity_id=ANY($1::varchar[]) AND action_code='EXECUTION_CORRECT'
        AND after_state ? 'periodCorrection' AND after_state#>>'{periodCorrection,sessionId}'=entity_id
      ORDER BY (after_state#>>'{periodCorrection,version}')::int`,
      [sessions]
    )
    return rows.map((row) => row.event)
  }
  async corrections(tx: Tx, date: string) {
    const result = await this.resolve(tx).query<{ revision: string }>(
      `
      SELECT coalesce(max((after_state->>'revision')::bigint),0)::text AS revision
      FROM audit_logs WHERE action_code IN ('EXECUTION_CORRECT','PAPER_IMPORTED') AND after_state->'dates' ? $1`,
      [date]
    )
    return result.rows[0]!.revision
  }
  async issued(tx: Tx, exportId: string) {
    return (
      (
        await this.resolve(tx).query<IssuedExport>(
          `
      SELECT actor_user_id AS actor,entity_id AS day,after_state->>'sessionId' AS "sessionId",
        after_state->>'epoch' AS epoch,after_state->>'sha256' AS sha256,after_state->>'revision' AS revision,
        after_state->>'correctionRevision' AS "correctionRevision",after_state->>'employeeId' AS "employeeId",
        after_state->>'procedureId' AS "procedureId",EXISTS(
          SELECT 1 FROM audit_logs WHERE action_code='DAILY_EXPORT_SAVED' AND entity_type='DAILY_EXPORT'
            AND after_state->>'exportId'=$1
        ) AS saved
      FROM audit_logs WHERE action_code='DAILY_EXPORT_ISSUED' AND entity_type='DAILY_EXPORT'
        AND after_state->>'exportId'=$1`,
          [exportId]
        )
      ).rows[0] ?? null
    )
  }
  async pending(tx: Tx) {
    return (
      await this.resolve(tx).query<{ date: string; revision: string; at: number }>(`
      WITH latest AS (
        SELECT DISTINCT ON (entity_id) entity_id AS day,after_state->>'revision' AS revision,occurred_at
        FROM audit_logs WHERE entity_type='DAILY_EXPORT' AND action_code='DAILY_EXPORT_INVALIDATED'
        ORDER BY entity_id,(after_state->>'revision')::bigint DESC
      )
      SELECT day AS date,revision,floor(extract(epoch FROM occurred_at)*1000)::float8 AS at
      FROM latest l WHERE NOT EXISTS (
        SELECT 1 FROM audit_logs a WHERE a.entity_type='DAILY_EXPORT' AND a.entity_id=l.day
          AND a.action_code='DAILY_EXPORT_SAVED' AND a.after_state->>'correctionRevision'=l.revision
      ) ORDER BY day`)
    ).rows
  }
}
