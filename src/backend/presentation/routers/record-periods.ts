import express, { type Response } from 'express'
import { z } from 'zod'
import type { WebCredential } from '../../application/use-cases/identity/web-sessions.js'
import type { RecordExports } from '../../application/use-cases/reporting/record-exports.js'

const key = z.strictObject({ patientId: z.uuid(), courseId: z.uuid() })
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const issue = key.extend({ epoch: z.uuid(), start: z.iso.date(), end: z.iso.date(), contentId: hash })
const download = key.extend({ exportId: z.uuid() })
const confirm = download.extend({ sha256: hash, proof: z.string().min(1).max(2048) })

function cancellation(res: Response) {
  const controller = new AbortController()
  res.once('close', () => {
    if (!res.writableFinished) controller.abort()
  })
  return controller.signal
}
function send(res: Response, result: { exportId: string; sha256: string; bytes: Uint8Array }) {
  if (res.destroyed) return
  res.set({
    'Content-Disposition': 'attachment',
    'Content-Type': 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    'X-ClinicFlow-Export': result.exportId,
    'X-ClinicFlow-SHA256': result.sha256
  })
  res.send(Buffer.from(result.bytes))
}

// Identifiers stay out of URLs and access logs. POSTs use the existing station CSRF guard.
export function periodRouter(bind: (credential: WebCredential) => { service: RecordExports; actor: string }) {
  const router = express.Router({ strict: true, caseSensitive: true })
  const json = express.json({ limit: '4kb' })
  router.post('/record-periods/list', json, async (req, res) => {
    const { actor, service } = bind(res.locals.credential)
    res.json(await service.list(actor, key.parse(req.body)))
  })
  router.post('/record-periods/issue', json, async (req, res) => {
    const { actor, service } = bind(res.locals.credential)
    const requestId = z.uuid().parse(req.get('Idempotency-Key'))
    send(res, await service.issue(actor, { ...issue.parse(req.body), requestId }, cancellation(res)))
  })
  router.post('/record-periods/download', json, async (req, res) => {
    const { actor, service } = bind(res.locals.credential)
    const { exportId, ...course } = download.parse(req.body)
    send(res, await service.download(actor, course, exportId, cancellation(res)))
  })
  router.post('/record-periods/confirm', json, async (req, res) => {
    const { actor, service } = bind(res.locals.credential)
    const { exportId, sha256, proof, ...course } = confirm.parse(req.body)
    await service.confirm(actor, course, { exportId, sha256, proof })
    res.sendStatus(204)
  })
  return router
}
