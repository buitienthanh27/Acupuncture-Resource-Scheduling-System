import { randomUUID } from 'node:crypto'
import type { WebDependencies } from '../application/ports/workstations.js'
import { TransactionSecurity } from '../application/use-cases/identity/security.js'
import { ResourcePorts } from '../application/use-cases/resources/read-catalog.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import type { PgCatalogScope } from '../infrastructure/repositories/resources/pg-catalog.js'
import { PgClinicalReader } from '../infrastructure/repositories/clinical/scheduling.js'
import { PgConditions } from '../infrastructure/repositories/resources/pg-conditions.js'
import type { BoardEvents } from '../presentation/routers/board-events.js'
import { AutoLoop } from './auto.js'
import { composeOrders } from './clinical.js'
import { composeReminders } from './reminders.js'
import { schedulingEngine } from './scheduling.js'

// Only a verified host holds a lease. No station session, desktop router or inherited permission.
export function webBackground(
  uow: PgUnitOfWork,
  identity: WebDependencies,
  catalog: PgCatalogScope,
  events: BoardEvents,
  epoch: string,
  verify: () => Promise<void>,
  notifyFailure: () => void,
  onReminder?: () => void
) {
  const security = new TransactionSecurity(identity, () => {
    throw Error('BACKGROUND_HAS_NO_SESSION')
  })
  const common = { security, notifyFailure, publish: () => events.publish() }
  const resources = new ResourcePorts(
    {
      ...common,
      uow,
      catalog,
      uid: randomUUID,
      datasetId: identity.datasetId,
      clinical: new PgClinicalReader(uow.resolve)
    },
    new PgConditions(uow.resolve)
  )
  const orders = composeOrders(uow, {
    ...common,
    resources,
    windows: resources,
    digest: identity.secrets.digest,
    revisions: { advance: (tx, id, config = false) => catalog.forTransaction(tx).advance(id, config) }
  })
  const { auto } = schedulingEngine(uow, orders, verify)
  const loop = new AutoLoop(
    auto,
    {
      async inspect(signal) {
        signal.throwIfAborted()
        const state = await uow.run((tx) => resources.current(tx, false))
        signal.throwIfAborted()
        return {
          binding: state.epoch === epoch ? 'established' : 'invalid',
          recovery: state.recovery,
          autoResumeRequired: state.autoResumeRequired
        }
      }
    },
    notifyFailure
  )
  const reminders = composeReminders(
    uow,
    resources,
    () => {
      events.publish(false)
      onReminder?.()
    },
    notifyFailure
  )
  events.onCommit(() => {
    loop.changed()
    reminders.refresh()
  })
  return {
    start() {
      loop.start()
      reminders.start()
    },
    async stop() {
      await Promise.all([loop.stop(), reminders.stop()])
    }
  }
}
