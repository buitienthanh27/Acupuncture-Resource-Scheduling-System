import express from 'express'
import { z } from 'zod'
import type { priceManagement } from '../../application/use-cases/reporting/price-management.js'
import { DomainError } from '../../domain/shared/domain-error.js'
const period = z.strictObject({ from: z.iso.date(), to: z.iso.date() })
const vnd = z.string().regex(/^(0|[1-9][0-9]{0,18})$/)
const time = z.number().int().min(0).max(8640000000000000)
const version = z.number().int().nonnegative()
const query = z.strictObject({
  sourceId: z.uuid().optional(),
  type: z.enum(['CORRECT', 'FILL']),
  priceId: z.uuid(),
  version,
  from: time,
  until: time,
  amountVnd: vnd
})
const config = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('RATE'),
    version,
    kind: z.enum(['EXAM', 'PROCEDURE', 'MACHINE']),
    target: z.uuid().nullable(),
    amountVnd: vnd,
    from: time
  }),
  z.strictObject({
    type: z.literal('POLICY'),
    version,
    mode: z.enum(['A', 'C']),
    phases: z.record(z.uuid(), z.enum(['DIRECT', 'SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT']))
  })
])
const hex = z.string().regex(/^[a-f0-9]{64}$/)
export function serviceValuesRouter(api: ReturnType<typeof priceManagement>) {
  const r = express.Router()
  const json = express.json({ limit: '32kb' })
  r.get('/reports/services', async (req, res) => {
    const { from, to } = period.parse(req.query)
    res.json(await api.view(res.locals.actor, from, to))
  })
  r.post('/reports/services/export', json, async (req, res) => {
    const { from, to, snapshotId: expected } = period.extend({ snapshotId: hex.optional() }).parse(req.body)
    const abort = new AbortController()
    res.once('close', () => abort.abort())
    const { bytes, exportId, revision, snapshotId } = await api.export(
      res.locals.actor,
      from,
      to,
      abort.signal,
      expected
    )
    if (abort.signal.aborted) return
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'X-Export-Id': exportId,
      'X-Report-Revision': revision,
      'X-Report-Snapshot': snapshotId,
      'Content-Disposition': 'attachment; filename="ClinicFlow-Services-' + from + '-' + to + '.xlsx"'
    })
    res.end(bytes)
  })
  r.post('/reports/services/:exportId/saved', json, async (req, res) => {
    const proof = hex.safeParse(req.get('X-ClinicFlow-Save'))
    if (!proof.success) throw new DomainError('FORBIDDEN')
    const { sha256 } = z.strictObject({ sha256: hex }).parse(req.body)
    await api.confirmSave(res.locals.actor, {
      exportId: z.uuid().parse(req.params.exportId),
      sha256,
      proof: proof.data
    })
    res.sendStatus(204)
  })
  r.post('/prices/configure', json, async (req, res) => {
    await api.configure(res.locals.actor, config.parse(req.body))
    res.sendStatus(204)
  })
  r.post('/prices/preview', json, async (req, res) => {
    res.json(await api.preview(res.locals.actor, query.parse(req.body)))
  })
  r.post('/prices/confirm', json, async (req, res) => {
    const { target, token, reason } = z
      .strictObject({ target: query, token: hex, reason: z.string().trim().max(500).optional() })
      .parse(req.body)
    res.json(await api.confirm(res.locals.actor, target, token, reason))
  })
  return r
}
