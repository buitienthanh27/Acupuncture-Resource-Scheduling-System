import type { PoolClient } from 'pg'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { DispatchCatalog, DispatchControls } from '../../../application/contracts/resources.js'

type Data = Awaited<ReturnType<DispatchCatalog<Tx>['scheduling']>>
export class PgDispatchCatalog implements DispatchCatalog<Tx>, DispatchControls<Tx> {
  constructor(private readonly resolve: (tx: Tx) => PoolClient) {}
  async advanceSystem(tx: Tx): Promise<string> {
    const { rows } = await this.resolve(tx).query(`UPDATE clinic_operational_state
      SET board_revision=board_revision+1,updated_by_user_id=NULL,updated_at=clock_timestamp()
      WHERE id=1 RETURNING board_revision::text AS revision`)
    return rows[0].revision
  }
  async setMode(tx: Tx, mode: Data['mode']) {
    await this.resolve(tx).query('UPDATE clinic_operational_state SET dispatch_mode=$1 WHERE id=1', [mode])
  }
  async resume(tx: Tx) {
    await this.resolve(tx).query('UPDATE clinic_operational_state SET auto_resume_required=false WHERE id=1')
  }
  async scheduling(tx: Tx) {
    const db = this.resolve(tx)
    const [control] = (
      await db.query<Pick<Data, 'mode' | 'override'>>(
        'SELECT dispatch_mode AS mode, sequence_mode_override AS override FROM clinic_operational_state WHERE id=1'
      )
    ).rows
    if (!control) throw new Error('Missing operations')
    const qualifications = (
      await db.query<Data['qualifications'][number]>(`
      SELECT employee_id AS "employeeId", procedure_id AS "procedureId",
        (extract(epoch FROM valid_from)*1000)::float8 AS start, (extract(epoch FROM valid_to)*1000)::float8 AS "end",
        array_remove(ARRAY[CASE WHEN can_perform_direct THEN 'DIRECT' END,CASE WHEN can_perform_setup THEN 'SETUP_DIRECT' END,
        CASE WHEN can_monitor THEN 'MACHINE_RUN' END,CASE WHEN can_perform_closeout THEN 'CLOSEOUT' END],NULL) AS skills
      FROM employee_qualifications ORDER BY employee_id,procedure_id,valid_from`)
    ).rows
    const versions = (
      await db.query<Data['versions'][number]>(`
      SELECT v.id AS "versionId",v.display_name AS name,v.procedure_id AS "procedureId",v.required_device_type AS device,v.steps_definition AS steps
      FROM procedure_versions v JOIN procedures p ON p.id=v.procedure_id
      WHERE p.status='ACTIVE' AND v.approved_at IS NOT NULL AND v.status IN ('ACTIVE','SUPERSEDED')
      ORDER BY v.id`)
    ).rows
    return { ...control, qualifications, versions }
  }
}
