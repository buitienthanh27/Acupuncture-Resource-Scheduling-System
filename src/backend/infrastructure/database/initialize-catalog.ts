import type { PoolClient } from 'pg'
import { z } from 'zod'

// Called only by a verified new-installation tool, in its existing migration transaction.
// Keep migration SQL and any demo fixtures out of the runtime HTTP surface.
export async function initializeCatalog(client: PoolClient, migrationSql: string, datasetId: string, epoch: string) {
  const binding = z.uuid().parse(datasetId)
  const recovery = z.uuid().parse(epoch)
  const { rows } = await client.query(`SELECT EXISTS(
    SELECT 1 FROM information_schema.tables WHERE table_schema=current_schema() AND table_type='BASE TABLE'
  ) AS initialized`)
  if (rows[0]?.initialized !== false) throw new Error('CATALOG_ALREADY_INITIALIZED')
  await client.query(
    "SELECT set_config('clinicflow.dataset_id',$1,true), set_config('clinicflow.recovery_epoch',$2,true)",
    [binding, recovery]
  )
  await client.query(migrationSql)
  const created = await client.query(
    `SELECT id FROM clinic_operational_state WHERE dataset_id=$1
    AND recovery_epoch=$2 AND intake_gate_status='PAUSED'`,
    [binding, recovery]
  )
  if (created.rowCount !== 1) throw new Error('CATALOG_BINDING_FAILED')
}
