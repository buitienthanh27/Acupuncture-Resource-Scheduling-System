import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { Settings, SettingsStore } from '../../../application/contracts/resources.js'

export class PgSettings implements SettingsStore<Tx> {
  constructor(private readonly db:(tx:Tx)=>PoolClient){}
  async draftsEnabled(tx:Tx){
    return (await this.db(tx).query<{enabled:boolean}>(
      'SELECT record_drafts_enabled AS enabled FROM clinic_operational_state WHERE id=1')).rows[0]?.enabled===true
  }
  async read(tx:Tx,lock:boolean){
    const r=await this.db(tx).query<Settings>(`SELECT config_version AS version, recovery_epoch AS epoch,
      qr_enabled AS qr,record_drafts_enabled AS drafts,history_import_enabled AS history,simulation_enabled AS simulation,
      service_values_enabled AS services,allocation_enabled AS allocation,record_period_days AS days,
      record_period_basis AS basis,record_period_version AS "periodVersion"
      FROM clinic_operational_state WHERE id=1`+(lock?' FOR UPDATE':''))
    return r.rows[0]!
  }
  async save(tx:Tx,s:Settings){
    // 061 advances both versions on a switch change. A period-only edit must also advance them.
    await this.db(tx).query(`UPDATE clinic_operational_state SET
      qr_enabled=$1, record_drafts_enabled=$2,history_import_enabled=$3,simulation_enabled=$4,
      record_period_version=record_period_version+((record_period_days,record_period_basis) IS DISTINCT FROM ($5::int,$6::text))::int,
      record_period_days=$5,record_period_basis=$6,config_version=config_version+1,board_revision=board_revision+1 WHERE id=1`,
      [s.qr,s.drafts,s.history,s.simulation,s.days,s.basis])
    return this.read(tx,false)
  }
}
