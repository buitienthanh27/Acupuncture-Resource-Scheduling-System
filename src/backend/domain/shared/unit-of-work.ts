import type { TransactionContext } from './transaction-context.js'

export interface UnitOfWork {
  run<T>(work: (context: TransactionContext) => Promise<T>): Promise<T>
}
