import type { RecordDeskHandover } from '../../application/use-cases/identity/record-desk-handover.js'
import express from 'express'
import { z } from 'zod'
import { DomainError } from '../../domain/shared/domain-error.js'
import { positions, deliveryGrants, paperGrants, workbookGrants } from '../../domain/identity/positions.js'
import type {
  ActiveSessions,
  ReadDirectory,
  SaveWebAccount,
  WorkflowSettings
} from '../../application/use-cases/identity/web-admin.js'

const version = z.int32().positive()
const grant = z.strictObject({
  position: z.enum(positions),
  templateId: z.uuid().nullable(),
  templateVersion: version.nullable(),
  medicalStaff: z.boolean(),
  permissions: z
    .array(
      z.enum([
        'MEASURE',
        'REVIEW_CATEGORY',
        'COMPLETE_RECORD',
        'CONFIRM_FOR_OTHER',
        'RECORD_DISCHARGE',
        'CLOSE_COURSE',
        'APPROVE_RESUME',
        'INTERRUPT',
        'ACK_OVERRUN',
        'DISPATCH_MODE',
        'RESUME_AUTO',
        ...workbookGrants,
        ...paperGrants,
        ...deliveryGrants,
        'PAPER_VERIFY',
        'HISTORY_VERIFY'
      ])
    )
    .max(21 + deliveryGrants.length)
})
export const account = z.strictObject({
  username: z.string().trim().min(1).max(64),
  displayName: z.string().trim().min(1).max(120),
  employeeId: z.uuid().nullable(),
  roles: z.array(z.enum(['ADMIN', 'TEAM_LEAD'])).max(2),
  grants: z.array(grant).max(6)
})
const settings = z.strictObject({
  version,
  epoch: z.uuid(),
  pendingDrafts: z.number().int().nonnegative().optional(),
  qr: z.boolean(),
  drafts: z.boolean(),
  simulation: z.boolean(),
  services: z.boolean().optional(),
  allocation: z.boolean().optional(),
  history: z.boolean(),
  days: version,
  basis: z.enum(['CALENDAR', 'TREATMENT'])
})

// The local portal is the only host with the authenticated management channel.
// Protected device enrollment and Owner handover are never exposed here.
export function webAdminRouter(
  directory: ReadDirectory,
  save: SaveWebAccount,
  sessions: ActiveSessions,
  options: WorkflowSettings,
  desk: RecordDeskHandover,
  publish: () => void
) {
  const router = express.Router({ strict: true, caseSensitive: true })
  const json = express.json({ limit: '12kb' })
  // The legacy editor does not validate web positions. Only the read and password routes are shared.
  router.post('/users', () => {
    throw new DomainError('FORBIDDEN')
  })
  router.patch('/users/:id', () => {
    throw new DomainError('FORBIDDEN')
  })
  router.post('/system/accounts/:id/lock', json, async (req, res) => {
    const { expectedVersion } = z.strictObject({ expectedVersion: version }).parse(req.body)
    await save.lock(res.locals.hash, z.uuid().parse(req.params.id), expectedVersion)
    res.sendStatus(204)
  })
  router.get('/system/accounts', async (_req, res) => res.json(await directory.execute(res.locals.hash)))
  router.post('/system/accounts', json, async (req, res) =>
    res.status(201).json(await save.execute(res.locals.hash, account.parse(req.body)))
  )
  router.patch('/system/accounts/:id', json, async (req, res) => {
    const { expectedVersion, active, ...profile } = account
      .extend({ expectedVersion: version, active: z.boolean() })
      .parse(req.body)
    res.json(
      await save.execute(res.locals.hash, profile, { id: z.uuid().parse(req.params.id), expectedVersion, active })
    )
  })
  router.get('/system/sessions', async (_req, res) => res.json(await sessions.execute(res.locals.hash)))
  router.delete('/system/sessions/:id', async (req, res) => {
    await sessions.execute(res.locals.hash, z.uuid().parse(req.params.id))
    res.sendStatus(204)
  })
  router.get('/system/features', async (_req, res) => {
    res.json(await options.features(res.locals.hash, 'events:board'))
  })
  router.get('/system/record-desk', async (_req, res) => res.json(await desk.preview(res.locals.hash)))
  router.post('/system/record-desk', express.json({ limit: '1mb' }), async (req, res) => {
    const command = z
      .strictObject({
        expectedRecoveryEpoch: z.uuid(),
        expectedConfigVersion: version,
        dedicated: z.boolean(),
        confirmed: z.array(z.strictObject({ visitId: z.uuid(), id: z.uuid(), version, recipientId: z.uuid() }))
      })
      .parse(req.body)
    const result = await desk.change(res.locals.hash, z.uuid().parse(req.get('Idempotency-Key')), command)
    if (result.changed) publish()
    res.json(result.receipt)
  })
  router.get('/system/settings', async (_req, res) => res.json(await options.execute(res.locals.hash)))
  router.patch('/system/settings', json, async (req, res) => {
    const result = await options.execute(res.locals.hash, settings.parse(req.body))
    publish()
    res.json(result)
  })
  router.use(['/intake/history', '/simulations'], async (req, res, next) => {
    const simulation = req.baseUrl.endsWith('/simulations')
    const flags = await options.features(res.locals.hash, simulation ? 'simulations:run' : 'history:preview')
    if (simulation ? !flags.simulation : !flags.history) throw new DomainError('FEATURE_DISABLED')
    next()
  })
  return router
}
