import { PgClinicalReader } from '../infrastructure/repositories/clinical/scheduling.js'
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

export type LocalBindings = Omit<CatalogBindings, 'security'|'clinical'> & IdentityBindings

export function protectedApi(uow: PgUnitOfWork, installation: StartupPorts, local: LocalBindings & Partial<Pick<CatalogBindings,'clinical'>>) {
  const catalog = new PgCatalogScope(uow.resolve)
  const { router, security, authenticate, denied, digest, events } = composeIdentity(uow, installation, local, async (tx, lock) => {
    const state = await catalog.forTransaction(tx).operations(lock)
    return { id: state.datasetId, recovery: state.recovery, epoch: state.epoch }
  }, tx=>catalog.forTransaction(tx).operations(false))
  const publish: LocalBindings['publish'] = event => {
    events.publish()
    try { local.publish(event) } finally { if (event.operation !== 'DISPATCH_REVIEW') loop.changed() }
  }
  const resources = composeCatalog(uow, { ...local, clinical:local.clinical??new PgClinicalReader(uow.resolve), security, publish }, catalog)
  router.use(catalogRouter(resources.handlers, authenticate, denied))
  const clinical = composeClinical(uow, {
    resources: resources.ports, windows: resources.ports, security, digest,
    proof: security.historyProof.bind(security),
    revisions: { advance: (tx, actor, config = false) => catalog.forTransaction(tx).advance(actor, config) },
    publish: event => publish({ operation: event.operation, revision: event.revision, value: { epoch: event.epoch } }),
    notifyFailure: local.notifyFailure,
  }, authenticate, denied)
  router.use(clinical.router)
  // A clean exit after a crash cannot erase a pending confirmation. Keep the
  // durable flag in the bound dataset even when the host only tracks exit state.
  const startup: StartupPorts = {
    async inspect(signal) {
      const host = await installation.inspect(signal)
      if (host.binding !== 'established' || host.recovery || signal.aborted) return host
      const state = await uow.run(tx => resources.ports.current(tx, false))
      return { ...host, recovery: state.recovery,
        autoResumeRequired: host.autoResumeRequired || state.autoResumeRequired }
    },
    async requireAutoConfirmation() {
      await uow.run(tx => resources.ports.requireAutoConfirmation(tx))
      await installation.requireAutoConfirmation()
    },
    enableAutoEvaluation: () => installation.enableAutoEvaluation(),
  }
  const loop = new AutoLoop(clinical.auto, startup, local.notifyFailure)
  return { router, ports: resources.ports, loop, auto: clinical.auto, startup, events }
}

// Only the technical health check is available until 010/020 can verify a binding.
const foundationOnly: StartupPorts = {
  async inspect() { return { binding: 'invalid', recovery: false, autoResumeRequired: true } },
  async requireAutoConfirmation() { throw new Error('Catalog unavailable') },
  enableAutoEvaluation() { throw new Error('Dispatch unavailable') },
}

export function createAppContainer(config: Settings, launch?: { key: string; unclean: boolean },
  installation?: StartupPorts, catalog?: LocalBindings) {
  const logger = createLogger()
  const pool = config.db ? createPool(config.db, () => logger.warn('Database connection lost')) : undefined
  const database = pool ? pgReadiness(pool) : async () => false
  const transactions = pool ? new PgUnitOfWork(pool) : undefined
  // Leave authenticated routes unmounted until installation, IAM and clinical readers are present.
  const resources = transactions && installation && catalog ? protectedApi(transactions, installation, catalog) : undefined
  const startup = new ReadStartup(database, resources?.startup ?? installation ?? foundationOnly, launch?.unclean ?? true)
  return {
    logger, transactions,
    resources: resources?.ports,
    catalog: resources?.router,
    health: {
      development: config.mode === 'development' && !launch,
      launchKey: launch?.key,
      startup: {
        async read(retry = false) {
          const state = await startup.read(retry)
          if (state.status === 'READY') resources?.loop.start()
          return state
        },
        cancel() { startup.cancel(); resources?.events.close(); void resources?.loop.stop() },
      },
      ready: () => withinBudget(async signal => {
        if (!await database(signal) || signal.aborted) return false
        if (!installation) return config.mode !== 'production'
        const state = await installation.inspect(signal)
        return !state.recovery && state.binding === 'established'
      }, PROBE_MS),
    },
    async close() {
      startup.cancel()
      resources?.events.close()
      await resources?.loop.stop()
      await pool?.end()
    },
  }
}
