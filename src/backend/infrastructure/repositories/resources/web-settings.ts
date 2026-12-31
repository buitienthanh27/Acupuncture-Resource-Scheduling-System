import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type {
  PeriodPolicyReader,
  PeriodPolicyVersion,
  Settings,
  SettingsStore
} from '../../../application/contracts/resources.js'

export class PgSettings implements SettingsStore<Tx>, PeriodPolicyReader<Tx> {
  constructor(private readonly db: (tx: Tx) => PoolClient) {}
  async periodPolicies(tx: Tx, openedAt: number, asOf: number) {
    // One indexed lookup for the opening version and a bounded scan for subsequent changes.
    const result = await this.db(tx).query<PeriodPolicyVersion>(
      `
      SELECT version,days,basis,
        floor(extract(epoch FROM greatest(effective_at,$1::timestamptz))*1000)::float8 AS "effectiveAt"
      FROM record_period_policy_versions
      WHERE (effective_at,version) >= (
        SELECT effective_at,version FROM record_period_policy_versions WHERE effective_at<=$1
        ORDER BY effective_at DESC,version DESC LIMIT 1
      ) AND effective_at<=$2
      ORDER BY effective_at,version`,
      [new Date(openedAt), new Date(asOf)]
    )
    return result.rows
  }
  async dedicated(tx: Tx) {
    return (
      await this.db(tx).query<{ enabled: boolean }>(
        'SELECT dedicated_record_desk AS enabled FROM clinic_operational_state WHERE id=1'
      )
    ).rows[0]!.enabled
  }
  async setDedicated(tx: Tx, enabled: boolean, actor: string) {
    return (
      await this.db(tx).query<{ revision: string; configVersion: number }>(
        `UPDATE clinic_operational_state SET
      dedicated_record_desk=$1,config_version=config_version+1,board_revision=board_revision+1,updated_by_user_id=$2,updated_at=clock_timestamp() WHERE id=1
      RETURNING board_revision::text AS revision,config_version AS "configVersion"`,
        [enabled, actor]
      )
    ).rows[0]!
  }
  async draftsEnabled(tx: Tx) {
    return (
      (
        await this.db(tx).query<{ enabled: boolean }>(
          'SELECT record_drafts_enabled AS enabled FROM clinic_operational_state WHERE id=1'
        )
      ).rows[0]?.enabled === true
    )
  }
  async read(tx: Tx, lock: boolean) {
    const r = await this.db(tx).query<Settings>(
      `SELECT config_version AS version, recovery_epoch AS epoch,
      dedicated_record_desk AS dedicated,qr_enabled AS qr,record_drafts_enabled AS drafts,history_import_enabled AS history,simulation_enabled AS simulation,
      service_values_enabled AS services,allocation_enabled AS allocation,record_period_days AS days,
      record_period_basis AS basis,record_period_version AS "periodVersion"
      FROM clinic_operational_state WHERE id=1` + (lock ? ' FOR UPDATE' : '')
    )
    return r.rows[0]!
  }
  async save(tx: Tx, s: Settings) {
    // 061 advances both versions on a switch change. A period-only edit must also advance them.
    await this.db(tx).query(
      `UPDATE clinic_operational_state SET
      draft_switch_versions=CASE WHEN (record_period_days,record_period_basis)=($5::int,$6::text)
        AND (qr_enabled,record_drafts_enabled,history_import_enabled,simulation_enabled)
          IS DISTINCT FROM ($1::boolean,$2::boolean,$3::boolean,$4::boolean)
        THEN int4range(CASE WHEN config_version <@ draft_switch_versions THEN lower(draft_switch_versions)
          ELSE config_version END,config_version+1,'[]') ELSE 'empty'::int4range END,
      qr_enabled=$1, record_drafts_enabled=$2,history_import_enabled=$3,simulation_enabled=$4,
      record_period_version=record_period_version+((record_period_days,record_period_basis) IS DISTINCT FROM ($5::int,$6::text))::int,
      service_values_enabled=$7, allocation_enabled=$8,record_period_days=$5,record_period_basis=$6,config_version=config_version+1,board_revision=board_revision+1 WHERE id=1`,
      [s.qr, s.drafts, s.history, s.simulation, s.days, s.basis, s.services, s.allocation]
    )
    return this.read(tx, false)
  }
}
