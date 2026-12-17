import type { TransactionContext } from '../../../../shared/domain/transaction-context.js'

export interface ClinicalRepositoryScope<Repositories> {
  forTransaction(tx: TransactionContext): Repositories
}
