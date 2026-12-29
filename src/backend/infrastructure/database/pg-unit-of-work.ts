import type { Pool, PoolClient } from 'pg'
import type { TransactionContext } from '../../domain/shared/transaction-context.js'
import type { UnitOfWork } from '../../domain/shared/unit-of-work.js'

export class PgUnitOfWork implements UnitOfWork {
  private readonly clients = new WeakMap<TransactionContext, PoolClient>()

  constructor(private readonly pool: Pick<Pool, 'connect'>) {}

  // Expose only to persistence adapters at composition time.
  readonly resolve = (context: TransactionContext): PoolClient => {
    const client = this.clients.get(context)
    if (!client) throw new Error('Inactive transaction context')
    return client
  }

  async run<T>(work: (context: TransactionContext) => Promise<T>): Promise<T> {
    const client = await this.pool.connect()
    const context = Object.freeze({}) as TransactionContext
    let discard = true
    let connectionLost = false
    const onError = () => {
      connectionLost = true
    }
    client.on('error', onError)
    try {
      await client.query('BEGIN')
      this.clients.set(context, client)
      let value: T
      try {
        value = await work(context)
      } catch (cause) {
        this.clients.delete(context)
        try {
          await client.query('ROLLBACK')
          discard = false
        } catch {
          // Keep the original error and discard the broken connection.
        }
        throw cause
      }
      this.clients.delete(context)
      const result = await client.query('COMMIT')
      if (result.command !== 'COMMIT') throw new Error('Transaction did not commit')
      discard = false
      return value
    } finally {
      this.clients.delete(context)
      client.off('error', onError)
      client.release(discard || connectionLost)
    }
  }
}
