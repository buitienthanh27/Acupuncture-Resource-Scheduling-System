import type { TransactionContext } from '../../domain/shared/transaction-context.js'

export interface RepositoryScope<T> {
  forTransaction(tx: TransactionContext): T
}
