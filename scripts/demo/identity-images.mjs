import assert from 'node:assert/strict'
import sharp from 'sharp'
import { PgPatientImages } from '../../dist/backend/infrastructure/repositories/clinical/patient-images.js'
import { PgUnitOfWork } from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { patientImages } from '../../dist/backend/application/use-cases/patients/patient-images.js'

// Disposable test data and limits only. No policy is wired into normal local or VPS startup.
export async function sampleImage(background = '#13756a') {
  return sharp({ create: { width: 480, height: 300, channels: 3, background } })
    .withExif({ IFD0: { Artist: 'CF-FAKE-IMAGE-METADATA' } })
    .jpeg()
    .toBuffer()
}
export async function sanitize(bytes, limit) {
  const b = Buffer.from(bytes)
  if (
    b.length > limit ||
    !(
      b.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
      b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    )
  )
    return null
  try {
    const raw = sharp(b, { failOn: 'warning', limitInputPixels: 4000000 })
    const meta = await raw.metadata()
    if (!['png', 'jpeg'].includes(meta.format) || (meta.pages ?? 1) !== 1) return null
    const original = await raw.rotate().png().toBuffer()
    if (original.length > limit) return null
    const thumbnail = await sharp(original)
      .resize(160, 160, { fit: 'inside', withoutEnlargement: true })
      .png()
      .toBuffer()
    return { original, thumbnail }
  } catch {
    return null
  }
}

export async function seedRestorableImage(pool, epoch) {
  const uow = new PgUnitOfWork(pool)
  const {
    rows: [subject]
  } = await pool.query(`SELECT p.id AS "patientId",p.version AS "patientVersion",
    u.id AS "accountId",w.id AS "stationId" FROM patients p,users u,workstations w
    WHERE p.internal_code='CF7-01' AND u.username='reception' AND w.fingerprint=repeat('a',64)`)
  const { patientId, patientVersion, accountId, stationId } = subject
  const retainUntil = Date.now() + 3600000
  const store = new PgPatientImages(
    uow.resolve,
    async (_tx, session, id, current) =>
      current === epoch && session === accountId && id === patientId
        ? {
            accountId,
            stationId,
            patientId,
            position: 'RECEPTION',
            grants: ['ADD', 'DELETE'],
            policy: { retainUntil, maxBytes: 100000 }
          }
        : null,
    sanitize
  )
  const service = patientImages(uow, store)
  const target = { patientId, patientVersion }
  assert.deepEqual(
    await service.change(accountId, { ...target, imageVersion: 0, action: 'ADD', bytes: await sampleImage() }),
    { version: 1 }
  )
  return async () =>
    assert.deepEqual(
      await service.change(accountId, {
        ...target,
        imageVersion: 1,
        action: 'DELETE',
        reason: 'Xóa ảnh thử trước bản sao thứ hai'
      }),
      { version: 2 }
    )
}

export const imageState = `SELECT i.version,i.original IS NULL AND i.thumbnail IS NULL AND i.expires_at IS NULL AS cleared,
  ARRAY(SELECT action FROM patient_image_events WHERE patient_id=p.id ORDER BY id) AS actions
  FROM patient_identity_images i JOIN patients p ON p.id=i.patient_id WHERE p.internal_code='CF7-01'`
export async function checkBackupImage(client, deleted) {
  const { rows } = await client.query(imageState)
  assert.deepEqual(rows, [
    deleted
      ? { version: 2, cleared: true, actions: ['ADD', 'DELETE'] }
      : { version: 1, cleared: false, actions: ['ADD'] }
  ])
}
