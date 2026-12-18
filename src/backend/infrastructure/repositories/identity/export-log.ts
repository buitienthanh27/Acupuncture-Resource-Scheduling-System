import type {IssuedExport} from '../../../application/ports/reporting.js'
import type {PoolClient} from 'pg'
import type {TransactionContext as Tx} from '../../../domain/shared/transaction-context.js'

export class PgExportLog {
  constructor(private readonly resolve:(tx:Tx)=>PoolClient){}
  async corrections(tx:Tx,date:string){
    const result=await this.resolve(tx).query<{revision:string}>(`
      SELECT coalesce(max((after_state->>'revision')::bigint),0)::text AS revision
      FROM audit_logs WHERE action_code IN ('EXECUTION_CORRECT','PAPER_IMPORTED') AND after_state->'dates' ? $1`,[date])
    return result.rows[0]!.revision
  }
  async issued(tx:Tx,exportId:string){
    return (await this.resolve(tx).query<IssuedExport>(`
      SELECT actor_user_id AS actor,entity_id AS day,after_state->>'sessionId' AS "sessionId",
        after_state->>'epoch' AS epoch,after_state->>'sha256' AS sha256,after_state->>'revision' AS revision,
        after_state->>'correctionRevision' AS "correctionRevision",after_state->>'employeeId' AS "employeeId",
        after_state->>'procedureId' AS "procedureId",EXISTS(
          SELECT 1 FROM audit_logs WHERE action_code='DAILY_EXPORT_SAVED' AND entity_type='DAILY_EXPORT'
            AND after_state->>'exportId'=$1
        ) AS saved
      FROM audit_logs WHERE action_code='DAILY_EXPORT_ISSUED' AND entity_type='DAILY_EXPORT'
        AND after_state->>'exportId'=$1`,[exportId])).rows[0]??null
  }
  async pending(tx:Tx){
    return (await this.resolve(tx).query<{date:string;revision:string;at:number}>(`
      WITH latest AS (
        SELECT DISTINCT ON (entity_id) entity_id AS day,after_state->>'revision' AS revision,occurred_at
        FROM audit_logs WHERE entity_type='DAILY_EXPORT' AND action_code='DAILY_EXPORT_INVALIDATED'
        ORDER BY entity_id,(after_state->>'revision')::bigint DESC
      )
      SELECT day AS date,revision,floor(extract(epoch FROM occurred_at)*1000)::float8 AS at
      FROM latest l WHERE NOT EXISTS (
        SELECT 1 FROM audit_logs a WHERE a.entity_type='DAILY_EXPORT' AND a.entity_id=l.day
          AND a.action_code='DAILY_EXPORT_SAVED' AND a.after_state->>'correctionRevision'=l.revision
      ) ORDER BY day`)).rows
  }
}
