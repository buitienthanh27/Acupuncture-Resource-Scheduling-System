import { serviceValuesRouter } from './service-values.js'
import express, { type ErrorRequestHandler } from 'express'
import { z } from 'zod'
import { DomainError } from '../../domain/shared/domain-error.js'
import type { ConfirmDailySave } from '../../application/use-cases/reporting/confirm-save.js'
import type {
  ExportDailyTreatmentExcel,
  PreviewDailyTreatment
} from '../../application/use-cases/reporting/daily-export.js'
import type { ExportOperationalKpis } from '../../application/use-cases/reporting/export-kpis.js'
import type { GetOperationalKpis } from '../../application/use-cases/reporting/operational-kpis.js'
import type { GetAuditLog, GetCourseOverruns, GetPendingExports } from '../../application/use-cases/reporting/lists.js'
import type { Discharges } from '../../application/use-cases/reporting/discharges.js'

const instant = z.iso
  .datetime({ offset: true })
  .transform((t) => Date.parse(t))
  .pipe(z.number().int())
const period = z.strictObject({ from: instant, to: instant })
const range = z.union([
  period,
  z.strictObject({ date: z.iso.date() }).transform(({ date }) => {
    const from = Date.parse(date + 'T00:00:00+07:00')
    return { from, to: from + 86400000 }
  })
])
const audit = period.extend({
  actorId: z.uuid().optional(),
  action: z.string().min(1).max(80).optional(),
  entityType: z.string().min(1).max(64).optional(),
  after: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50)
})
const daily = z.strictObject({ date: z.iso.date(), employeeId: z.uuid().optional(), procedureId: z.uuid().optional() })
const discharge = z.strictObject({
  from: z.iso.date(),
  to: z.iso.date(),
  status: z.enum(['ALL', 'WAITING', 'DISCHARGED']).default('ALL')
})
const ordered = (q: { from: string; to: string }) => q.from <= q.to
const courses = z.strictObject({
  patient: z.string().trim().min(1).max(120).optional(),
  courseNo: z.coerce.number().int().positive().max(2147483647).optional(),
  patientId: z.uuid().optional(),
  courseId: z.uuid().optional(),
  status: z.enum(['PENDING_INITIAL_EXAM', 'ACTIVE', 'COMPLETED', 'CANCELLED']).optional(),
  after: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50)
})

export function reportsRouter(
  api: {
    services?: Parameters<typeof serviceValuesRouter>[0]
    discharges: Discharges
    metrics: GetOperationalKpis
    kpiFile: ExportOperationalKpis
    audit: GetAuditLog
    preview: PreviewDailyTreatment
    daily: ExportDailyTreatmentExcel
    saved: ConfirmDailySave
    overruns: GetCourseOverruns
    pending: GetPendingExports
  },
  authenticate: () => Promise<string | null>,
  denied: (id: string) => Promise<void>
) {
  const router = express.Router()
  router.use(['/reports', '/audit-logs', '/prices'], async (_req, res, next) => {
    res.setHeader('Cache-Control', 'private, no-store')
    const actor = await authenticate()
    if (!actor) throw new DomainError('UNAUTHENTICATED')
    res.locals.actor = actor
    next()
  })
  if (api.services) router.use(serviceValuesRouter(api.services))
  router.get('/reports/kpis', async (req, res) => {
    const abort = new AbortController()
    res.once('close', () => abort.abort())
    res.json(await api.metrics.execute(res.locals.actor, range.parse(req.query), abort.signal))
  })
  router.get('/reports/kpis.xlsx', async (req, res) => {
    const abort = new AbortController()
    res.once('close', () => abort.abort())
    const { bytes, exportId } = await api.kpiFile.execute(res.locals.actor, range.parse(req.query), abort.signal)
    if (abort.signal.aborted) return
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', 'attachment; filename="ClinicFlow-KPI.xlsx"')
    res.setHeader('X-Export-Id', exportId)
    res.setHeader('Content-Length', bytes.byteLength)
    res.end(bytes)
  })
  router.get('/audit-logs', async (req, res) => {
    res.json(await api.audit.execute(res.locals.actor, audit.parse(req.query)))
  })
  router.get('/reports/discharges', async (req, res) => {
    const { page, ...q } = discharge
      .extend({ page: z.coerce.number().int().min(1).max(50000).default(1), courseId: z.uuid().optional() })
      .refine(ordered)
      .parse(req.query)
    res.json(await api.discharges.list(res.locals.actor, q, page))
  })
  router.get('/reports/discharges.xlsx', async (req, res) => {
    const q = discharge.refine(ordered).parse(req.query)
    const abort = new AbortController()
    res.once('close', () => abort.abort())
    const { bytes, exportId } = await api.discharges.export(res.locals.actor, q, abort.signal)
    if (abort.signal.aborted) return
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="ClinicFlow-Discharges-' + q.from + '-' + q.to + '.xlsx"'
    )
    res.setHeader('X-Export-Id', exportId)
    res.setHeader('Content-Length', bytes.byteLength)
    res.end(bytes)
  })
  router.get('/reports/course-overruns', async (req, res) => {
    res.json(await api.overruns.execute(res.locals.actor, courses.parse(req.query)))
  })
  router.get('/reports/daily-executions/pending', async (req, res) => {
    z.strictObject({}).parse(req.query)
    res.json(await api.pending.execute(res.locals.actor))
  })
  router.get('/reports/daily-executions', async (req, res) => {
    const { page, ...filter } = daily
      .extend({ page: z.coerce.number().int().positive().max(50000).default(1) })
      .parse(req.query)
    const abort = new AbortController()
    res.once('close', () => abort.abort())
    res.json(await api.preview.execute(res.locals.actor, filter, abort.signal, page))
  })
  router.get('/reports/daily-executions.xlsx', async (req, res) => {
    const query = daily.parse(req.query)
    const abort = new AbortController()
    res.once('close', () => abort.abort())
    if (res.destroyed) return
    const { bytes, exportId } = await api.daily.execute(res.locals.actor, query, abort.signal)
    if (abort.signal.aborted) return
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', 'attachment; filename="ClinicFlow-Daily-' + query.date + '.xlsx"')
    res.setHeader('X-Export-Id', exportId)
    res.setHeader('Content-Length', bytes.byteLength)
    res.end(bytes)
  })
  router.post('/reports/daily-executions/:exportId/saved', express.json({ limit: '1kb' }), async (req, res) => {
    const hex = z.string().regex(/^[a-f0-9]{64}$/)
    const proof = hex.safeParse(req.get('X-ClinicFlow-Save'))
    if (!proof.success) throw new DomainError('FORBIDDEN')
    const { sha256 } = z.strictObject({ sha256: hex }).parse(req.body)
    await api.saved.execute(res.locals.actor, {
      exportId: z.uuid().parse(req.params.exportId),
      sha256,
      proof: proof.data
    })
    res.sendStatus(204)
  })
  const errors: ErrorRequestHandler = async (err, _req, res, next) => {
    if (res.destroyed) return
    const code =
      err instanceof z.ZodError || ['entity.parse.failed', 'entity.too.large'].includes(err?.type)
        ? 'INVALID_DATA'
        : err instanceof DomainError
          ? err.code
          : null
    if (!code) return next(err)
    if (code === 'FORBIDDEN') await denied(res.locals.requestId)
    const status: Record<string, number> = {
      EXPORT_LIMIT_EXCEEDED: 413,
      UNAUTHENTICATED: 401,
      FORBIDDEN: 403,
      STALE_REVISION: 409,
      CATALOG_UNAVAILABLE: 503
    }
    res
      .status(status[code] ?? 422)
      .json({ error: { code, message: 'Chưa thể tạo báo cáo.', details: [] }, requestId: res.locals.requestId })
  }
  router.use(['/reports', '/audit-logs', '/prices'], errors)
  return router
}
