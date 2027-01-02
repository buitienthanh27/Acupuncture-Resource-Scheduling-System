import express from 'express'
import { z } from 'zod'
import type { LegacyTarget } from '../../application/ports/clinical/legacy-entry.js'
import type { ConfirmLegacyEntry } from '../../application/use-cases/patients/legacy-entry.js'

const target = z.strictObject({ patientId: z.uuid(), courseId: z.uuid(), visitId: z.uuid(), day: z.iso.date() })
const confirmation = target.extend({
  sourceId: z.uuid(),
  field: z.enum(['method', 'employee', 'time']),
  revision: z.string().min(1).max(120),
  expectedRecoveryEpoch: z.uuid(),
  expectedConfigVersion: z.int32().positive(),
  compared: z.literal(true)
})

export function legacyEntryRouter<Credential>(api: {
  days(credential: Credential): Promise<unknown>
  list(credential: Credential, input: LegacyTarget): Promise<unknown>
  confirm(credential: Credential, input: ConfirmLegacyEntry): Promise<unknown>
}) {
  const router = express.Router({ strict: true, caseSensitive: true })
  const json = express.json({ limit: '4kb' })
  // Keep patient identifiers out of URLs. Copying itself has no endpoint.
  router.post('/legacy-entry/days', json, async (req, res) => {
    z.strictObject({}).parse(req.body)
    res.json(await api.days(res.locals.credential))
  })
  router.post('/legacy-entry/fields', json, async (req, res) => {
    res.json(await api.list(res.locals.credential, target.parse(req.body)))
  })
  router.post('/legacy-entry/confirm', json, async (req, res) => {
    const key = z.uuid().parse(req.get('Idempotency-Key'))
    res.json(await api.confirm(res.locals.credential, { ...confirmation.parse(req.body), key }))
  })
  return router
}
