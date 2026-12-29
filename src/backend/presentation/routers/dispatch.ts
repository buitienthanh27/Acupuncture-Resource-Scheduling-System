import type { ExecuteTreatment } from '../../application/use-cases/treatments/execution.js'
import { registerExecution } from './execution.js'
import express, { type ErrorRequestHandler, type RequestHandler, type Response } from 'express'
import { z } from 'zod'
import { scenario } from '../schemas/simulation.js'
import type {
  RunCapacitySimulation,
  ReadSimulationComparison
} from '../../application/use-cases/scheduling/simulate.js'
import type { ReadDispatchBoard } from '../../application/use-cases/scheduling/board.js'
import type { CommitDispatch } from '../../application/use-cases/scheduling/commit.js'
import { DomainError } from '../../domain/shared/domain-error.js'
import type {
  EvaluateDispatch,
  ForecastRemainingShiftCapacity
} from '../../application/use-cases/scheduling/evaluate.js'

const profile = z.strictObject({
  mix: z.array(z.strictObject({ packageId: z.uuid(), weight: z.int32().positive() })).nonempty(),
  initialExamRatio: z.number().min(0).max(1)
})
async function respondToCalculation(res: Response, calculate: (signal: AbortSignal) => Promise<unknown>) {
  if (res.destroyed) return
  const control = new AbortController()
  const { signal } = control
  const disconnect = () => {
    if (!res.writableEnded) control.abort()
  }
  res.once('close', disconnect)
  try {
    const value = await calculate(signal)
    if (!signal.aborted) res.json({ value })
  } catch (error) {
    const cancelled = error === signal.reason || (error instanceof DomainError && error.code === 'CANCELLED')
    if (!signal.aborted || !cancelled) throw error
  } finally {
    res.off('close', disconnect)
  }
}

const tick = z.int().nonnegative()
const version = z.int32().positive()
const stamp = { revision: z.string().regex(/^\d+$/), windowKey: z.string().min(1).max(48) }
const mode = z.enum(['AUTO_ASSIGN', 'RECOMMEND_ONLY'])
const part = z.strictObject({
  item: z.uuid(),
  kind: z.enum(['SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT', 'DIRECT', 'MOVE']),
  employee: z.uuid(),
  equipment: z.uuid().nullable(),
  start: tick,
  end: tick,
  busyUntil: tick
})
const placement = z.strictObject({
  visit: z.uuid(),
  bed: z.uuid(),
  start: tick,
  treatmentEnd: tick,
  release: tick,
  parts: z.array(part).nonempty()
})
const selection = z.strictObject({
  ...stamp,
  mode,
  asOf: tick,
  schedule: z.array(placement).nonempty(),
  expected: z.array(
    z.strictObject({
      visit: z.uuid(),
      version,
      courseVersion: version,
      orderId: z.union([z.uuid(), z.literal('')]),
      orderVersion: z.int32().nonnegative()
    })
  )
})
const controls = z.discriminatedUnion('operation', [
  z.strictObject({ ...stamp, operation: z.literal('MODE'), mode }),
  z.strictObject({ ...stamp, operation: z.literal('RESUME_AUTO') }),
  z.strictObject({
    ...stamp,
    operation: z.literal('REPLACE'),
    visit: z.uuid(),
    session: z.uuid(),
    version,
    departed: z.uuid(),
    verifiedUnused: z.literal(true)
  }),
  z.strictObject({ ...stamp, operation: z.literal('WAIT'), visit: z.uuid(), until: tick, version }),
  selection.extend({
    operation: z.literal('COMMIT'),
    source: z.enum(['RECOMMENDED_APPROVED', 'MANUAL_OVERRIDE']),
    signature: z.string().optional(),
    exceptions: z
      .array(z.strictObject({ earlier: z.uuid(), later: z.uuid(), reason: z.string().trim().min(1).max(255) }))
      .default([])
  })
])
const envelope = z.strictObject({
  reason: z.string().trim().min(1).max(500),
  expectedConfigVersion: version,
  expectedRecoveryEpoch: z.uuid(),
  data: z.record(z.string(), z.unknown())
})

interface Handlers {
  execution: ExecuteTreatment
  board: ReadDispatchBoard
  evaluate: EvaluateDispatch
  forecast: ForecastRemainingShiftCapacity
  commit: CommitDispatch
  simulate: RunCapacitySimulation
  compare: ReadSimulationComparison
  sign(input: string): string
}

export function dispatchRouter(
  api: Handlers,
  authenticate: (review?: boolean) => Promise<string | null>,
  denied: (id: string) => Promise<void>
) {
  const router = express.Router()
  const auth: RequestHandler = async (_req, res, next) => {
    const actor = await authenticate()
    if (!actor) throw new DomainError('UNAUTHENTICATED')
    res.locals.actor = actor
    next()
  }
  const json = express.json({ limit: '64kb' })
  registerExecution(
    router,
    async (_req, res, next) => {
      const actor = await authenticate(true)
      if (!actor) throw new DomainError('UNAUTHENTICATED')
      res.locals.actor = actor
      next()
    },
    json,
    api.execution
  )
  const syntheticJson = express.json({ limit: '512kb' })
  router.post('/simulations/run', auth, syntheticJson, async (req, res) => {
    const input = scenario.parse(req.body)
    await respondToCalculation(res, (signal) => api.simulate.execute(res.locals.actor, input, signal))
  })
  router.post('/simulations/compare', auth, syntheticJson, async (req, res) => {
    const { before, after } = z.strictObject({ before: scenario, after: scenario }).parse(req.body)
    await respondToCalculation(res, async (signal) => {
      const a = await api.simulate.execute(res.locals.actor, before, signal)
      const b = await api.simulate.execute(res.locals.actor, after, signal)
      return { before: a, after: b, comparison: api.compare.execute(a, b) }
    })
  })
  router.get('/dispatch/completed', auth, async (req, res) => {
    res.json({
      value: await api.board.closed(res.locals.actor, z.string().trim().max(100).default('').parse(req.query.q))
    })
  })
  router.get('/dispatch/board', auth, async (_req, res) => {
    res.json({ value: await api.board.execute(res.locals.actor) })
  })
  const choice = z.strictObject({
    visit: z.uuid(),
    bed: z.uuid(),
    employee: z.uuid().nullable(),
    machine: z.uuid().nullable(),
    monitor: z.uuid().nullable(),
    closer: z.uuid().nullable(),
    mover: z.uuid().nullable()
  })
  router.post('/dispatch/evaluate', auth, json, async (req, res) => {
    const { manual } = z.strictObject({ manual: choice.optional() }).parse(req.body ?? {})
    await respondToCalculation(res, async (signal) => {
      const value = await api.evaluate.execute(res.locals.actor, signal, manual)
      const { revision, windowKey, mode, asOf, expected } = value
      const schedule = value.schedule.filter((p) => p.start === asOf)
      const proposal =
        schedule.length && (manual || mode === 'RECOMMEND_ONLY')
          ? selection.parse({ revision, windowKey, mode, asOf, schedule, expected })
          : null
      const signature =
        proposal && !manual ? api.sign(JSON.stringify([value.epoch, value.configVersion, proposal])) : null
      return { ...value, proposal, signature }
    })
  })
  router.post('/dispatch/shift-capacity/evaluate', auth, json, async (req, res) => {
    const input = z.strictObject({ profile: profile.nullish() }).parse(req.body ?? {})
    await respondToCalculation(res, (signal) => api.forecast.execute(res.locals.actor, input.profile ?? null, signal))
  })
  function command(path: string, op: z.infer<typeof controls>['operation'], method: 'post' | 'patch' = 'post') {
    router[method](path, auth, json, async (req, res) => {
      const request = envelope.parse(req.body)
      const { expectedRecoveryEpoch: epoch, expectedConfigVersion, reason } = request
      const key = z.uuid().parse(req.get('Idempotency-Key'))
      let data = request.data
      if (op === 'WAIT') {
        const { revision, windowKey, reviewAt, expectedVersion } = z
          .strictObject({ ...stamp, reviewAt: tick, expectedVersion: version })
          .parse(data)
        data = { revision, windowKey, until: reviewAt, version: expectedVersion, visit: req.params.id }
      }
      const input = controls.parse({ ...data, operation: op })
      if (input.operation === 'COMMIT' && input.source === 'RECOMMENDED_APPROVED') {
        const { revision, windowKey, mode, asOf, schedule, expected } = input
        const proof = api.sign(
          JSON.stringify([epoch, expectedConfigVersion, { revision, windowKey, mode, asOf, schedule, expected }])
        )
        if (input.exceptions.length || input.signature !== proof) throw new DomainError('STALE_REVISION')
      }
      res.json(await api.commit.execute({ actor: res.locals.actor, reason, key, expectedConfigVersion, epoch }, input))
    })
  }
  command('/dispatch/mode', 'MODE', 'patch')
  command('/dispatch/resume-auto', 'RESUME_AUTO')
  command('/dispatch/recheck-staff', 'REPLACE')
  command('/visits/:id/wait', 'WAIT')
  command('/dispatch/commit', 'COMMIT')

  const errors: ErrorRequestHandler = async (err, _req, res, next) => {
    const invalid = err instanceof z.ZodError || ['entity.parse.failed', 'entity.too.large'].includes(err?.type)
    if (!invalid && !(err instanceof DomainError)) return next(err)
    const code = invalid ? 'INVALID_DATA' : err.code
    if (code === 'FORBIDDEN') await denied(res.locals.requestId)
    const statuses: Record<string, number> = {
      UNAUTHENTICATED: 401,
      FORBIDDEN: 403,
      RECOVERY_REQUIRED: 409,
      INVALID_STEP: 409,
      BED_USE_UNVERIFIED: 409,
      INVALID_ACTUAL_TIME: 409,
      INVALID_CLEANUP: 409,
      NO_TREATMENT: 409,
      INVALID_HANDOFF: 409,
      INCOMPLETE_ORDER: 409,
      HISTORY_REVIEW: 409,
      COURSE_OVERRUN: 409,
      OUTSIDE_WINDOW: 409,
      NOT_FOUND: 409,
      RETRY_REQUIRED: 409,
      QUEUE_PRIORITY: 409,
      EMPLOYEE_UNAVAILABLE: 409,
      NOT_ELIGIBLE: 409,
      BED_NOT_READY: 409,
      BED_AWAITING_CLEANUP: 409,
      STALE_REVISION: 409,
      RESOURCE_CONFLICT: 409,
      RECHECK_REQUIRED: 409,
      IDEMPOTENCY_KEY_REUSED: 409,
      CATALOG_UNAVAILABLE: 503,
      DISPATCH_BUSY: 503,
      NO_FEASIBLE_PLAN_WITHIN_BUDGET: 503,
      WORKER_ERROR: 503,
      WORKER_EXITED: 503
    }
    res.status(statuses[code] ?? 422).json({
      error: { code, message: 'Chưa thể điều phối. Kiểm tra lại dữ liệu ca.', details: [] },
      requestId: res.locals.requestId
    })
  }
  router.use(errors)
  return router
}
