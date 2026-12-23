import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { Conditions } from '../../../application/ports/conditions.js'
import type { PhaseRule,ConditionGroup,ConditionDetail,ClinicRoom,Removable,TemplateVersion,TreatmentTemplate } from '../../../domain/resources/conditions.js'

export class PgConditions implements Conditions {
  constructor(private readonly db:(tx:Tx)=>PoolClient){}
  async rules(tx:Tx){
    return (await this.db(tx).query<PhaseRule>(`SELECT id,group_id AS "groupId",machine_version_id AS "machineVersionId",
      direct_version_id AS "directVersionId",allow_same_employee AS "allowSameEmployee",version,
      approved_by AS "approvedBy",approved_at::text AS "approvedAt",ended_at::text AS "endedAt"
      FROM condition_phase_rules ORDER BY approved_at DESC,id`)).rows
  }
  async endRule(tx:Tx,id:string){
    const r=await this.db(tx).query('UPDATE condition_phase_rules SET ended_at=clock_timestamp() WHERE id=$1 AND ended_at IS NULL',[id])
    if(r.rowCount!==1)throw new DomainError('STALE_REVISION')
  }
  async approveRule(tx:Tx,r:Pick<PhaseRule,'groupId'|'machineVersionId'|'directVersionId'|'allowSameEmployee'>,actor:string){
    const result=await this.db(tx).query<{id:string}>(`INSERT INTO condition_phase_rules
      (id,group_id,machine_version_id,direct_version_id,allow_same_employee,approved_by,version)
      SELECT gen_random_uuid(),$1,$2,$3,$4,$5,coalesce(max(version),0)+1 FROM condition_phase_rules
      WHERE group_id=$1 AND machine_version_id=$2 AND direct_version_id=$3 RETURNING id`,
      [r.groupId,r.machineVersionId,r.directVersionId,r.allowSameEmployee,actor])
    return (await this.rules(tx)).find(x=>x.id===result.rows[0]!.id)!
  }
  async groups(tx:Tx){
    return (await this.db(tx).query<ConditionGroup>('SELECT id,code,name,notes,active,version FROM condition_groups ORDER BY name,id')).rows
  }
  async templates(tx:Tx,groupId?:string){
    return (await this.db(tx).query<TemplateVersion>(`SELECT t.id,t.group_id AS "groupId",t.version,t.fields,t.sessions,t.notes,
      t.started_at::text AS "startedAt",t.ended_at::text AS "endedAt",
      ARRAY(SELECT procedure_version_id FROM condition_template_items i WHERE i.template_id=t.id
        AND procedure_version_id IS NOT NULL ORDER BY item_order) AS procedures,
      ARRAY(SELECT diagnosis_id FROM condition_template_items i WHERE i.template_id=t.id
        AND diagnosis_id IS NOT NULL ORDER BY item_order) AS diagnoses
      FROM condition_templates t WHERE ($1::uuid IS NULL OR t.group_id=$1) ORDER BY version DESC`,[groupId??null])).rows
  }
  async rooms(tx:Tx){
    return (await this.db(tx).query<ClinicRoom>(`SELECT r.*, count(b.id)::int AS stations FROM clinic_rooms r
      LEFT JOIN beds b ON b.room_zone=r.code GROUP BY r.id ORDER BY r.name,r.code`)).rows
  }
  async details(tx:Tx){
    return (await this.db(tx).query<ConditionDetail>(`SELECT id,group_id AS "groupId",name,code,notes,active,version
      FROM condition_details ORDER BY name,code`)).rows
  }
  saveDetail(tx:Tx,r:ConditionDetail,create:boolean){
    const fields=' RETURNING id,code,name,notes,active,version,group_id AS "groupId"'
    return create
      ?this.write<ConditionDetail>(tx,'INSERT INTO condition_details(id,code,name,notes,group_id) VALUES ($1,$2,$3,$4,$5)'+fields,
        [r.id,r.code,r.name,r.notes,r.groupId])
      :this.write<ConditionDetail>(tx,`UPDATE condition_details SET name=$3,notes=$4,group_id=$5,active=$6,version=version+1
        WHERE id=$1 AND version=$2`+fields,[r.id,r.version,r.name,r.notes,r.groupId,r.active])
  }
  saveRoom(tx:Tx,r:Omit<ClinicRoom,'stations'>,create:boolean){
    type Row=Omit<ClinicRoom,'stations'>
    return create
      ?this.write<Row>(tx,'INSERT INTO clinic_rooms(id,code,name,notes) VALUES ($1,$2,$3,$4) RETURNING *',[r.id,r.code,r.name,r.notes])
      :this.write<Row>(tx,`UPDATE clinic_rooms SET name=$3,notes=$4,version=version+1 WHERE id=$1 AND version=$2 RETURNING *`,
        [r.id,r.version,r.name,r.notes])
  }
  async disposable(tx:Tx){
    const r=await this.db(tx).query<{demo:boolean}>(`SELECT current_database()='clinicflow_test'
      AND current_schema() ~ '^cf_demo_[a-f0-9]{32}$' AND current_user='runtime_'||current_schema() AS demo`)
    return r.rows[0]?.demo===true
  }
  async remove(tx:Tx,entity:Removable,id:string,version:number){
    const table={group:'condition_groups',detail:'condition_details',room:'clinic_rooms'}[entity]
    try{
      const result=await this.db(tx).query('DELETE FROM '+table+' WHERE id=$1 AND version=$2',[id,version])
      if(result.rowCount!==1)throw new DomainError('STALE_REVISION')
    }catch(e){
      if((e as {code?:string}).code==='23503')throw new DomainError('LINKED_CATALOG')
      throw e
    }
  }
  private async write<T extends Record<string,unknown>=ConditionGroup>(tx:Tx,sql:string,params:unknown[]){
    try{
      const {rows}=await this.db(tx).query<T>(sql,params)
      if(!rows[0])throw new DomainError('STALE_REVISION')
      return rows[0]
    }catch(e){
      if((e as {code?:string}).code==='23505')throw new DomainError('DUPLICATE_CONDITION')
      throw e
    }
  }
  create(tx:Tx,g:ConditionGroup){
    return this.write(tx,'INSERT INTO condition_groups(id,code,name,notes) VALUES ($1,$2,$3,$4) RETURNING *',
      [g.id,g.code,g.name,g.notes])
  }
  update(tx:Tx,g:ConditionGroup){
    return this.write(tx,`UPDATE condition_groups SET name=$3,notes=$4,active=$5,version=version+1
      WHERE id=$1 AND version=$2 RETURNING *`,[g.id,g.version,g.name,g.notes,g.active])
  }
  async withdraw(tx:Tx,id:string){
    await this.db(tx).query('UPDATE condition_templates SET ended_at=clock_timestamp() WHERE group_id=$1 AND ended_at IS NULL',[id])
  }
  async publish(tx:Tx,groupId:string,t:TreatmentTemplate,actor:string){
    const client=this.db(tx)
    const {rows}=await client.query<{id:string}>(`INSERT INTO condition_templates(id,group_id,version,fields,sessions,notes,created_by)
      SELECT gen_random_uuid(),$1,coalesce(max(version),0)+1,$2,$3,$4,$5 FROM condition_templates WHERE group_id=$1 RETURNING id`,
      [groupId,t.fields,t.sessions,t.notes,actor])
    await client.query(`INSERT INTO condition_template_items(template_id,item_order,procedure_version_id,diagnosis_id)
      SELECT $1::uuid,n,proc,NULL::uuid FROM unnest($2::uuid[]) WITH ORDINALITY AS p(proc,n)
      UNION ALL SELECT $1::uuid,n+cardinality($2::uuid[]),NULL::uuid,diag FROM unnest($3::uuid[]) WITH ORDINALITY AS d(diag,n)`,
      [rows[0]!.id,t.procedures,t.diagnoses])
    return (await this.templates(tx,groupId))[0]!
  }
}
