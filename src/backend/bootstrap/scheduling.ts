import { composeServiceCapture } from './service-capture.js'
import type { InvalidateDaily } from '../application/ports/clinical/execution.js'
import { PgExecution } from '../infrastructure/repositories/clinical/execution.js'
import { ExecuteTreatment } from '../application/use-cases/treatments/execution.js'
import type { TransactionContext } from '../domain/shared/transaction-context.js'
import type { ResourceActions } from '../application/contracts/resources.js'
import { RunCapacitySimulation, ReadSimulationComparison } from '../application/use-cases/scheduling/simulate.js'
import { ReadDispatchBoard } from '../application/use-cases/scheduling/board.js'
import { webInputs } from '../application/use-cases/scheduling/web-plan.js'
import { webEligibility } from './clinical-flow.js'
import { AutoDispatch } from '../application/use-cases/scheduling/auto.js'
import { PgSystemAudit } from '../infrastructure/repositories/identity/system-audit.js'
import { createHmac, randomBytes } from 'node:crypto'
import { CommitDispatch } from '../application/use-cases/scheduling/commit.js'
import { PgAllocation } from '../infrastructure/repositories/clinical/allocation.js'
import { availableParallelism } from 'node:os'
import type { OrderDependencies } from '../application/ports/clinical/orders.js'
import type { SchedulingDeps } from '../application/ports/clinical/scheduling.js'
import { EvaluateDispatch, ForecastRemainingShiftCapacity } from '../application/use-cases/scheduling/evaluate.js'
import { readInputs } from '../application/use-cases/scheduling/inputs.js'
import { PgReadSnapshotRunner } from '../infrastructure/database/pg-read-snapshot.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import { PgClinicalReader } from '../infrastructure/repositories/clinical/scheduling.js'
import { PgDispatchCatalog } from '../infrastructure/repositories/resources/scheduling.js'
import { SchedulingExecutor } from '../infrastructure/workers/scheduling/executor.js'
import { dispatchRouter } from '../presentation/routers/dispatch.js'

export function schedulingEngine(uow: PgUnitOfWork, orders: OrderDependencies, verify?: () => Promise<void>) {
  const runner = new PgReadSnapshotRunner(uow)
  const data = { orders, clinical: new PgClinicalReader(uow.resolve), catalog: new PgDispatchCatalog(uow.resolve) }
  const deps: SchedulingDeps = {
    require: (actor, permission) => uow.run((tx) => orders.security.require(tx, actor, permission)),
    digest: orders.digest,
    reader: { runner, read: (ctx) => readInputs(data, runner.transaction(ctx)) },
    executor: new SchedulingExecutor(Math.max(1, availableParallelism() - 1))
  }
  const writes = { ...data, controls: data.catalog, allocations: new PgAllocation(uow.resolve) }
  const audit = new PgSystemAudit(uow.resolve)
  const web = verify ? webEligibility(uow) : null
  const project = web
    ? async (tx: TransactionContext, inputs: Awaited<ReturnType<typeof readInputs>>) => webInputs(web, tx, inputs)
    : undefined
  const eligible = project
    ? {
        ...deps,
        reader: {
          runner,
          read: async (ctx: Parameters<typeof deps.reader.read>[0]) =>
            project(runner.transaction(ctx), await deps.reader.read(ctx))
        }
      }
    : deps
  const auto = new AutoDispatch(writes, eligible, {
    ...(project && verify ? { project, verify } : {}),
    audit: (tx, key, value, action) => audit.record(tx, key, value, action),
    advance: (tx) => data.catalog.advanceSystem(tx)
  })
  return { runner, data, deps, eligible, writes, auto }
}

export function composeScheduling(
  uow: PgUnitOfWork,
  orders: OrderDependencies,
  actions: ResourceActions<TransactionContext>,
  invalidateDaily: InvalidateDaily,
  authenticate: (review?: boolean) => Promise<string | null>,
  denied: (requestId: string) => Promise<void>,
  verify?: () => Promise<void>
) {
  const { runner, data, deps, eligible, writes, auto } = schedulingEngine(uow, orders, verify)
  const signingKey = randomBytes(32)
  const commit = new CommitDispatch(writes)
  const store = new PgExecution(uow.resolve, composeServiceCapture(uow.resolve))
  const router = dispatchRouter(
    {
      execution: new ExecuteTreatment({ ...data, store, actions, invalidateDaily }),
      board: new ReadDispatchBoard(deps, data, (ctx) => runner.transaction(ctx), store),
      evaluate: new EvaluateDispatch(eligible),
      forecast: new ForecastRemainingShiftCapacity(eligible),
      simulate: new RunCapacitySimulation(deps),
      compare: new ReadSimulationComparison(),
      commit,
      sign: (data) => createHmac('sha256', signingKey).update(data).digest('hex')
    },
    authenticate,
    denied
  )
  return { router, auto }
}
