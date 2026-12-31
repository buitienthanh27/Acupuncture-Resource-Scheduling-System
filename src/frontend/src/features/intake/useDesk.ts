import { workspaceActivity } from '../../apis/session.api'
import { clientHeaders } from '../account/client'
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { ApiError, readWorkspace, session, writeIntent, save } from '../resources/api'
import type { Session } from '../resources/resources'
import { messages, type Choice, type Desk, type Mutation, type Preview } from './desk'

function denied(error: unknown) {
  return (
    error instanceof ApiError &&
    ([401, 403].includes(error.status) || ['RECOVERY_REQUIRED', 'DATASET_MISMATCH'].includes(error.code))
  )
}
function same(a: Session, b: Session) {
  return a.id === b.id && a.csrfToken === b.csrfToken && a.roles.join() === b.roles.join()
}
export function useDesk(initial = '', queueVisible = false) {
  const [space, setSpace] = useState<{ user: Session; data: Desk; at: number; term: string }>()
  const [choice, select] = useState<Choice>()
  const [query, setQuery] = useState(initial)
  const [error, report] = useState(''),
    [notice, notify] = useState(''),
    [blocked, block] = useState(false)
  const [busy, setBusy] = useState(true),
    [locked, lock] = useState(false)
  const [now, tick] = useState(0)
  const counter = useRef(0),
    last = useRef(0),
    writing = useRef(false)
  const current = useRef<typeof space>(undefined)
  const pending = useRef<ReturnType<typeof writeIntent> | undefined>(undefined)
  const expire = useCallback(() => {
    ++counter.current
    current.current = undefined
    pending.current = undefined
    writing.current = false
    select(undefined)
    setSpace(undefined)
    setQuery('')
    lock(true)
    setBusy(false)
    notify('')
    report('')
    block(false)
  }, [])
  const refresh = useCallback(
    async (term: string, message = '') => {
      const id = ++counter.current
      setBusy(true)
      try {
        const user = await session()
        if (counter.current !== id) return
        const old = current.current
        if (old && !same(old.user, user)) return expire()
        const data = await readWorkspace<Desk>('intake?q=' + encodeURIComponent(term), user)
        if (counter.current !== id) return
        if (old && old.data.recoveryEpoch !== data.recoveryEpoch) return expire()
        const next = { data, user, at: performance.now(), term }
        current.current = next
        setSpace(next)
        tick(data.now)
        lock(false)
        report('')
        block(false)
        notify(message || (pending.current ? 'Đã tải lại dữ liệu. Đối chiếu kết quả trước khi gửi lại.' : ''))
      } catch (e) {
        if (counter.current !== id) return
        if (denied(e)) return expire()
        report((message ? message + ' ' : '') + 'Chưa tải được dữ liệu hiện tại. Hãy thử lại.')
        block(true)
      } finally {
        if (counter.current === id) setBusy(false)
      }
    },
    [expire]
  )
  useEffect(
    () => () => {
      counter.current++
    },
    []
  )
  useEffect(() => {
    if (locked) return
    const timer = setTimeout(
      () => {
        if (!writing.current) void refresh(query)
      },
      query ? 250 : 0
    )
    return () => clearTimeout(timer)
  }, [query, refresh, locked])
  const user = space?.user
  useEffect(() => {
    if (!user) return
    const timer = setTimeout(expire, Math.min(user.idleUntil, user.expires) - Date.now())
    let live = true
    const activity = () => {
      if (Date.now() - last.current < 30000) return
      last.current = Date.now()
      void workspaceActivity(user)
        .then((next) => {
          if (!live) return
          if (!same(user, next)) return expire()
          if (current.current?.user === user) {
            current.current = { ...current.current, user: next }
            setSpace(current.current)
          }
        })
        .catch((e) => {
          if (live && denied(e)) expire()
        })
    }
    const verify = () => {
      void session()
        .then((next) => {
          if (live && !same(user, next)) expire()
        })
        .catch((e) => {
          if (live && denied(e)) expire()
        })
    }
    window.addEventListener('keydown', activity)
    window.addEventListener('pointerdown', activity)
    window.addEventListener('focus', verify)
    return () => {
      live = false
      clearTimeout(timer)
      window.removeEventListener('keydown', activity)
      window.removeEventListener('pointerdown', activity)
      window.removeEventListener('focus', verify)
    }
  }, [user, expire])
  const advance = useEffectEvent(() => {
    if (!space) return
    const { data, at, term } = space
    const t = data.now + performance.now() - at
    // The heading owns its seconds. Recompute the desk only when a displayed value changes.
    const crossed = (value: number | null | undefined) => value != null && now < value && t >= value
    const shift = data.window
    if (
      choice ||
      crossed(shift?.end) ||
      crossed(shift?.until ?? shift?.cutoff) ||
      (queueVisible &&
        (data.holds.some((h) => crossed(h.start) || crossed(h.end)) ||
          data.queue.some((v) => {
            if (v.state === 'IN_INITIAL_EXAM' && v.due) {
              if (crossed(v.due)) return true
              if (t < v.due) return false
            }
            const since = v.state === 'IN_INITIAL_EXAM' && v.due ? v.due : (v.queuedAt ?? v.arrivedAt)
            return Math.floor((t - since) / 60000) !== Math.floor((now - since) / 60000)
          })))
    )
      tick(t)
    if (!choice && !busy && !blocked && term === query && t - data.now >= 30000) void refresh(term)
  })
  useEffect(() => {
    if (!space) return
    if (queueVisible || choice) advance()
    const timer = setInterval(advance, 1000)
    return () => clearInterval(timer)
  }, [space, queueVisible, choice])
  const close = () => {
    select(undefined)
    report('')
  }
  const reload = () => {
    if (!writing.current) {
      close()
      void refresh(query)
    }
  }
  async function send(change: Mutation, preview?: (result: Preview) => void) {
    if (!space || busy || writing.current || blocked || space.term !== query) return
    const ticket = ++counter.current
    writing.current = true
    setBusy(true)
    report('')
    notify('')
    const action = writeIntent(space.data, change.method ?? 'POST', change.path, change.data, change.reason)
    try {
      const active = await session(space.user)
      if (ticket !== counter.current) return
      if (!same(active, space.user)) return expire()
      if (preview) {
        const response = await fetch('/api/v1/' + action.path, {
          method: 'POST',
          cache: 'no-store',
          credentials: 'same-origin',
          signal: AbortSignal.timeout(12000),
          headers: clientHeaders({ 'Content-Type': 'application/json', 'X-CSRF-Token': active.csrfToken }),
          body: action.body
        })
        const body = await response.json()
        if (!response.ok) throw new ApiError(response.status, body.error?.code ?? 'INVALID_CSV')
        if (ticket === counter.current) preview(body)
        return
      }
      const old = pending.current
      if (!old || old.path !== action.path || old.method !== action.method || old.body !== action.body)
        pending.current = action
      await save(pending.current!, active)
      if (ticket !== counter.current) return
      pending.current = undefined
      close()
      await refresh(query, change.message)
    } catch (e) {
      if (ticket !== counter.current) return
      if (denied(e)) return expire()
      const known = e instanceof ApiError && e.status < 500
      if (known && !preview) pending.current = undefined
      if (
        !preview &&
        (!known ||
          [
            'STALE_REVISION',
            'ACTIVE_VISIT',
            'INTAKE_CLOSED',
            'OUTSIDE_WINDOW',
            'RESOURCE_CONFLICT',
            'PROCEDURE_LIMIT',
            'HISTORY_REVIEW'
          ].includes(e.code))
      )
        block(true)
      report(
        known
          ? (messages[e.code] ?? 'Yêu cầu chưa hợp lệ. Kiểm tra lại thông tin.')
          : preview
            ? 'Không đọc được kết quả xem trước.'
            : 'Chưa rõ kết quả lưu. Hãy tải lại để đối chiếu.'
      )
    } finally {
      writing.current = false
      if (ticket === counter.current) setBusy(false)
    }
  }
  return {
    space,
    choice,
    select,
    query,
    setQuery,
    notice,
    error,
    busy: busy || (!!space && space.term !== query),
    now,
    blocked,
    locked,
    close,
    reload,
    send,
    expire
  }
}
export type Controller = ReturnType<typeof useDesk>
