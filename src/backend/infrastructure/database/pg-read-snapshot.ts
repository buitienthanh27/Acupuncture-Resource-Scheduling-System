import type { ReadSnapshotContext, ReadSnapshotRunner } from '../../domain/shared/read-snapshot-runner.js'
import type { TransactionContext } from '../../domain/shared/transaction-context.js'
import type { PgUnitOfWork } from './pg-unit-of-work.js'

// Keep read contexts opaque even though both sets of adapters use the same connection pool.
export class PgReadSnapshotRunner implements ReadSnapshotRunner {
  private readonly active = new WeakMap<ReadSnapshotContext, TransactionContext>()
  constructor(private readonly uow: PgUnitOfWork) {}
  // A workstation read locks the account and station, which PostgreSQL forbids in READ ONLY.
  async runWithLocks<T>(work: (tx: TransactionContext) => Promise<T>) {
    const read = () =>
      this.uow.run(async (tx) => {
        await this.uow.resolve(tx).query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ')
        return work(tx)
      })
    try {
      return await read()
    } catch (error) {
      // A heartbeat may commit after our snapshot was taken but before the
      // session row was locked. Restart this read once, including all auth
      // and assignment checks. Commands never run through this reader.
      if (!(error instanceof Error) || !('code' in error) || error.code !== '40001') throw error
      return read()
    }
  }
  transaction(ctx: ReadSnapshotContext) {
    const tx = this.active.get(ctx)
    if (!tx) throw new Error('Inactive snapshot context')
    return tx
  }
  run<T>(read: (context: ReadSnapshotContext) => Promise<T>) {
    return this.uow.run(async (tx) => {
      await this.uow.resolve(tx).query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY')
      const ctx = Object.freeze({}) as ReadSnapshotContext
      this.active.set(ctx, tx)
      try {
        return await read(ctx)
      } finally {
        this.active.delete(ctx)
      }
    })
  }
}
