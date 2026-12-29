import type { Pool, PoolClient } from 'pg'
import { expect } from 'vitest'
import { setTimeout as delay } from 'node:timers/promises'

export async function contendForBed(pool: Pool, session: string, bed: string, stress: boolean) {
  // Establish all connections before taking the lock. Pool queueing is not a GiST conflict.
  const writers = stress ? 49 : 9
  const clients: PoolClient[] = []
  const sql = `INSERT INTO resource_reservations(id,session_id,resource_kind,resource_id,reservation_phase,occupied_range)
    VALUES(uuidv4(),$1,'BED',$2,'ACTUAL',tstzrange(now(),NULL,'[)'))`
  const args = [session, bed]
  let running = true
  let reads = 0
  const background: Promise<void>[] = []
  const readerErrors: unknown[] = []
  let contention: Promise<string[][]> | undefined
  try {
    for (let i = 0; i < 1 + writers + (stress ? 3 : 0); i++) clients.push(await pool.connect())
    const winner = clients[0]!
    const rivals = clients.slice(1, 1 + writers)
    const readers = clients.slice(1 + writers)
    const observe = async (client: PoolClient) => {
      while (running) {
        const result = await client.query('SELECT count(*)::int AS n FROM resource_reservations WHERE resource_id=$1', [
          bed
        ])
        expect(result.rows[0].n).toBeLessThanOrEqual(1)
        reads++
        await delay(5)
      }
    }
    for (const reader of readers)
      background.push(
        observe(reader).catch((error) => {
          readerErrors.push(error)
        })
      )
    await winner.query('BEGIN')
    await winner.query(sql, args)
    const before = reads
    contention = Promise.all(
      rivals.map(async (client, index) => {
        const results: string[] = []
        for (let n = index; n < 49; n += writers) {
          try {
            await client.query(sql, args)
            results.push('unexpected success')
          } catch (error) {
            const failure = error as { code?: string; message?: string }
            results.push(failure.code ?? failure.message ?? 'unknown driver error')
          }
        }
        return results
      })
    )
    // Count distinct server processes waiting for this transaction, not unrelated locks.
    await expect
      .poll(
        async () =>
          (
            await winner.query(`SELECT count(DISTINCT pid)::int AS waiting FROM pg_locks
      WHERE NOT granted AND locktype='transactionid' AND pg_backend_pid()=ANY(pg_blocking_pids(pid))`)
          ).rows[0].waiting,
        { timeout: 3000, interval: 20 }
      )
      .toBe(writers)
    if (stress) await expect.poll(() => reads - before, { timeout: 1000, interval: 10 }).toBeGreaterThanOrEqual(6)
    await winner.query('COMMIT')
    expect((await contention).flat()).toEqual(Array(49).fill('23P01'))
    const holds = await winner.query('SELECT session_id FROM resource_reservations WHERE resource_id=$1', [bed])
    expect(holds.rows).toEqual([{ session_id: session }])
    if (stress)
      console.info('BED contention: 49 blocked writers, 49 conflicts, 1 hold, background reads:', reads - before)
  } finally {
    running = false
    // Closing the winner also rolls back its transaction if a barrier fails.
    clients.shift()?.release(true)
    try {
      await Promise.all(background)
      await contention
      expect(readerErrors).toEqual([])
    } finally {
      for (const client of clients) client.release()
    }
  }
}
