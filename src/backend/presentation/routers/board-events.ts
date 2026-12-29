import type { RequestHandler } from 'express'
import { DomainError } from '../../domain/shared/domain-error.js'

export type BoardSignal = {
  type: 'ready' | 'invalidate' | 'heartbeat' | 'resync_required'
  boardRevision: string
  recoveryEpoch: string
  serverTime: number
}
export type State = { user: string; session: string; boardRevision: string; recoveryEpoch: string; serverTime: number }
type Connection = { state: State; invalidate(): void; close(): void }

// One pending signal per connection. The database revision is authoritative even
// if a notification is lost or arrives while a heartbeat is reading the session.
export class BoardEvents {
  private clients = new Set<Connection>()
  private stopping = false
  private generation = 0

  subscribe(read: (hash: string) => Promise<State>): RequestHandler {
    return async (req, res) => {
      const hash: string = res.locals.hash
      if (!hash) {
        res.sendStatus(401)
        return
      }
      const generation = this.generation
      let first: State
      try {
        first = await read(hash)
      } catch (e) {
        res.sendStatus(e instanceof DomainError ? (e.code === 'FORBIDDEN' ? 403 : 401) : 503)
        return
      }
      if (this.stopping || res.destroyed) {
        res.end()
        return
      }
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
      res.setHeader('Cache-Control', 'no-store, no-transform')
      let closed = false,
        pending = false,
        reading = false,
        ticks = 0
      const close = () => {
        if (closed) return
        closed = true
        clearInterval(timer)
        this.clients.delete(client)
        if (!res.destroyed) res.end()
      }
      function write(type: BoardSignal['type'], { recoveryEpoch, boardRevision, serverTime }: State) {
        if (closed) return
        if (!/^\d+$/.test(boardRevision) || !recoveryEpoch || !Number.isSafeInteger(serverTime)) return close()
        const data = JSON.stringify({ type, recoveryEpoch, boardRevision, serverTime } satisfies BoardSignal)
        if (!res.write('id: ' + boardRevision + '\ndata: ' + data + '\n\n')) {
          res.destroy()
          close()
        }
      }
      const check = async (heartbeat = false) => {
        if (closed || reading) return
        reading = true
        const notify = pending
        pending = false
        try {
          const state = await read(hash)
          if (
            state.session !== first.session ||
            state.user !== first.user ||
            state.recoveryEpoch !== first.recoveryEpoch
          )
            return close()
          if (heartbeat || notify) write(heartbeat ? 'heartbeat' : 'invalidate', state)
        } catch {
          close()
        } finally {
          reading = false
          if (pending && !closed) void check()
        }
      }
      const client = {
        state: first,
        close,
        invalidate() {
          pending = true
          void check()
        }
      }
      const timer = setInterval(() => {
        void check(++ticks % 5 === 0)
      }, 1000)
      timer.unref()
      this.clients.add(client)
      res.once('close', close)
      write(req.get('Last-Event-ID') ? 'resync_required' : 'ready', first)
      if (generation !== this.generation) client.invalidate()
    }
  }
  private notify?: () => void
  onCommit(callback: () => void) {
    this.notify = callback
  }
  publish(wake = true) {
    this.generation++
    for (const client of this.clients) client.invalidate()
    if (wake && !this.stopping) this.notify?.()
  }
  revoke(user: string, session?: string) {
    this.generation++
    for (const c of this.clients) if (c.state.user === user && (!session || session === c.state.session)) c.close()
  }
  close() {
    this.stopping = true
    for (const c of this.clients) c.close()
  }
}
