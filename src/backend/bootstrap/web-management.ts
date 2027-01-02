import { AsyncLocalStorage } from 'node:async_hooks'
import express from 'express'
import { PgIdentityScope, type Binding } from '../infrastructure/repositories/identity/identity.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import type { PgCatalogScope } from '../infrastructure/repositories/resources/pg-catalog.js'
import { PgClinicalReader } from '../infrastructure/repositories/clinical/scheduling.js'
import type { WebDependencies } from '../application/ports/workstations.js'
import {
  authenticated,
  ChangeOwnPassword,
  Logout,
  ResetTemporaryPassword,
  ValidateSession
} from '../application/use-cases/identity/accounts.js'
import { TransactionSecurity } from '../application/use-cases/identity/security.js'
import { DomainError } from '../domain/shared/domain-error.js'
import type { BoardEvents } from '../presentation/routers/board-events.js'
import { managementRouter } from '../presentation/routers/web-management.js'
import { catalogRouter } from '../presentation/routers/catalog.js'
import { composeCatalog } from './resources.js'
import { composeReports } from './reporting.js'

export function webManagement(
  uow: PgUnitOfWork,
  host: WebDependencies,
  binding: Binding,
  resources: PgCatalogScope,
  events: BoardEvents,
  controls: (deps: WebDependencies) => { administration: express.Router; templates: express.Router }
) {
  const requests = new AsyncLocalStorage<{ digest: string; fingerprint: string }>()
  const credential = () => {
    const value = requests.getStore()
    if (!value?.digest || !value.fingerprint) throw new DomainError('UNAUTHENTICATED')
    return value
  }
  // The operator console keeps its local-only scope. Browser operations lock
  // and recheck the actual TLS peer in each transaction, including downloads.
  const scope = new PgIdentityScope(uow.resolve, binding, () => credential().fingerprint)
  const deps = { ...host, scope }
  const validate = new ValidateSession(deps)
  const security = new TransactionSecurity(deps, () => credential().digest)
  const authenticate = async () => {
    const principal = await validate.execute(credential().digest)
    if (principal.limited) throw new DomainError('FORBIDDEN')
    return principal.id
  }
  const denied = (id: string) => security.denied(credential().digest, id)
  const catalog = composeCatalog(
    uow,
    {
      datasetId: host.datasetId,
      managementWeb: true,
      security,
      clinical: new PgClinicalReader(uow.resolve),
      publish: () => events.publish(),
      notifyFailure: () => console.error('Management notification failed')
    },
    resources
  )
  const router = express.Router({ caseSensitive: true, strict: true })
  router.use((_req, res, next) => requests.run({ digest: res.locals.hash, fingerprint: res.locals.fingerprint }, next))
  router.use(
    managementRouter({
      ...controls(deps),
      validate,
      change: new ChangeOwnPassword(deps),
      reset: new ResetTemporaryPassword(deps),
      logout: new Logout(deps),
      catalog: catalogRouter(catalog.handlers, authenticate, denied),
      reports: composeReports(uow, catalog.ports, security, authenticate, denied),
      events(req, res, next) {
        // An invalidation may originate on another station's async context.
        const subscriber = credential()
        return events.subscribe((hash) =>
          requests.run(subscriber, () =>
            uow.run(async (tx) => {
              const who = await authenticated(deps, scope.forTransaction(tx), hash, { permission: 'events:board' })
              const state = await resources.forTransaction(tx).operations(false)
              return {
                user: who.id,
                session: who.sessionId,
                boardRevision: state.revision,
                recoveryEpoch: state.epoch,
                serverTime: state.now
              }
            })
          )
        )(req, res, next)
      }
    })
  )
  return router
}
