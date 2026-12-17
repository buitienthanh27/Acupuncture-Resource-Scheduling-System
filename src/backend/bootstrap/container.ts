import type { Settings } from '../config/settings.js'
import { protectedApi, type LocalBindings } from './identity.js'
import { createLogger } from '../common/logging.js'
import { ReadStartup, type StartupPorts } from '../shared/application/startup.js'
import { withinBudget } from '../shared/application/readiness.js'
import { createPool, PROBE_MS } from '../shared/infrastructure/pg-pool.js'
import { PgUnitOfWork } from '../shared/infrastructure/pg-unit-of-work.js'
import { pgReadiness } from '../shared/infrastructure/pg-readiness.js'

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
  const startup = new ReadStartup(database, installation ?? foundationOnly, launch?.unclean ?? true)
  const transactions = pool ? new PgUnitOfWork(pool) : undefined
  // Leave authenticated routes unmounted until installation, IAM and clinical readers are present.
  const resources = transactions && installation && catalog ? protectedApi(transactions, installation, catalog) : undefined
  return {
    logger, transactions,
    resources: resources?.ports,
    catalog: resources?.router,
    health: {
      development: config.mode === 'development' && !launch,
      launchKey: launch?.key,
      startup,
      ready: () => withinBudget(async signal => {
        if (!await database(signal) || signal.aborted) return false
        if (!installation) return config.mode !== 'production'
        const state = await installation.inspect(signal)
        return !state.recovery && state.binding === 'established'
      }, PROBE_MS),
    },
    async close() {
      startup.cancel()
      await pool?.end()
    },
  }
}
