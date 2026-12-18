import type {PoolClient} from 'pg'
import type {TransactionContext as Tx} from '../../../domain/shared/transaction-context.js'
import type {AuditEntry,AuditFilter,AuditReader} from '../../../application/ports/reporting.js'

const uuid=/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i
const role=(s:string)=>['OWNER','ADMIN','TEAM_LEAD'].includes(s)
function state(input:unknown){
  if(!input||typeof input!=='object')return null
  const data=input as Record<string,unknown>
  const result:Record<string,unknown>={}
  if(Number.isSafeInteger(data.minimumFreeGB))result.minimumFreeGB=data.minimumFreeGB
  if(Number.isSafeInteger(data.version))result.version=data.version
  if(typeof data.active==='boolean')result.active=data.active
  if(Array.isArray(data.roles))result.roles=data.roles.filter(role)
  if(typeof data.evidence==='string')result.hasEvidence=Boolean(data.evidence.trim())
  if(Array.isArray(data.dates))result.dates=data.dates.filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x))
  for(const key of ['previous','corrected']){
    const segment=data[key] as Record<string,unknown>|undefined
    if(segment&&Number.isSafeInteger(segment.start)&&Number.isSafeInteger(segment.end)){
      result[key]={start:segment.start,end:segment.end,employeeId:
        typeof segment.employeeId==='string'&&uuid.test(segment.employeeId)?segment.employeeId:null}
    }
  }
  return result
}

export class PgAuditReader implements AuditReader {
  constructor(private readonly resolve:(tx:Tx)=>PoolClient){}
  async list(tx:Tx,f:AuditFilter){
    const rows=await this.resolve(tx).query<AuditEntry>(`
      SELECT id,floor(extract(epoch FROM occurred_at)*1000)::float8 AS at,actor_user_id AS actor,
        actor_kind AS kind,actor_roles AS roles,action_code AS action,entity_type AS "entityType",
        entity_id AS reference,before_state AS before,after_state AS after
      FROM audit_logs
      WHERE occurred_at>=$1 AND occurred_at<$2 AND ($3::uuid IS NULL OR actor_user_id=$3)
        AND ($4::text IS NULL OR action_code=$4) AND ($5::text IS NULL OR entity_type=$5)
        AND ($6::uuid IS NULL OR (occurred_at,id)<(SELECT occurred_at,id FROM audit_logs WHERE id=$6))
      ORDER BY occurred_at DESC,id DESC LIMIT $7`,
      [new Date(f.from),new Date(f.to),f.actorId,f.action,f.entityType,f.after,f.limit+1])
    return rows.rows.map(r=>({...r,roles:r.roles.filter(role),reference:r.reference&&uuid.test(r.reference)?r.reference:null,
      before:state(r.before),after:state(r.after)}))
  }
}
