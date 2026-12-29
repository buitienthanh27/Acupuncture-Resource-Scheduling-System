import type { Pool, PoolClient } from 'pg'

// Keep one dedicated session for both background loops. Never put a locked
// connection back in the pool, even after a failed startup.
export class PgDispatchLease {
  private owner?: PoolClient
  private acquiring?: Promise<void>
  private stopped = false
  constructor(
    private readonly pool: Pool,
    private readonly dataset: string,
    private readonly onLoss: () => void
  ) {}

  acquire() {
    if (this.stopped) throw new Error('Dispatch host stopped')
    return (this.acquiring ??= this.open())
  }
  private async open() {
    const client = await this.pool.connect()
    const lost = () => this.lost(client)
    client.on('error', lost)
    client.once('end', lost)
    try {
      const result = await client.query('SELECT pg_try_advisory_lock(hashtextextended($1,0)) AS acquired', [
        'clinicflow:dispatch:' + this.dataset
      ])
      if (!result.rows[0].acquired) throw new Error('Dispatch already running for this dataset')
      this.owner = client
    } catch (error) {
      client.release(true)
      throw error
    }
  }
  private lost(client: PoolClient) {
    if (this.owner !== client || this.stopped) return
    this.stopped = true
    client.release(true)
    this.onLoss()
  }
  async verify() {
    const client = this.owner
    if (this.stopped || !client) throw new Error('Dispatch has no owner')
    try {
      const result = await client.query(
        `SELECT 1 FROM pg_locks
      WHERE pid=pg_backend_pid() AND locktype='advisory' AND granted AND objsubid=1
      AND (classid::bigint<<32 | objid::bigint)=hashtextextended($1,0)`,
        ['clinicflow:dispatch:' + this.dataset]
      )
      if (!result.rowCount || this.stopped) throw new Error('Dispatch lock lost')
    } catch (error) {
      this.lost(client)
      throw error
    }
  }
  async close() {
    await this.acquiring?.catch(() => {})
    if (!this.stopped) this.owner?.release(true)
    this.stopped = true
  }
}
