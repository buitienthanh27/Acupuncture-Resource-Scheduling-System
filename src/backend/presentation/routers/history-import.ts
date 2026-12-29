import express, { type Request, type RequestHandler, type Router } from 'express'
import { z } from 'zod'
import type { RecordRetroactiveSession } from '../../application/use-cases/patients/record-retroactive-session.js'
import type { Identity } from '../../application/ports/clinical/intake.js'
import type {
  PreviewTreatmentHistory,
  ConfirmTreatmentHistory
} from '../../application/use-cases/patients/history-import.js'
import type { SheetRow } from '../../domain/clinical/history-import.js'
import { requireFact } from '../../domain/clinical/intake.js'

export interface HistoryApi {
  paper: RecordRetroactiveSession
  preview: PreviewTreatmentHistory
  confirm: ConfirmTreatmentHistory
  template(actor: string): Promise<Buffer>
  read(file: Buffer): Promise<SheetRow[]>
  digest(file: string): string
  authorize(
    actor: string,
    operation: 'print:operational' | 'backfill:write' | 'history:preview' | 'history:verify' | 'history:confirm'
  ): Promise<void>
}
const mapping = z.strictObject({
  employeeId: z.uuid(),
  data: z.array(
    z.strictObject({
      row: z.int().nonnegative(),
      id: z.uuid(),
      status: z.enum(['ACTIVE', 'COMPLETED']),
      courseId: z.uuid().nullable()
    })
  ),
  steps: z.array(z.strictObject({ row: z.int().nonnegative(), employeeId: z.uuid() }))
})
const digest = z.string().regex(/^[0-9a-f]{64}$/)
const envelope = z.strictObject({
  file: z
    .base64()
    .min(4)
    .max(14 * 1024 * 1024)
})
const write = envelope.extend({
  reason: z.string().trim().min(1).max(255),
  expectedRecoveryEpoch: z.uuid(),
  expectedConfigVersion: z.int32().positive(),
  decisions: z
    .array(
      z.strictObject({
        token: digest,
        group: digest,
        acknowledgeOverrun: z.boolean(),
        mapping: mapping.optional()
      })
    )
    .min(1)
})
const field = z.string().trim().min(1).max(100)
const local = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
const paperVisit = z.strictObject({
  patientId: z.uuid(),
  courseId: z.uuid(),
  reference: field.toUpperCase(),
  diagnosis: field,
  sourceRef: field,
  originalConfirmer: field,
  outcome: z.enum(['Hoàn tất', 'Gián đoạn tính buổi', 'Gián đoạn bảo lưu']),
  items: z
    .array(
      z.strictObject({
        method: field,
        start: local,
        end: local,
        outcome: z.enum(['Hoàn tất', 'Gián đoạn']),
        people: z.array(z.strictObject({ code: field, role: z.enum(['Trực tiếp', 'Giám sát', 'Cả hai']) })).min(1)
      })
    )
    .min(1)
})
const paper = z.union([
  z.strictObject({ op: z.literal('preview'), visit: paperVisit }),
  write
    .omit({ file: true })
    .extend({ op: z.enum(['verify', 'confirm']), visit: paperVisit, decisions: write.shape.decisions.length(1) })
])

const blankSheet = { format: 'A4', template: 'CLINICFLOW-PAPER-1', lines: 6 }
function submitPaper(req: Request, actor: string, body: z.infer<typeof paper>, service: RecordRetroactiveSession) {
  const command =
    body.op === 'preview'
      ? undefined
      : {
          verify: body.op === 'verify',
          decision: body.decisions[0]!,
          user: {
            actor,
            key: z.string().min(1).max(128).parse(req.get('Idempotency-Key')),
            epoch: body.expectedRecoveryEpoch,
            expectedConfigVersion: body.expectedConfigVersion,
            reason: body.reason
          }
        }

  return service.execute(actor, body.visit, command)
}

export function mountHistory(router: Router, auth: RequestHandler, api: HistoryApi) {
  router.get('/ops/print-sheet', auth, async (req, res) => {
    z.strictObject({}).parse(req.query)
    await api.authorize(res.locals.actor, 'print:operational')
    res.set('Cache-Control', 'private, no-store').json(blankSheet)
  })
  const backfill = '/ops/retroactive-sessions'
  router.get(backfill + '/options', auth, async (req, res) => {
    const { patientId } = z.strictObject({ patientId: z.uuid() }).parse(req.query)
    res.set('Cache-Control', 'private, no-store').json(await api.paper.options(res.locals.actor, patientId))
  })
  router.post(backfill, auth, express.json({ limit: '128kb' }), async (req, res) => {
    const actor = res.locals.actor
    const body = paper.parse(req.body)
    res.set('Cache-Control', 'private, no-store').json(await submitPaper(req, actor, body, api.paper))
  })
  mountWorkbook(router, auth, () => ({ api }))
}

type Operation = 'template' | 'preview' | 'verify' | 'confirm' | 'errors'
interface Workbook {
  paper?: RecordRetroactiveSession
  api: Pick<HistoryApi, 'template' | 'preview' | 'confirm' | 'read' | 'digest' | 'authorize'>
  actor?: string
  finish?: (source: string, status: string, count: number) => Promise<void>
}
type OpenWorkbook<Credential> = (credential: Credential, op: Operation | 'print', paper?: boolean) => Promise<Workbook>
export function webWorkbookRouter<Credential>(open: OpenWorkbook<Credential>) {
  const router = express.Router()
  const base = '/intake/paper'
  router.use(base, (req, res, next) => {
    res.set('Cache-Control', 'private, no-store')
    const credential = res.locals.credential
    requireFact(
      !!credential?.fingerprint && !!credential.subject && req.get('X-ClinicFlow-Viewer') === credential.subject,
      'FORBIDDEN'
    )
    next()
  })
  router.get(base + '/print', async (req, res) => {
    const { finish } = await open(res.locals.credential, 'print', true)
    z.strictObject({}).parse(req.query)
    await finish?.(blankSheet.template, 'OK', 0)
    res.json(blankSheet)
  })
  router.get(base + '/patients', async (req, res) => {
    const { actor, paper: service, finish } = await open(res.locals.credential, 'preview', true)
    requireFact(service && actor, 'FORBIDDEN')
    const { q } = z.strictObject({ q: z.string().trim().min(1).max(120) }).parse(req.query)
    const value = await service.search(actor, q)
    await finish?.('SEARCH', 'OK', value.length)
    res.json({ value })
  })
  router.get(base + '/options', async (req, res) => {
    const { actor, paper: service, finish } = await open(res.locals.credential, 'preview', true)
    requireFact(service && actor, 'FORBIDDEN')
    const { patientId } = z.strictObject({ patientId: z.uuid() }).parse(req.query)
    const data = await service.options(actor, patientId)
    await finish?.('OPTIONS', 'OK', data.courses.length)
    res.json(data)
  })
  for (const op of ['preview', 'verify', 'confirm'] as const) {
    router.post(
      base + '/' + op,
      async (_req, res, next) => {
        res.locals.paperScope = await open(res.locals.credential, op, true)
        next()
      },
      express.json({ limit: '128kb' }),
      async (req, res) => {
        const { actor, paper: service, finish, api } = res.locals.paperScope as Workbook
        requireFact(service && actor, 'FORBIDDEN')
        const body = paper.parse(req.body)
        requireFact(body.op === op, 'FORBIDDEN')
        const source = api.digest(JSON.stringify(body.visit))
        const result = await submitPaper(req, actor, body, service).catch(async (error) => {
          await finish?.(source, 'FAILED', 0)
          throw error
        })
        const status =
          'results' in result
            ? (result.results[0]?.status ?? 'REJECTED')
            : result.groups.some((g) => g.problems.length)
              ? 'HAS_ERRORS'
              : 'OK'
        await finish?.(source, status, body.visit.items.length)
        res.json(result)
      }
    )
  }
  router.use(base, () => requireFact(false, 'FORBIDDEN'))
  router.use('/intake/history', (_req, res, next) => {
    res.set('Cache-Control', 'private, no-store')
    requireFact(!!res.locals.credential?.fingerprint, 'FORBIDDEN')
    next()
  })
  mountWorkbook(router, (_req, _res, next) => next(), open, true)
  // Never fall through to the desk router, including unsupported methods.
  router.use('/intake/history', () => {
    requireFact(false, 'FORBIDDEN')
  })
  return router
}

function mountWorkbook<Credential>(
  router: Router,
  auth: RequestHandler,
  open: OpenWorkbook<Credential> | (() => Workbook),
  web = false
) {
  const base = '/intake/history/'
  router.get(base + 'template', auth, async (_req, res) => {
    const { api, actor, finish } = await open(res.locals.credential, 'template')
    const file = await api.template(actor ?? res.locals.actor).catch(async (error) => {
      await finish?.('TEMPLATE_V1', 'FAILED', 0)
      throw error
    })
    await finish?.('TEMPLATE_V1', 'OK', 0)
    res.attachment('ClinicFlow-History-v1.xlsx').send(file)
  })
  const operations: Exclude<Operation, 'template'>[] = ['preview', 'verify', 'confirm']
  if (web) operations.push('errors')
  for (const op of operations) {
    router.post(
      base + op,
      auth,
      async (_req, res, next) => {
        const workbook = await open(res.locals.credential, op)
        res.locals.workbook = workbook
        if (!web)
          await workbook.api.authorize(
            res.locals.actor,
            ('history:' + op) as 'history:preview' | 'history:verify' | 'history:confirm'
          )
        next()
      },
      express.json({ limit: '16mb' }),
      async (req, res) => {
        const { api, actor = res.locals.actor, finish } = res.locals.workbook as Workbook
        const preview = op === 'errors' || op === 'preview' || (op === 'verify' && req.body?.decisions === undefined)
        const { file } = preview ? envelope.parse(req.body) : write.parse(req.body)
        const bytes = Buffer.from(file, 'base64')
        requireFact(bytes.toString('base64') === file, 'INVALID_WORKBOOK')
        const source = api.digest(file)
        const prepare = async () => {
          const input = { rows: await api.read(bytes), digest: source }
          if (preview) {
            const result = await api.preview.execute(actor, input, op === 'verify')
            const invalid = result.groups.filter((g) => g.problems.length).length
            const payload =
              op === 'errors'
                ? {
                    file: source,
                    groups: result.groups.map(({ group, code, problems }) => ({ group, code, problems }))
                  }
                : result
            return { payload, status: invalid ? 'HAS_ERRORS' : 'OK', count: invalid }
          }
          const body = write.parse(req.body)
          const user: Identity = {
            actor,
            key: z.string().min(1).max(128).parse(req.get('Idempotency-Key')),
            epoch: body.expectedRecoveryEpoch,
            expectedConfigVersion: body.expectedConfigVersion,
            reason: body.reason
          }
          const result = await api.confirm.execute(user, input, body.decisions, op === 'verify')
          const done = result.results.filter((r) => r.status === 'IMPORTED' || r.status === 'VERIFIED').length
          return {
            payload: result,
            status: done === result.results.length ? 'OK' : done ? 'PARTIAL' : 'REJECTED',
            count: done
          }
        }
        const response = await prepare().catch(async (error) => {
          await finish?.(source, 'FAILED', 0)
          throw error
        })
        // The delivery check records its own denial. Never retry it as a preparation failure.
        await finish?.(source, response.status, response.count)
        res.json(response.payload)
      }
    )
  }
}
