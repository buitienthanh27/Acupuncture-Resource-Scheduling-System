import { BoardEvents } from '../presentation/routers/board-events.js'
import { authenticated } from '../application/use-cases/identity/accounts.js'
import type { TransactionContext } from '../domain/shared/transaction-context.js'
import { AsyncLocalStorage } from 'node:async_hooks'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import type { StartupPorts } from '../application/use-cases/system/startup.js'
import type { Dependencies } from '../application/ports/identity.js'
import { DomainError } from '../domain/shared/domain-error.js'
import {
  Login,
  Logout,
  ValidateSession,
  ManageUser,
  ResetTemporaryPassword,
  IssueTemporaryPassword,
  InitializeOwner,
  RecoverOwner,
  ReplaceOwnerCode,
  ChangeOwnPassword
} from '../application/use-cases/identity/accounts.js'
import { TransactionSecurity } from '../application/use-cases/identity/security.js'
import { secrets } from '../infrastructure/security/argon.js'
import { PgIdentityScope, type Binding } from '../infrastructure/repositories/identity/identity.js'
import { identityRouter, type IdentityOptions } from '../presentation/routers/identity.js'

export type IdentityBindings = Omit<IdentityOptions, 'verified'> &
  Pick<Dependencies, 'datasetId' | 'failureLimit' | 'cooldownMs' | 'revokeStreams'>

export function composeIdentity(
  uow: PgUnitOfWork,
  installation: StartupPorts,
  local: IdentityBindings,
  readBinding: Binding,
  revision: (tx: TransactionContext) => Promise<{ epoch: string; revision: string; now: number }>
) {
  const scope = new PgIdentityScope(uow.resolve, readBinding)
  for (const limit of [local.failureLimit, local.cooldownMs, local.attemptsPerMinute]) {
    if (!Number.isSafeInteger(limit) || limit <= 0) throw new Error('Invalid authentication limits')
  }
  const events = new BoardEvents()
  const deps = {
    ...local,
    uow,
    secrets,
    scope,
    revokeStreams(user: string, session?: string) {
      events.revoke(user, session)
      local.revokeStreams(user, session)
    }
  }
  // Only the request's session digest is ambient. Database contexts are always explicit.
  const hashes = new AsyncLocalStorage<string>()
  const current = () => hashes.getStore() ?? ''
  const security = new TransactionSecurity(deps, current)
  const validate = new ValidateSession(deps)
  const inspect = () => installation.inspect(AbortSignal.timeout(3000))
  const router = identityRouter(
    {
      validate,
      login: new Login(deps),
      logout: new Logout(deps),
      users: new ManageUser(deps),
      issue: new IssueTemporaryPassword(deps),
      reset: new ResetTemporaryPassword(deps),
      change: new ChangeOwnPassword(deps),
      init: new InitializeOwner(deps),
      recover: new RecoverOwner(deps),
      replace: new ReplaceOwnerCode(deps)
    },
    {
      ...local,
      async verified() {
        const status = await inspect()
        return status.binding !== 'invalid' && !status.recovery
      },
      async handover(req) {
        return (await inspect()).binding === 'handover' ? local.handover(req) : null
      }
    },
    { digest: secrets.digest, denied: security.denied.bind(security), enter: (hash, next) => hashes.run(hash, next) }
  )
  const authenticate = async (review = false) => {
    if (!current()) return null
    if ((await inspect()).binding !== 'established') throw new DomainError('CATALOG_UNAVAILABLE')
    const principal = await validate.execute(current(), false, review)
    if (principal.limited) throw new DomainError('FORBIDDEN')
    return principal.id
  }
  const denied = (requestId: string) => security.denied(current(), requestId)
  router.get(
    '/events/station-board',
    events.subscribe(async (hash) => {
      const host = await inspect()
      if (host.binding !== 'established' || host.recovery) throw new DomainError('CATALOG_UNAVAILABLE')
      return uow.run(async (tx) => {
        const state = await revision(tx)
        const principal = await authenticated(deps, scope.forTransaction(tx), hash, { permission: 'events:board' })
        return {
          user: principal.id,
          session: principal.sessionId,
          boardRevision: state.revision,
          recoveryEpoch: state.epoch,
          serverTime: state.now
        }
      })
    })
  )
  return { router, security, authenticate, denied, events, digest: secrets.digest }
}
