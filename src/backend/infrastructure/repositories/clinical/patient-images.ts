import type { PoolClient } from 'pg'
import type { PatientImages, ImageAccess, ImageHistory } from '../../../application/ports/clinical/patient-images.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

type Scope = Pick<ImageAccess, 'accountId' | 'position' | 'stationId' | 'grants' | 'policy' | 'patientId'>

// One instance per request. Recovery must explicitly reconcile images before rebinding them to a new epoch.
export class PgPatientImages implements PatientImages {
  constructor(
    private readonly resolve: (tx: Tx) => PoolClient,
    private readonly permission: (tx: Tx, session: string, patientId: string, epoch: string) => Promise<Scope | null>,
    readonly sanitize: PatientImages['sanitize']
  ) {}

  async authorize(tx: Tx, session: string, patientId: string) {
    const client = this.resolve(tx)
    const state = await client.query<{ epoch: string }>(`SELECT recovery_epoch AS epoch FROM clinic_operational_state
       WHERE id=1 AND NOT recovery_review_required FOR SHARE`)
    const epoch = state.rows[0]?.epoch
    if (!epoch) return null
    const scope = await this.permission(tx, session, patientId, epoch)
    if (!scope || scope.patientId !== patientId || scope.position !== 'RECEPTION') return null
    // Serialize first upload too, when there is no image row yet.
    const patient = await client.query<{ version: number }>(
      "SELECT version FROM patients WHERE id=$1 AND status='ACTIVE' FOR UPDATE",
      [patientId]
    )
    if (!patient.rows[0]) return null
    const { rows } = await client.query<{ now: number }>(
      'SELECT floor(extract(epoch FROM clock_timestamp())*1000)::float8 AS now'
    )
    return { ...scope, patientVersion: patient.rows[0].version, now: rows[0]!.now }
  }

  async lock(tx: Tx, patientId: string) {
    const { rows } = await this.resolve(tx).query<{ version: number; expiresAt: number | null; current: boolean }>(
      `SELECT version, floor(extract(epoch FROM expires_at)*1000)::float8 AS "expiresAt",
        recovery_epoch=(SELECT recovery_epoch FROM clinic_operational_state WHERE id=1) AS current
       FROM patient_identity_images WHERE patient_id=$1 FOR UPDATE`,
      [patientId]
    )
    if (rows[0] && !rows[0].current) throw new DomainError('FORBIDDEN')
    return rows[0] ?? { version: 0, expiresAt: null }
  }

  async load(tx: Tx, patientId: string, version: number, size: 'VIEW' | 'THUMBNAIL') {
    const { rows } = await this.resolve(tx).query<{ bytes: Buffer }>(
      `SELECT CASE WHEN $3 THEN thumbnail ELSE original END AS bytes
       FROM patient_identity_images WHERE patient_id=$1 AND version=$2 AND expires_at>clock_timestamp()
       AND recovery_epoch=(SELECT recovery_epoch FROM clinic_operational_state WHERE id=1 AND NOT recovery_review_required)`,
      [patientId, version, size === 'THUMBNAIL']
    )
    return rows[0] ? { patientId, version, size, bytes: rows[0].bytes } : null
  }

  async write(tx: Tx, patientId: string, previous: number, value: Parameters<PatientImages['write']>[3]) {
    const args = [patientId, value?.original ?? null, value?.thumbnail ?? null, value?.expiresAt ?? null]
    const result =
      previous === 0
        ? await this.resolve(tx).query(
            `INSERT INTO patient_identity_images(patient_id,version,recovery_epoch,original,thumbnail,expires_at)
         SELECT $1,1,recovery_epoch,$2,$3,to_timestamp($4::float8/1000)
         FROM clinic_operational_state WHERE id=1 AND NOT recovery_review_required
           AND to_timestamp($4::float8/1000)>clock_timestamp() ON CONFLICT DO NOTHING`,
            args
          )
        : await this.resolve(tx).query(
            `UPDATE patient_identity_images SET version=version+1,original=$2,thumbnail=$3,expires_at=to_timestamp($4::float8/1000)
         WHERE patient_id=$1 AND version=$5
         AND recovery_epoch=(SELECT recovery_epoch FROM clinic_operational_state WHERE id=1 AND NOT recovery_review_required)
         AND ($4::float8 IS NULL OR (to_timestamp($4::float8/1000)>clock_timestamp()
              AND (expires_at IS NULL OR expires_at>clock_timestamp())))`,
            [...args, previous]
          )
    return result.rowCount === 1
  }

  async history(tx: Tx, patientId: string) {
    const { rows } = await this.resolve(tx).query<ImageHistory>(
      `SELECT patient_id AS "patientId",version,action,actor_id AS actor,
        floor(extract(epoch FROM recorded_at)*1000)::float8 AS at,reason FROM patient_image_events
       WHERE patient_id=$1 AND action IN ('ADD','REPLACE','DELETE') ORDER BY version`,
      [patientId]
    )
    return rows
  }

  async log(tx: Tx, entry: Parameters<PatientImages['log']>[1]) {
    await this.resolve(tx).query(
      `INSERT INTO patient_image_events(patient_id,version,actor_id,station_id,action,reason)
        VALUES ($1,$2,$3,$4,$5,$6)`,
      [entry.patientId, entry.version, entry.actor, entry.stationId, entry.action, entry.reason]
    )
  }
}
