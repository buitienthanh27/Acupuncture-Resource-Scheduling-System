import { composeServiceCapture } from './service-capture.js'
import { BeginRecovery, GetRecoveryReview, ReconcileRecovery } from '../application/use-cases/identity/recovery.js'
import { PgRecoveryState } from '../infrastructure/repositories/resources/recovery.js'
import { ClinicalRecoveryReader } from '../infrastructure/repositories/clinical/recovery.js'
import { PgRecoveryLedger, pendingRestore } from '../infrastructure/repositories/identity/recovery.js'
import {
  AcknowledgeIncident,
  ReadOperationalStatus,
  SetBackupThreshold
} from '../application/use-cases/identity/operations.js'
import { IncidentLog, OperationalStatusReader } from '../infrastructure/repositories/identity/status.js'
import { operationsRouter } from '../presentation/routers/operations.js'
import { composeReports } from './reporting.js'
import { PgClinicalReader } from '../infrastructure/repositories/clinical/scheduling.js'
import { PgExecution } from '../infrastructure/repositories/clinical/execution.js'
import { ReminderLoop } from './reminders.js'
import { PgDispatchLease } from '../infrastructure/database/pg-dispatch-lease.js'
import { AutoLoop } from './auto.js'
import type { Settings } from '../config/settings.js'
import { composeIdentity, type IdentityBindings } from './identity.js'
import { composeClinical } from './clinical.js'
import { PgCatalogScope } from '../infrastructure/repositories/resources/pg-catalog.js'
import { catalogRouter } from '../presentation/routers/catalog.js'
import { composeCatalog, type CatalogBindings } from './resources.js'
import { createLogger } from '../common/logging.js'
import { ReadStartup, type StartupPorts } from '../application/use-cases/system/startup.js'
import { withinBudget } from '../application/use-cases/system/readiness.js'
import { createPool, PROBE_MS } from '../infrastructure/database/pg-pool.js'
import { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import { pgReadiness } from '../infrastructure/database/pg-readiness.js'

export type LocalBindings = Omit<CatalogBindings, 'security' | 'clinical'> &
  IdentityBindings & { remind?: () => void; exportMaxRows?: number; opsDirectory?: string }

export function protectedApi(
  uow: PgUnitOfWork,
  installation: StartupPorts,
  local: LocalBindings & Partial<Pick<CatalogBindings, 'clinical'>>,
  launchKey?: string,
  afterRelease: () => Promise<void> = async () => {},
  verify?: () => Promise<void>
) {
  const catalog = new PgCatalogScope(uow.resolve)
  const { router, security, authenticate, denied, digest, events } = composeIdentity(
    uow,
    installation,
    local,
    async (tx, lock) => {
      const state = await catalog.forTransaction(tx).operations(lock)
      return { id: state.datasetId, recovery: state.recovery, epoch: state.epoch }
    },
    (tx) => catalog.forTransaction(tx).operations(false)
  )
  const publish: LocalBindings['publish'] = (event) => {
    events.publish(false)
    reminders.refresh()
    try {
      local.publish(event)
    } finally {
      if (event.operation !== 'DISPATCH_REVIEW') loop.changed()
    }
  }
  const resources = composeCatalog(
    uow,
    { ...local, clinical: local.clinical ?? new PgClinicalReader(uow.resolve), security, publish },
    catalog
  )
  router.use(catalogRouter(resources.handlers, () => authenticate(), denied))
  const clinical = composeClinical(
    uow,
    {
      resources: resources.ports,
      windows: resources.ports,
      security,
      digest,
      proof: security.historyProof.bind(security),
      invalidateDaily: security.invalidateDaily.bind(security),
      revisions: { advance: (tx, actor, config = false) => catalog.forTransaction(tx).advance(actor, config) },
      publish: (event) =>
        publish({ operation: event.operation, revision: event.revision, value: { epoch: event.epoch } }),
      notifyFailure: local.notifyFailure
    },
    authenticate,
    denied,
    verify
  )
  const log = new IncidentLog(uow.resolve)
  const ops = {
    uow,
    security,
    state: resources.ports.backupSettings.bind(resources.ports),
    acknowledged: async (tx: Parameters<typeof uow.resolve>[0], epoch: string, channel: string, since: number) =>
      log.acknowledged(tx, epoch, channel, since),
    threshold: resources.ports.setBackupLimit.bind(resources.ports),
    reader: new OperationalStatusReader(local.opsDirectory)
  }
  const recovery = {
    uow,
    digest,
    verify: security.recoveryActor.bind(security),
    state: ops.state,
    resources: new PgRecoveryState(uow.resolve),
    ledger: new PgRecoveryLedger(uow.resolve),
    clinical: new ClinicalRecoveryReader(uow.resolve)
  }
  router.use(
    operationsRouter(
      new ReadOperationalStatus(ops),
      new SetBackupThreshold(ops),
      new AcknowledgeIncident(ops),
      new GetRecoveryReview(recovery),
      new ReconcileRecovery(recovery),
      authenticate,
      denied,
      afterRelease
    )
  )
  router.use(composeReports(uow, resources.ports, security, authenticate, denied, local.exportMaxRows, launchKey))
  router.use(clinical.router)
  // A clean exit after a crash cannot erase a pending confirmation. Keep the
  // durable flag in the bound dataset even when the host only tracks exit state.
  const startup: StartupPorts = {
    async inspect(signal) {
      const host = await installation.inspect(signal)
      if (host.binding !== 'established' || host.recovery || signal.aborted) return host
      const state = await uow.run((tx) => resources.ports.current(tx, false))
      return {
        ...host,
        recovery: state.recovery,
        autoResumeRequired: host.autoResumeRequired || state.autoResumeRequired
      }
    },
    async requireAutoConfirmation() {
      await uow.run((tx) => resources.ports.requireAutoConfirmation(tx))
      await installation.requireAutoConfirmation()
    },
    enableAutoEvaluation: () => installation.enableAutoEvaluation()
  }
  const loop = new AutoLoop(clinical.auto, startup, local.notifyFailure)
  const store = new PgExecution(uow.resolve, composeServiceCapture(uow.resolve))
  const reminders = new ReminderLoop(
    () =>
      uow.run(async (tx) => {
        const state = await resources.ports.current(tx, false)
        const { preferences } = await resources.ports.configuration(tx)
        return {
          now: state.now,
          minutes: preferences.overdueReminderMinutes,
          pending: state.recovery ? [] : await store.deadlines(tx)
        }
      }),
    () => {
      if (verify) events.publish(false)
      local.remind?.()
    },
    local.notifyFailure
  )
  events.onCommit(() => {
    loop.changed()
    reminders.refresh()
  })
  return {
    router,
    beginRecovery: new BeginRecovery(recovery),
    ports: resources.ports,
    reminders,
    loop,
    auto: clinical.auto,
    startup,
    events
  }
}

// Only the technical health check is available until 010/020 can verify a binding.
const foundationOnly: StartupPorts = {
  async inspect() {
    return { binding: 'invalid', recovery: false, autoResumeRequired: true }
  },
  async requireAutoConfirmation() {
    throw new Error('Catalog unavailable')
  },
  enableAutoEvaluation() {
    throw new Error('Dispatch unavailable')
  }
}

export function createAppContainer(
  config: Settings,
  launch?: { key: string; unclean: boolean },
  installation?: StartupPorts,
  catalog?: LocalBindings
) {
  if (
    catalog?.loopbackDemo &&
    (launch ||
      config.mode === 'production' ||
      config.db?.host !== '127.0.0.1' ||
      config.db.database !== 'clinicflow_test' ||
      config.db.user !== 'clinicflow_dev' ||
      config.opsDirectory)
  ) {
    throw new Error('Local demo requires an isolated development database')
  }
  const logger = createLogger()
  const pool = config.db ? createPool(config.db, () => logger.warn('Database connection lost')) : undefined
  const database = pool ? pgReadiness(pool) : async () => false
  const transactions = pool ? new PgUnitOfWork(pool) : undefined
  const lease: PgDispatchLease | undefined =
    pool && catalog?.loopbackDemo
      ? new PgDispatchLease(pool, catalog.datasetId, () => {
          void resources?.loop.stop()
          void resources?.reminders.stop()
          void resources?.startup
            .requireAutoConfirmation()
            .then(() => resources.events.publish(false))
            .catch(() => logger.warn('Could not persist dispatch suspension'))
        })
      : undefined
  // Leave authenticated routes unmounted until installation, IAM and clinical readers are present.
  const resources =
    transactions && installation && catalog
      ? protectedApi(
          transactions,
          installation,
          {
            ...catalog,
            ...(config.exportMaxRows ? { exportMaxRows: config.exportMaxRows } : {}),
            ...(config.opsDirectory ? { opsDirectory: config.opsDirectory } : {})
          },
          launch?.key,
          afterRelease,
          lease ? () => lease.verify() : undefined
        )
      : undefined
  // Only the disposable browser fixture is new on every launch.
  const startup = new ReadStartup(
    database,
    resources?.startup ?? installation ?? foundationOnly,
    launch?.unclean ?? !catalog?.loopbackDemo
  )
  async function afterRelease() {
    try {
      const result = await startup.afterRecovery()
      if (result.status === 'READY') {
        resources?.loop.start()
        resources?.reminders.start()
      }
    } catch {
      logger.warn('Recheck required after recovery')
    }
  }
  return {
    logger,
    transactions,
    async restoreGuard() {
      if (!resources || !config.opsDirectory) return
      const m = await pendingRestore(config.opsDirectory)
      if (m) {
        const status = await installation!.inspect(AbortSignal.timeout(3000))
        if (status.binding !== 'established') throw new Error('Restore requires established binding')
        await resources.beginRecovery.execute(m)
      }
    },
    resources: resources?.ports,
    catalog: resources?.router,
    demoEvents: catalog?.loopbackDemo ? resources?.events : undefined,
    health: {
      development: config.mode === 'development' && !launch,
      launchKey: launch?.key,
      startup: {
        async read(retry = false) {
          await lease?.acquire()
          const state = await startup.read(retry)
          if (state.status === 'READY') {
            resources?.loop.start()
            resources?.reminders.start()
          }
          return state
        },
        cancel() {
          startup.cancel()
          resources?.events.close()
          void resources?.loop.stop()
          void resources?.reminders.stop()
        }
      },
      ready: () =>
        withinBudget(async (signal) => {
          if (!(await database(signal)) || signal.aborted) return false
          if (!installation) return config.mode !== 'production'
          const state = await (resources?.startup ?? installation).inspect(signal)
          return !state.recovery && state.binding === 'established'
        }, PROBE_MS)
    },
    async close() {
      startup.cancel()
      resources?.events.close()
      await resources?.loop.stop()
      await resources?.reminders.stop()
      await lease?.close()
      await pool?.end()
    }
  }
}
