import express from 'express'
import { z } from 'zod'
import type { patientImages } from '../../application/use-cases/patients/patient-images.js'
import { DomainError } from '../../domain/shared/domain-error.js'

const target = z.strictObject({ patientId: z.uuid(), patientVersion: z.int().positive() })
const revision = target.extend({ imageVersion: z.int().nonnegative() })
const command = z.discriminatedUnion('action', [
  revision.extend({ action: z.enum(['ADD', 'REPLACE']), bytes: z.base64().min(4) }),
  revision.extend({ action: z.literal('DELETE'), reason: z.string().trim().max(256) })
])
const read = revision.extend({ size: z.enum(['VIEW', 'THUMBNAIL']) })

export function patientImageRouter<Credential>(
  bind: (credential: Credential, activity: boolean) => ReturnType<typeof patientImages>
) {
  const router = express.Router({ strict: true, caseSensitive: true })
  router.use((req, res, next) => {
    res.set({
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin'
    })
    const viewer = req.get('X-ClinicFlow-Viewer')
    if (!viewer || viewer !== res.locals.credential.subject) throw new DomainError('UNAUTHENTICATED')
    next()
  })
  const small = express.json({ limit: '2kb', inflate: false })
  router.post('/access', small, async (req, res) => {
    res.json(await bind(res.locals.credential, false).access(res.locals.credential.subject, target.parse(req.body)))
  })
  router.post('/change', express.json({ limit: '2mb', inflate: false }), async (req, res) => {
    const input = command.parse(req.body)
    const data = input.action === 'DELETE' ? input : { ...input, bytes: Buffer.from(input.bytes, 'base64') }
    res.json(await bind(res.locals.credential, true).change(res.locals.credential.subject, data))
  })
  router.post('/read', small, async (req, res) => {
    const { size, ...input } = read.parse(req.body)
    const bytes = await bind(res.locals.credential, true).read(res.locals.credential.subject, input, size)
    res.set({ 'Content-Type': 'image/png', 'Content-Security-Policy': "default-src 'none'; sandbox" })
    res.end(Buffer.from(bytes))
  })
  router.post('/history', small, async (req, res) => {
    res.json(await bind(res.locals.credential, true).history(res.locals.credential.subject, target.parse(req.body)))
  })
  return router
}
