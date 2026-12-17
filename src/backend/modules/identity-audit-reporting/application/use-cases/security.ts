import { DomainError } from '../../../../shared/domain/exceptions/domain-error.js'
import type { TransactionContext as Tx } from '../../../../shared/domain/transaction-context.js'
import type { Permission } from '../../domain/services/permissions.js'
import type { Audit, Command, Dependencies, Receipt } from '../ports/identity.js'
import { authenticated } from './accounts.js'

export class TransactionSecurity {
  constructor(private readonly d: Dependencies, private readonly sessionDigest: () => string) {}
  private repo(tx: Tx) { return this.d.scope.forTransaction(tx) }
  async require(tx: Tx, actor: string, permission: Permission) {
    const session = await authenticated(this.d,this.repo(tx),this.sessionDigest(),{ permission })
    if (session.id !== actor) throw new DomainError('UNAUTHENTICATED')
  }
  historyProof(tx:Tx,key:string){return this.repo(tx).historyProof(key)}
  async record(tx: Tx, event: Audit) {
    const repo = this.repo(tx)
    const session = await authenticated(this.d,repo,this.sessionDigest())
    if (session.id !== event.actor) throw new DomainError('UNAUTHENTICATED')
    await repo.audit(event,session.roles)
  }
  claim(tx: Tx, action: Command) { return this.repo(tx).claim(action) }
  remember(tx: Tx, action: Command, result: Receipt) { return this.repo(tx).remember(action,result) }

  // Called by the HTTP error boundary only after the failing transaction unwinds.
  async denied(digest: string, requestId: string) {
    await this.d.uow.run(async tx => {
      const repo = this.repo(tx)
      const session = await repo.session(digest,false)
      if (!session || session.revoked || !session.active) return
      await repo.audit({ actor: session.id, entity: session.id, event: 'UNAUTHORIZED_ATTEMPT',
        at: session.now, reason: 'FORBIDDEN', before: null, after: null, requestId },session.roles)
    })
  }
}
