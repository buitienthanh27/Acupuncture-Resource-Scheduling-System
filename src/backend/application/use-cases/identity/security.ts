import { DomainError } from '../../../domain/shared/domain-error.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { Permission } from '../../../domain/identity/permissions.js'
import type { Audit, Command, Dependencies, Receipt } from '../../ports/identity.js'
import { validate } from '../../../domain/identity/permissions.js'
import { authenticated, binding } from './accounts.js'

export class TransactionSecurity {
  constructor(
    private readonly d: Dependencies,
    private readonly sessionDigest: () => string
  ) {}
  private repo(tx: Tx) {
    return this.d.scope.forTransaction(tx)
  }
  async recoveryActor(tx: Tx) {
    const store = this.repo(tx)
    const state = await binding(this.d, store, false, true)
    const who = validate(await store.session(this.sessionDigest(), 'share'), 'ops:recovery:review')
    const owner = who.roles.includes('OWNER')
    if (!state.recovery || (!owner && !(await store.approvedReviewer(state.epoch, who.id))))
      throw new DomainError('FORBIDDEN')
    return { id: who.id, owner }
  }
  async reportAccess(tx: Tx, actor: string, permission: Permission, lock: boolean) {
    const store = this.repo(tx)
    await binding(this.d, store)
    const principal = validate(await store.session(this.sessionDigest(), lock ? 'share' : 'none'), permission)
    if (principal.id !== actor) throw new DomainError('UNAUTHENTICATED')
    return { sessionId: principal.sessionId }
  }
  async require(tx: Tx, actor: string, permission: Permission | 'category:review', closeout = false) {
    if (permission === 'category:review') throw new DomainError('FORBIDDEN')
    if (closeout) {
      const who = await this.recoveryActor(tx)
      if (who.id !== actor) throw new DomainError('UNAUTHENTICATED')
      validate(await this.repo(tx).session(this.sessionDigest(), 'share'), permission)
      return
    }
    const session = await authenticated(this.d, this.repo(tx), this.sessionDigest(), { permission })
    if (session.id !== actor) throw new DomainError('UNAUTHENTICATED')
  }
  async invalidateDaily(tx: Tx, actor: string, dates: string[], revision: string, sessionId: string, at: number) {
    if (!(await this.repo(tx).hasDailyExport(dates))) return
    for (const day of dates)
      await this.record(tx, {
        actor,
        event: 'DAILY_EXPORT_INVALIDATED',
        at,
        reason: 'Đính chính thực hiện',
        entityType: 'DAILY_EXPORT',
        entity: day,
        before: null,
        after: { revision, sessionId, day }
      })
  }
  historyProof(tx: Tx, key: string) {
    return this.repo(tx).historyProof(key)
  }
  async record(tx: Tx, event: Audit, closeout = false) {
    const repo = this.repo(tx)
    if (closeout) await this.recoveryActor(tx)
    const session = closeout
      ? validate(await repo.session(this.sessionDigest(), 'share'))
      : await authenticated(this.d, repo, this.sessionDigest())
    if (session.id !== event.actor) throw new DomainError('UNAUTHENTICATED')
    await repo.audit(event, session.roles)
  }
  claim(tx: Tx, action: Command) {
    return this.repo(tx).claim(action)
  }
  remember(tx: Tx, action: Command, result: Receipt) {
    return this.repo(tx).remember(action, result)
  }

  // Called by the HTTP error boundary only after the failing transaction unwinds.
  async denied(digest: string, requestId: string) {
    await this.d.uow.run(async (tx) => {
      const repo = this.repo(tx)
      const session = await repo.session(digest, 'none')
      if (!session || session.revoked || !session.active) return
      await repo.audit(
        {
          actor: session.id,
          entity: session.id,
          event: 'UNAUTHORIZED_ATTEMPT',
          at: session.now,
          reason: 'FORBIDDEN',
          before: null,
          after: null,
          requestId
        },
        session.roles
      )
    })
  }
}
