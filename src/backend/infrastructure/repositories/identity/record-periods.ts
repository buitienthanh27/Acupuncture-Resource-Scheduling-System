import type {PoolClient} from 'pg'
import type {TransactionContext as Tx} from '../../../domain/shared/transaction-context.js'
import type {PeriodCourseKey} from '../../../application/contracts/reporting.js'
import type {PeriodArchive,PeriodFile,PeriodVersion} from '../../../application/ports/reporting.js'
import {DomainError} from '../../../domain/shared/domain-error.js'

const metadata=`f.id,f.patient_id AS "patientId",f.course_id AS "courseId",f.recovery_epoch AS epoch,
  to_char(f.start_day,'YYYY-MM-DD') AS "start",to_char(f.end_day,'YYYY-MM-DD') AS "end",f.status,f.policy_version AS "periodVersion",
  f.board_revision::text AS revision,f.content_id AS "contentId",
  jsonb_build_object('version',p.version,'basis',p.basis,'days',p.days) AS policy`
const source=`FROM record_period_files f JOIN record_period_policy_versions p ON p.version=f.policy_version
  LEFT JOIN record_period_saves s ON s.file_id=f.id`

export class PgRecordPeriods implements PeriodArchive {
  constructor(private readonly resolve:(tx:Tx)=>PoolClient){}
  async history(tx:Tx,key:PeriodCourseKey,epoch:string){
    // Rank metadata only. Never fetch all historical payloads to render the list.
    const {rows}=await this.resolve(tx).query<PeriodVersion & {saved:boolean;sequence:string}>(`
      SELECT DISTINCT ON (f.start_day,(s.file_id IS NOT NULL)) ${metadata},s.file_id IS NOT NULL AS saved,f.sequence_no::text AS sequence
      ${source}
      WHERE f.course_id=$1 AND f.recovery_epoch=$2 AND f.patient_id=$3
      ORDER BY f.start_day,(s.file_id IS NOT NULL),f.sequence_no DESC`,[key.courseId,epoch,key.patientId])
    const results=new Map<string,{latest:PeriodVersion;confirmed:PeriodVersion|null}>()
    const latest=new Map<string,bigint>()
    for(const {saved,sequence,...row} of rows){
      const entry=results.get(row.start)
      if(!entry)results.set(row.start,{latest:row,confirmed:saved?row:null})
      else{
        if(saved)entry.confirmed=row
        if(BigInt(sequence)>latest.get(row.start)!)entry.latest=row
      }
      latest.set(row.start,BigInt(sequence))
    }
    return [...results.values()]
  }
  private async find(tx:Tx,where:string,params:string[]){
    const {rows}=await this.resolve(tx).query<PeriodFile>(`SELECT ${metadata},
      f.actor_id AS actor,f.session_id AS "sessionId",f.request_id AS "requestId",f.sha256,
      f.payload AS bytes,s.file_id IS NOT NULL AS saved ${source} WHERE ${where}`,params)
    return rows[0]??null
  }
  issued(tx:Tx,id:string){return this.find(tx,'f.id=$1',[id])}
  byRequest(tx:Tx,actor:string,requestId:string){
    return this.find(tx,'f.actor_id=$1 AND f.request_id=$2',[actor,requestId])
  }
  async insert(tx:Tx,file:PeriodFile){
    if(file.saved||file.policy.version!==file.periodVersion)throw new DomainError('STALE_REVISION')
    const inserted=await this.resolve(tx).query(`INSERT INTO record_period_files
      (id,patient_id,course_id,recovery_epoch,actor_id,session_id,request_id,start_day,end_day,
       status,policy_version,board_revision,content_id,sha256,payload)
      SELECT $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,version,$12,$13,$14,$15
      FROM record_period_policy_versions WHERE version=$11 AND days=$16 AND basis=$17`,
      [file.id,file.patientId,file.courseId,file.epoch,file.actor,file.sessionId,file.requestId,file.start,file.end,
        file.status,file.periodVersion,file.revision,file.contentId,file.sha256,Buffer.from(file.bytes),file.policy.days,file.policy.basis])
    if(inserted.rowCount!==1)throw new DomainError('STALE_REVISION')
  }
  async confirm(tx:Tx,id:string){
    await this.resolve(tx).query('INSERT INTO record_period_saves(file_id) VALUES($1)',[id])
  }
}
