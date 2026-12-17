import type { TransactionContext } from '../../../../shared/domain/transaction-context.js'

export interface IdentityRepositoryScope<Repositories> {
  forTransaction(tx: TransactionContext): Repositories
}
