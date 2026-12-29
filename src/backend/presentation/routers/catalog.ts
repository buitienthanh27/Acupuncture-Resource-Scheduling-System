import express, { type Request, type RequestHandler, type ErrorRequestHandler } from 'express'
import { z } from 'zod'
import { DomainError } from '../../domain/shared/domain-error.js'
import type { Identity, Result } from '../../application/ports/resources.js'
import type { Draft } from '../../application/use-cases/resources/catalog.js'
import type {
  ApproveMonitorLimit,
  ApproveQualification,
  AssignMachine,
  ManageBed,
  ManageEmployee,
  ManageMachine,
  RequestEmployeeDutyChange
} from '../../application/use-cases/resources/resources.js'
import type {
  ManageDiagnosisCode,
  ManageOperatingCalendar,
  ManagePackage,
  PublishProcedureVersion,
  UpdateDispatchPolicy,
  UpdatePreferences,
  Transition
} from '../../application/use-cases/resources/catalog.js'
import type { ReadCatalog, ReadInput } from '../../application/use-cases/resources/read-catalog.js'
import * as s from '../schemas/catalog.js'

import { conditionChange } from '../schemas/conditions.js'
import type { ReadConditions, ChangeCondition } from '../../application/use-cases/resources/conditions.js'

interface Handlers {
  conditions?: { read: ReadConditions; change: ChangeCondition }
  beds: ManageBed
  machines: ManageMachine
  employees: ManageEmployee
  mount: AssignMachine
  limit: ApproveMonitorLimit
  qualifications: ApproveQualification
  duty: RequestEmployeeDutyChange
  procedures: PublishProcedureVersion
  packages: ManagePackage
  'diagnosis-codes': ManageDiagnosisCode
  policies: UpdateDispatchPolicy
  calendar: ManageOperatingCalendar
  preferences: UpdatePreferences
  read: ReadCatalog
}
export type Authenticate = (request: Request) => Promise<string | null>
type Write = (who: Identity, data: unknown, id: string) => Promise<Result>

function fail(code: string) {
  const status: Record<string, number> = {
    UNAUTHENTICATED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    STALE_REVISION: 409,
    RESOURCE_CONFLICT: 409,
    ACTIVE_WINDOW: 409,
    WINDOW_ALREADY_STARTED: 409,
    RETIRED: 409,
    IDEMPOTENCY_KEY_REUSED: 409,
    HANDOFF_REQUIRED: 409,
    RETRY_REQUIRED: 409,
    IMMUTABLE_VERSION: 409,
    UNMOUNT_REQUIRED: 409,
    RECOVERY_REQUIRED: 503,
    DATASET_MISMATCH: 503,
    CATALOG_UNAVAILABLE: 503
  }
  return status[code] ?? 422
}

const errors: ErrorRequestHandler = (error, _req, res, next) => {
  const invalid =
    error instanceof z.ZodError || error?.type === 'entity.parse.failed' || error?.type === 'entity.too.large'
  if (!(error instanceof DomainError) && !invalid) return next(error)
  const code = invalid ? 'INVALID_DATA' : error.code
  const status = fail(code)
  const message =
    status === 409
      ? 'Dữ liệu đã thay đổi hoặc có xung đột. Hãy kiểm tra lại.'
      : status === 422
        ? 'Kiểm tra lại dữ liệu nhập.'
        : 'Chưa thể thực hiện thao tác này.'
  const details = error instanceof z.ZodError ? error.issues.map((i) => ({ field: i.path.join('.') })) : []
  res.status(status).json({ error: { code, message, details }, requestId: res.locals.requestId })
}

export function catalogRouter(api: Handlers, authenticate: Authenticate, denied?: (id: string) => Promise<void>) {
  const router = express.Router()
  const auth: RequestHandler = async (req, res, next) => {
    res.locals.requestId = crypto.randomUUID()
    const actor = await authenticate(req)
    if (!actor) throw new DomainError('UNAUTHENTICATED')
    res.locals.actor = actor
    next()
  }
  const json = express.json({ limit: '128kb' })
  const read = (path: string, input: (r: Request) => ReadInput) => {
    router.get(path, auth, async (req, res) => {
      const value = await api.read.execute(res.locals.actor, input(req))
      res.json({ value })
    })
  }
  const write = (
    method: 'post' | 'patch',
    path: string,
    run: Write,
    schema: z.ZodType<z.output<typeof s.envelope>> = s.envelope
  ) => {
    router[method](path, auth, json, async (req, res) => {
      const { reason, expectedConfigVersion, expectedRecoveryEpoch, data } = schema.parse(req.body)
      const key = z.string().trim().min(1).max(128).parse(req.get('Idempotency-Key'))
      const id = req.params.id ? s.id.parse(req.params.id) : ''
      const result = await run(
        { key, actor: res.locals.actor, reason, expectedConfigVersion, epoch: expectedRecoveryEpoch },
        data,
        id
      )
      res.status(result.pending ? 202 : 200).json(result)
    })
  }
  for (const resource of ['beds', 'machines', 'employees'] as const) {
    read('/resources/' + resource, () => ({ resource }))
    read('/resources/' + resource + '/:id', (req) => ({ resource, id: s.id.parse(req.params.id) }))
  }
  write('post', '/resources/beds', (u, v) => api.beds.execute(u, { create: s.bed.parse(v) }))
  write('post', '/resources/machines', (u, v) => api.machines.execute(u, { create: s.defined(s.machine.parse(v)) }))
  write(
    'post',
    '/resources/employees',
    (u, v) => api.employees.execute(u, { create: s.employee.parse(v) }),
    s.createEmployeeEnvelope
  )
  write('patch', '/resources/beds/:id', (u, v, id) => api.beds.execute(u, { id, ...s.bedPatch.parse(v) }))
  write('patch', '/resources/machines/:id', (u, v, id) => api.machines.execute(u, { id, ...s.machinePatch.parse(v) }))
  write('patch', '/resources/employees/:id', (u, v, id) =>
    api.employees.execute(u, { id, ...s.employeePatch.parse(v) })
  )
  write('patch', '/resources/beds/:id/machine', (u, v, id) => api.mount.execute(u, { bedId: id, ...s.swap.parse(v) }))
  read('/resources/beds/:id/assignments', (r) => ({ mounts: s.id.parse(r.params.id) }))
  write('patch', '/resources/employees/:id/duty', (u, v, id) => api.duty.execute(u, { id, ...s.duty.parse(v) }))
  write('patch', '/resources/employees/:id/monitor-limit', (u, v, id) =>
    api.limit.execute(u, { id, ...s.limit.parse(v) })
  )
  write('post', '/resources/employees/:id/qualifications', (u, v, id) =>
    api.qualifications.execute(u, { id, ...s.term.parse(v) })
  )
  write('patch', '/resources/employees/:id/qualifications', (u, v, id) =>
    api.qualifications.revise(u, { id, ...s.reviseTerm.parse(v) })
  )
  read('/resources/employees/:id/qualifications', (r) => ({
    qualifications: s.id.parse(r.params.id),
    procedure: s.id.parse(r.query.procedureId)
  }))
  read('/catalog', (r) => ({ catalog: true, drafts: r.query.drafts === 'true' }))
  const conditions = api.conditions
  if (conditions) {
    router.get('/catalog/conditions', auth, async (_req, res) => {
      res.json({ value: await conditions.read.execute(res.locals.actor) })
    })
    write('post', '/catalog/conditions', (u, v) => conditions.change.execute(u, conditionChange.parse(v)))
  }
  read('/resources/stations', () => ({ stations: true }))
  read('/resources/staffing', () => ({ staffing: true }))
  read('/resources/operating-calendar', () => ({ schedule: true }))
  write('patch', '/resources/operating-calendar', (u, v) => api.calendar.execute(u, s.calendar.parse(v)))
  write('patch', '/dispatch/preferences', (u, v) => api.preferences.execute(u, s.preferences.parse(v)))

  const history =
    (kind: Extract<ReadInput, { history: unknown }>['history']) =>
    (r: Request): ReadInput => ({
      history: kind,
      code: z.string().min(1).max(64).parse(r.query.code),
      at: r.query.at ? s.date.parse(r.query.at) : null
    })
  read('/history/employees', history('employees'))

  function register<T extends { code: string }>(
    kind: keyof typeof s.definitions,
    schema: z.ZodType<T>,
    handler: {
      execute(
        user: Identity,
        input:
          (T & { id?: string; rowVersion?: number; apply?: NonNullable<Draft<'procedures'>['apply']> }) | Transition
      ): Promise<Result>
    }
  ) {
    const path = '/catalog/' + kind
    read(path, (r) => ({ kind, drafts: r.query.drafts === 'true' }))
    read(path + '/:id', (r) => ({ kind, drafts: r.query.drafts === 'true', id: s.id.parse(r.params.id) }))
    read('/history/' + kind, history(kind))
    read(path + '/:code/impact', (r) => ({ impact: kind, code: z.string().max(64).parse(r.params.code) }))
    write('post', path, (u, v) => handler.execute(u, schema.parse(v)))
    const approval = { approver: z.string().trim().min(1).max(120), affected: z.array(s.id) }
    write('post', path + '/apply', (u, v) => {
      const { definition, draft, ...apply } = z
        .strictObject({
          definition: schema,
          draft: z.strictObject({ id: s.id, rowVersion: s.rowVersion }).nullable(),
          replaces: s.id.nullable(),
          ...approval
        })
        .parse(v)
      return handler.execute(u, { ...definition, ...(draft ?? {}), apply })
    })
    write('patch', path + '/:id', (u, v, id) => {
      const { rowVersion, ...data } = z.looseObject({ rowVersion: s.rowVersion }).parse(v)
      return handler.execute(u, { ...schema.parse(data), rowVersion, id })
    })
    write('post', path + '/:id/approve', (u, v, id) =>
      handler.execute(u, { ...s.transition.extend(approval).parse(v), id, action: 'publish' })
    )
    write('post', path + '/:id/retire', (u, v, id) =>
      handler.execute(u, { ...s.transition.parse(v), id, action: 'retire' })
    )
  }
  register('procedures', s.definitions.procedures, api.procedures)
  register('packages', s.definitions.packages, api.packages)
  register('policies', s.definitions.policies, api.policies)
  register('diagnosis-codes', s.definitions['diagnosis-codes'], api['diagnosis-codes'])
  const logDenied: ErrorRequestHandler = async (error, _req, res, next) => {
    if (error instanceof DomainError && error.code === 'FORBIDDEN') await denied?.(res.locals.requestId)
    next(error)
  }
  router.use(logDenied, errors)
  return router
}
