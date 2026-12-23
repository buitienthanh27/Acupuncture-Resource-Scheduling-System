import type { PoolClient } from 'pg'
import type { WorkingTimeStore } from '../../../application/ports/resources.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

export class PgWorkingTime implements WorkingTimeStore {
  constructor(private readonly resolve:(tx:Tx)=>PoolClient){}
  async availability(tx:Tx,key:string){
    return (await this.resolve(tx).query<{id:string;exam:boolean;treat:boolean;start:number|null;end:number|null}>(`
      SELECT e.id,e.accepts_exam AS exam,e.accepts_treatment AS treat,
        (extract(epoch FROM h.starts_at)*1000)::float8 AS start,coalesce((extract(epoch FROM h.ends_at)*1000)::float8,
          (c.active_window_snapshot->>'originalEnd')::float8) AS end
      FROM employees e LEFT JOIN employee_work_windows h ON h.employee_id=e.id AND h.window_key=$1
      LEFT JOIN clinic_operational_state c ON c.id=1 AND c.active_window_key=$1`,[key])).rows
  }
  async outsideHours(tx:Tx,employees:string[],window:string,now:number,originalEnd?:number) {
    const rows=await this.resolve(tx).query<{employee_id:string}>(`SELECT e.id AS employee_id FROM employees e
      LEFT JOIN employee_work_windows h ON h.employee_id=e.id AND h.window_key=$2
      WHERE e.id=ANY($1::uuid[]) AND (h.starts_at>$3 OR coalesce(h.ends_at,$4::timestamptz)<=$3)`,
      [employees,window,new Date(now),originalEnd?new Date(originalEnd):null])
    return new Set(rows.rows.map(r=>r.employee_id))
  }
  async read(tx:Tx,employee:string,window:string) {
    const rows=await this.resolve(tx).query<{start:number;end:number}>(`SELECT
      (extract(epoch FROM starts_at)*1000)::float8 AS start,(extract(epoch FROM ends_at)*1000)::float8 AS end
      FROM employee_work_windows WHERE employee_id=$1 AND window_key=$2`,[employee,window])
    return rows.rows[0]??null
  }
  async save(tx:Tx,employee:string,window:string,start:number,end:number) {
    try {
      await this.resolve(tx).query(`INSERT INTO employee_work_windows(employee_id,window_key,starts_at,ends_at)
        VALUES ($1,$2,$3,$4) ON CONFLICT(employee_id,window_key)
        DO UPDATE SET starts_at=EXCLUDED.starts_at,ends_at=EXCLUDED.ends_at`,
      [employee,window,new Date(start),new Date(end)])
    } catch(error) {
      if((error as {code?:string}).code==='23P01') throw new DomainError('INVALID_WINDOW')
      throw error
    }
  }
}
