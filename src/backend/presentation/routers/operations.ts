import type { GetRecoveryReview, ReconcileRecovery } from '../../application/use-cases/identity/recovery.js'
import express, { type ErrorRequestHandler } from 'express'
import { z } from 'zod'
import { DomainError } from '../../domain/shared/domain-error.js'
import type {
  AcknowledgeIncident,
  ReadOperationalStatus,
  SetBackupThreshold
} from '../../application/use-cases/identity/operations.js'

export function operationsRouter(
  status: ReadOperationalStatus,
  threshold: SetBackupThreshold,
  ack: AcknowledgeIncident,
  review: GetRecoveryReview,
  reconcile: ReconcileRecovery,
  authenticate: () => Promise<string | null>,
  denied: (id: string) => Promise<void>,
  afterRelease: () => Promise<void>
) {
  const router = express.Router()
  const paths = ['/ops/status', '/ops/backup-space-threshold', '/ops/acknowledge']
  router.use(paths, async (req, res, next) => {
    const actor = await authenticate()
    if (!actor) throw new DomainError('UNAUTHENTICATED')
    res.locals.actor = actor
    z.strictObject({}).parse(req.query)
    next()
  })
  router.get(paths[0]!, async (_req, res) => {
    res.json(await status.execute(res.locals.actor))
  })
  router.patch(paths[1]!, express.json({ limit: '4kb' }), async (req, res) => {
    const body = z
      .strictObject({
        minimumFreeGB: z.int32().positive(),
        expectedBackupConfigVersion: z.int32().positive(),
        epoch: z.uuid(),
        reason: z.string().trim().min(1).max(255)
      })
      .parse(req.body)
    res.json(await threshold.execute(res.locals.actor, z.uuid().parse(req.get('Idempotency-Key')), body))
  })
  router.post(paths[2]!, express.json({ limit: '2kb' }), async (req, res) => {
    const input = z
      .strictObject({
        epoch: z.uuid(),
        channel: z.enum(['app', 'postgres', 'disk', 'backup', 'wal', 'offsite']),
        since: z.int().positive()
      })
      .parse(req.body)
    res.json(await ack.execute(res.locals.actor, z.uuid().parse(req.get('Idempotency-Key')), input))
  })
  const proof = z.strictObject({
    epoch: z.uuid(),
    version: z.string().length(64),
    reason: z.string().trim().min(1).max(255)
  })
  router.get('/ops/recovery', async (req, res) => {
    z.strictObject({}).parse(req.query)
    res.json(await review.execute())
  })
  router.post('/ops/recovery/reconcile', express.json({ limit: '4kb' }), async (req, res) => {
    const checked = proof.extend({
      item: z.strictObject({
        key: z.string().min(1).max(80),
        match: z.boolean(),
        evidence: z.string().trim().min(1).max(255)
      })
    })
    res.json(await reconcile.execute(checked.parse(req.body)))
  })
  router.post('/ops/recovery/release', express.json({ limit: '2kb' }), async (req, res) => {
    const result = await reconcile.execute(proof.parse(req.body))
    if (result.released) await afterRelease()
    res.json(result)
  })
  const errors: ErrorRequestHandler = async (err, _req, res, next) => {
    const code =
      err instanceof z.ZodError || ['entity.parse.failed', 'entity.too.large'].includes(err?.type)
        ? 'INVALID_DATA'
        : err instanceof DomainError
          ? err.code
          : null
    if (!code) return next(err)
    if (code === 'FORBIDDEN') await denied(res.locals.requestId)
    const codes: Record<string, number> = {
      UNAUTHENTICATED: 401,
      FORBIDDEN: 403,
      STALE_REVISION: 409,
      RECOVERY_REQUIRED: 409,
      RECOVERY_UNRESOLVED: 409,
      IDEMPOTENCY_KEY_REUSED: 409,
      CATALOG_UNAVAILABLE: 503
    }
    res.status(codes[code] ?? 422).json({
      error: { code, message: 'Không thể xử lý thông tin hệ thống.', details: [] },
      requestId: res.locals.requestId
    })
  }
  router.use([...paths, '/ops/recovery'], errors)
  return router
}
