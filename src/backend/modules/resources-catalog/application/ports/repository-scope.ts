import type { TransactionContext } from '../../../../shared/domain/transaction-context.js'

export interface CatalogRepositoryScope<Repositories> {
  forTransaction(tx: TransactionContext): Repositories
}
