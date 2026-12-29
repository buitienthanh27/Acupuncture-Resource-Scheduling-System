import { createServer } from 'node:http'
import { once } from 'node:events'
import express from 'express'
import { it, expect, vi } from 'vitest'
import { auth, cookie, db, post, router, runtime } from './clinic-api.js'
import { prepare } from './scheduling-fixture.js'
import { SchedulingExecutor } from '../../src/backend/infrastructure/workers/scheduling/executor.js'
import { fixture, demand, at } from '../unit/scheduling-fixture.js'

it('SIM-04 serves revision-only SSE during worker execution and closes on revocation without extending idle', async () => {
  const host = createServer(express().use('/api/v1', router))
  host.listen(0, '127.0.0.1')
  await once(host, 'listening')
  const address = host.address()
  if (!address || typeof address === 'string') throw new Error('Missing port')
  const path = 'http://127.0.0.1:' + address.port + '/api/v1/events/station-board'
  const control = new AbortController()
  try {
    expect((await fetch(path)).status).toBe(401)
    const activity = async () =>
      (await runtime.query('SELECT max(last_seen_at)::text AS latest FROM user_sessions')).rows[0].latest
    const initial = await activity()
    const stream = await fetch(path, { headers: { cookie }, signal: control.signal })
    expect(stream.status).toBe(200)
    const reader = stream.body!.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ''
    const read = async () => {
      while (!buffer.includes('\n\n')) {
        const chunk = await reader.read()
        if (chunk.done) return null
        buffer += chunk.value
      }
      const offset = buffer.indexOf('\n\n'),
        message = buffer.slice(0, offset)
      buffer = buffer.slice(offset + 2)
      const data = JSON.parse(message.slice(message.indexOf('data: ') + 6))
      expect(Object.keys(data).sort()).toEqual(['boardRevision', 'recoveryEpoch', 'serverTime', 'type'])
      return data
    }
    expect(await read()).toMatchObject({ type: 'ready', recoveryEpoch: db.epoch })
    const trial = fixture([{ ...demand('S1'), patient: 'S1', orderId: 'S1' }], 17)
    trial.policy.budgetMs = 2000
    const delayed = new SchedulingExecutor(1, new URL('./fixtures/scheduling-stalled.mjs', import.meta.url))
    const run = delayed.run.bind(delayed)
    const start = Promise.withResolvers<void>()
    const spy = vi.spyOn(SchedulingExecutor.prototype, 'run').mockImplementationOnce((job, signal) => {
      const work = run(job, signal)
      start.resolve()
      return work
    })
    try {
      let done = false
      const pending = auth(post('/simulations/run'))
        .send({ dataset: 'SYNTHETIC', snapshot: trial, seed: 'check', horizon: at(17) })
        .then((r) => {
          done = true
          return r.status
        })
      await start.promise
      await prepare()
      expect((await read()).type).toBe('invalidate')
      expect(done).toBe(false)
      expect(await pending).toBe(200)
    } finally {
      spy.mockRestore()
    }
    await db.pool.query('UPDATE clinic_operational_state SET board_revision=9007199254740993')
    let heartbeat = await read()
    while (heartbeat?.type === 'invalidate') heartbeat = await read()
    expect(heartbeat).toMatchObject({ type: 'heartbeat', boardRevision: '9007199254740993' })
    expect(await activity()).toBe(initial)
    await auth(post('/auth/logout')).send({}).expect(204)
    expect(await read()).toBeNull()
  } finally {
    control.abort()
    host.closeAllConnections()
    host.close()
  }
}, 16000)
