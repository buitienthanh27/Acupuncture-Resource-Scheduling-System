import { createServer } from 'node:http'
import { once } from 'node:events'
import { it, expect } from 'vitest'
import express from 'express'
import { api, auth, cookie, db, events, post, router, sessionFor } from './clinic-api.js'
import { BoardEvents } from '../../src/backend/presentation/routers/board-events.js'

it('EXE-05/06 reconnect gets current state after a lost publish, removing the other account closes only its stream', async () => {
  const leader = await sessionFor('desk', 'TEAM_LEAD')
  const second = leader(api.get('/api/v1/auth/me')).get('Cookie')
  const host = createServer(express().use('/api/v1', router))
  host.listen(0, '127.0.0.1')
  await once(host, 'listening')
  const address = host.address()
  if (!address || typeof address === 'string') throw Error('port')
  const stream = async (token: string, last?: string) => {
    const res = await fetch('http://127.0.0.1:' + address.port + '/api/v1/events/station-board', {
      signal: AbortSignal.timeout(8000),
      headers: { cookie: token, ...(last ? { 'Last-Event-ID': last } : {}) }
    })
    expect(res.status).toBe(200)
    const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ''
    async function next() {
      while (!buffer.includes('\n\n')) {
        const chunk = await reader.read()
        if (chunk.done) return null
        buffer += chunk.value
      }
      const [message, ...tail] = buffer.split('\n\n')
      buffer = tail.join('\n\n')
      return JSON.parse(message!.split('data: ')[1]!)
    }
    return { next, cancel: () => reader.cancel() }
  }
  try {
    const first = await stream(cookie)
    const prior = await first.next()
    await first.cancel()
    await db.pool.query('UPDATE clinic_operational_state SET board_revision=9007199254740995')
    const owner = await stream(cookie, prior.boardRevision)
    expect(await owner.next()).toMatchObject({ type: 'resync_required', boardRevision: '9007199254740995' })
    const desk = await stream(String(second))
    expect(await desk.next()).toMatchObject({ type: 'ready' })
    await db.pool.query("UPDATE users SET is_active=false WHERE username='desk'")
    events.publish()
    expect(await desk.next()).toBeNull()
    expect(await owner.next()).toMatchObject({ type: 'invalidate' })
    const backup = await sessionFor('backup', 'ADMIN')
    const idle = await stream(String(backup(api.get('/api/v1/auth/me')).get('Cookie')))
    expect(await idle.next()).toMatchObject({ type: 'ready' })
    await db.pool.query(
      "UPDATE user_sessions SET last_seen_at=now()-interval '31 minutes' WHERE user_id IN (SELECT id FROM users WHERE username='backup')"
    )
    // No publish or explicit revoke. The database sweep must close an idle desk.
    expect(await idle.next()).toBeNull()
    await backup(api.get('/api/v1/auth/me')).expect(401)
    await auth(api.get('/api/v1/auth/me')).expect(200)
    await auth(post('/auth/logout')).send({}).expect(204)
    expect(await owner.next()).toBeNull()
  } finally {
    host.closeAllConnections()
    host.close()
  }
}, 12000)

it('EXE-06 real sockets: raced initial snapshot, backpressure disconnect, new process without replay', async () => {
  const read = Promise.withResolvers<void>(),
    go = Promise.withResolvers<void>()
  let revision = '9',
    events = new BoardEvents(),
    slow = false
  const host = createServer(
    express().get('/events', (req, res, next) => {
      res.locals.hash = 'test'
      const write = res.write.bind(res)
      res.write = ((chunk: string) => (slow ? false : write(chunk))) as typeof res.write
      return events.subscribe(async () => {
        const boardRevision = revision
        read.resolve()
        await go.promise
        return { boardRevision, recoveryEpoch: 'epoch', serverTime: 1, user: 'u', session: 's' }
      })(req, res, next)
    })
  )
  host.listen(0, '127.0.0.1')
  await once(host, 'listening')
  const address = host.address()
  if (!address || typeof address === 'string') throw Error('port')
  const connect = (last = '') =>
    fetch('http://127.0.0.1:' + address.port + '/events', {
      signal: AbortSignal.timeout(6000),
      headers: { 'Last-Event-ID': last }
    })
  try {
    const initial = connect()
    await read.promise
    revision = '10'
    events.publish()
    go.resolve()
    const response = await initial
    const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader()
    let text = ''
    while (!text.includes('id: 10')) {
      const chunk = await reader.read()
      if (chunk.done) break
      text += chunk.value
    }
    expect(text).toMatch(/id: 9.*ready.*id: 10.*invalidate/s)
    slow = true
    events.publish()
    await expect(reader.read()).rejects.toThrow()
    events.close()
    events = new BoardEvents()
    slow = false
    revision = '11'
    const restarted = await connect('10')
    events.close()
    expect(await restarted.text()).toMatch(/id: 11.*resync_required/s)
  } finally {
    events.close()
    host.closeAllConnections()
    host.close()
  }
}, 10000)
