import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { cleanedAt, current, deadline } from './careState'
import { ApiError, readWorkspace, save, session, writeIntent } from '../resources/api'
import type { Session } from '../resources/resources'
import { useNotify } from '../../hooks/useNotify'
import { rights } from '../intake/desk'
import {
  compute,
  problem,
  sameVersion,
  who,
  type Board,
  type Evaluation,
  type Forecast,
  type Intent,
  type Panel,
  type Profile
} from './dispatch'

export function useBoard(user: Session, expire: () => void) {
  const notify = useNotify()
  const [board, store] = useState<Board>()
  const [now, tick] = useState(0)
  const anchor = useRef(0)
  const [evalResult, setResult] = useState<Evaluation>()
  const [forecast, setForecast] = useState<Forecast>()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [panel, show] = useState<Panel>()
  const [selected, pick] = useState(''),
    [bed, selectBed] = useState('')
  const [error, fail] = useState(''),
    [notice, tell] = useState(''),
    [stale, block] = useState(false)
  const [loading, load] = useState(true),
    [busy, saveBusy] = useState(false),
    [evaluating, run] = useState(false)
  const [forecasting, project] = useState(false),
    [forecastError, capacityError] = useState('')
  const writing = useRef(false),
    generation = useRef(0)
  const solver = useRef<AbortController | undefined>(undefined),
    predict = useRef<AbortController | undefined>(undefined)
  const access = rights(user.roles)
  const currentEpoch = useRef('')
  const userRef = useRef(user)
  userRef.current = user
  const handle = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && [401, 403].includes(e.status)) return expire()
      if (e instanceof ApiError && e.code === 'STALE_REVISION') block(true)
      if (e instanceof ApiError && (e.code === 'RECOVERY_REQUIRED' || e.code === 'CATALOG_UNAVAILABLE')) {
        store(undefined)
        show(undefined)
      }
      fail(problem(e))
    },
    [expire]
  )
  const evaluate = useCallback(
    async (b: Board) => {
      solver.current?.abort()
      const op = new AbortController()
      solver.current = op
      run(true)
      try {
        const r = await compute<Evaluation>(userRef.current, 'dispatch/evaluate', {}, op.signal)
        if (op.signal.aborted) return
        if (!sameVersion(b, r)) throw new ApiError(409, 'STALE_REVISION')
        setResult(r)
      } catch (e) {
        if (!op.signal.aborted) {
          setResult(undefined)
          handle(e)
        }
      } finally {
        if (solver.current === op) run(false)
      }
    },
    [handle]
  )
  const capacity = useCallback(
    async (b: Board, p: Profile | null) => {
      predict.current?.abort()
      const op = new AbortController()
      predict.current = op
      project(true)
      capacityError('')
      try {
        const r = await compute<Forecast>(
          userRef.current,
          'dispatch/shift-capacity/evaluate',
          { profile: p },
          op.signal
        )
        if (op.signal.aborted) return
        if (!sameVersion(b, r)) throw new ApiError(409, 'STALE_REVISION')
        setForecast(r)
      } catch (e) {
        if (!op.signal.aborted) {
          setForecast(undefined)
          if (e instanceof ApiError && [401, 403].includes(e.status)) handle(e)
          else capacityError(problem(e))
        }
      } finally {
        if (predict.current === op) project(false)
      }
    },
    [handle]
  )
  const refresh = useCallback(
    async (message = '', quiet = false) => {
      if (writing.current) return
      const rev = ++generation.current
      solver.current?.abort()
      predict.current?.abort()
      load(true)
      fail('')
      block(false)
      if (!quiet) tell('')
      try {
        const data = await readWorkspace<Board>('dispatch/board', userRef.current)
        if (rev !== generation.current) return
        if (currentEpoch.current && currentEpoch.current !== data.recoveryEpoch) {
          store(undefined)
          show(undefined)
          setResult(undefined)
          setForecast(undefined)
          expire()
          return
        }
        currentEpoch.current = data.recoveryEpoch
        store(data)
        anchor.current = performance.now()
        tick(data.asOf)
        tell(message)
        pick((id) =>
          data.visits.some((v) => v.id === id && v.state !== 'ALLOCATED')
            ? id
            : (data.visits.find((v) => v.state === 'QUEUED_FOR_BED')?.id ?? '')
        )
        // Keep the last values visible only during a background read of this exact revision.
        const retain = quiet && access.lead && data.asOf < data.shiftEnd
        setResult((prev) => (retain && prev && sameVersion(data, prev) ? prev : undefined))
        setForecast((prev) => (retain && prev && sameVersion(data, prev) ? prev : undefined))
        if (access.lead && data.asOf < data.shiftEnd) {
          await evaluate(data)
          if (rev === generation.current) await capacity(data, profile)
        }
      } catch (e) {
        if (rev === generation.current) {
          store(undefined)
          handle(e)
        }
      } finally {
        if (rev === generation.current) load(false)
      }
    },
    [access.lead, capacity, evaluate, expire, handle, profile]
  )
  const [stream, setStream] = useState<{ epoch: string; revision: string; resync: boolean } | null>(null)
  const [offline, disconnect] = useState(false)
  const [attempt, reconnect] = useState(0)
  useEffect(() => {
    const events = new EventSource('/api/v1/events/station-board')
    let live = true,
      last = performance.now()
    let retry: ReturnType<typeof setTimeout> | undefined
    function stale() {
      if (!live || retry !== undefined) return
      disconnect(true)
      // A terminal HTTP response leaves EventSource CLOSED. Re-subscribe and
      // wait for a fresh ready + snapshot, even when the revision is unchanged.
      events.close()
      retry = setTimeout(() => reconnect((n) => n + 1), 1500)
      void session()
        .then((next) => {
          if (live && (next.id !== userRef.current.id || next.csrfToken !== userRef.current.csrfToken)) expire()
        })
        .catch((e) => {
          if (live && e instanceof ApiError && [401, 403].includes(e.status)) expire()
        })
    }
    events.onmessage = (event) => {
      if (!live || retry !== undefined) return
      let message
      try {
        message = JSON.parse(event.data)
      } catch {
        return stale()
      }
      const { type, recoveryEpoch: epoch, boardRevision: revision } = message ?? {}
      if (
        !['ready', 'resync_required', 'heartbeat', 'invalidate'].includes(type) ||
        !epoch ||
        typeof epoch !== 'string' ||
        typeof revision !== 'string' ||
        !/^\d+$/.test(revision)
      )
        return stale()
      const resync = type === 'ready' || type === 'resync_required' || performance.now() - last > 10000
      last = performance.now()
      disconnect(false)
      setStream((prev) =>
        prev && prev.epoch === epoch && !resync && BigInt(revision) <= BigInt(prev.revision)
          ? prev
          : { epoch, revision, resync }
      )
    }
    events.onerror = stale
    const timer = setInterval(() => {
      if (performance.now() - last > 10000) stale()
    }, 1000)
    return () => {
      live = false
      events.close()
      clearInterval(timer)
      clearTimeout(retry)
    }
  }, [expire, attempt])
  const initial = useRef(true)
  const synced = useRef<typeof stream>(null)
  useEffect(() => {
    if (!stream || offline || busy || (loading && !initial.current) || synced.current === stream) return
    initial.current = false
    synced.current = stream
    if (board && stream.epoch !== board.recoveryEpoch) {
      store(undefined)
      show(undefined)
      setResult(undefined)
      setForecast(undefined)
      expire()
      return
    }
    if (board && !stream.resync && BigInt(stream.revision) <= BigInt(board.revision)) return
    if (panel) {
      block(true)
      fail('Dữ liệu đã thay đổi. Hãy tính lại trước khi xác nhận.')
      return
    }
    void refresh('', true)
  }, [board, stream, offline, busy, loading, panel, expire, refresh])
  const previousProfile = useRef(profile)
  useEffect(() => {
    if (previousProfile.current === profile) return
    previousProfile.current = profile
    void refresh()
  }, [profile, refresh])
  useEffect(
    () => () => {
      generation.current++
      solver.current?.abort()
      predict.current?.abort()
    },
    []
  )
  // Only cross a page-level boundary when a label, action or alert may change.
  // Open forms still need second-accurate validation of entered times.
  const advance = useEffectEvent((b: Board, t: number) => {
    const crossed = (value: number | null | undefined) => value != null && now < value && t >= value
    if (
      panel ||
      crossed(b.cutoff) ||
      crossed(b.shiftEnd) ||
      b.visits.some(
        (v) =>
          crossed(v.waitUntil) ||
          crossed(v.due) ||
          Math.floor((now - v.queued) / 60000) !== Math.floor((t - v.queued) / 60000)
      ) ||
      b.active.some(
        (a) => crossed(deadline(current(a))) || crossed(a.finish) || a.beds?.some((use) => crossed(cleanedAt(use)))
      )
    )
      tick(t)
  })
  useEffect(() => {
    if (!board) return
    const baseline = anchor.current,
      origin = board.asOf
    const timer = setInterval(() => {
      const t = origin + performance.now() - baseline
      advance(board, t)
      if (t >= board.shiftEnd) {
        setForecast(undefined)
        setResult(undefined)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [board])
  // Sample the clock when scheduling. A one-second tick must not reset the interval.
  const pollingDelay = useEffectEvent((visits: Board['visits']) => {
    const now = (board?.asOf ?? 0) + performance.now() - anchor.current
    const upcoming = visits.map((v) => v.waitUntil ?? 0).filter((t) => t > now)
    return Math.min(20000, ...upcoming.map((t) => Math.max(1000, t - now + 100)))
  })
  useEffect(() => {
    if (!board || busy || loading || stale) return
    let live = true
    const check = async () => {
      if (!panel) {
        void refresh('', true)
        return
      }
      try {
        const next = await readWorkspace<Board>('dispatch/board', userRef.current)
        if (!live) return
        if (next.recoveryEpoch !== board.recoveryEpoch) return expire()
        if (
          next.revision !== board.revision ||
          next.configVersion !== board.configVersion ||
          next.windowKey !== board.windowKey
        ) {
          block(true)
          fail('Dữ liệu đã thay đổi. Hãy tính lại trước khi xác nhận.')
        }
      } catch (e) {
        if (live) {
          block(true)
          handle(e)
        }
      }
    }
    const timer = setInterval(() => void check(), pollingDelay(board.visits))
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [board, busy, loading, panel, refresh, handle, expire, stale])
  const open = useCallback(
    (p?: Panel) => {
      if (writing.current || (loading && p)) return
      if (!stale) fail('')
      if (p && board) tick(board.asOf + performance.now() - anchor.current)
      show(p)
    },
    [loading, stale, board]
  )
  function reload() {
    open()
    tell('')
    void refresh('', true)
  }
  async function send(intent: Intent) {
    if (!board || writing.current || loading || stale || offline || !access.lead || !intent.reason.trim()) return
    writing.current = true
    saveBusy(true)
    fail('')
    const rev = ++generation.current
    solver.current?.abort()
    predict.current?.abort()
    try {
      const result = await save(
        writeIntent(board, intent.method ?? 'POST', intent.path, intent.data, intent.reason),
        user
      )
      if (rev !== generation.current) return
      const value = result.value as { replacement?: string; dates?: string[] }
      const a = board.active.find((x) => 'sessions/' + x.id + '/confirm-cleanup' === intent.path)
      const v = a && board.visits.find((x) => x.id === a.visit)
      const message =
        a && v
          ? intent.message +
            ' · ' +
            v.code +
            ' · ' +
            (a.counted ? 'Đã tính ' + (v.completed + 1) + '/' + (v.total ?? '—') + ' buổi' : 'Bảo lưu, không cộng buổi')
          : value?.replacement
            ? intent.message + ' · ' + who(board, value.replacement)
            : intent.message
      writing.current = false
      show(undefined)
      notify('Đã lưu thay đổi điều phối.')
      await refresh(
        value?.dates?.length
          ? message + ' · Cần xuất lại báo cáo ngày ' + value.dates.join(', ')
          : a || value?.replacement
            ? message
            : ''
      )
      if (intent.keepBed) {
        selectBed(intent.keepBed)
        show('bed')
      }
    } catch (e) {
      if (rev !== generation.current) return
      if (!(e instanceof ApiError) || e.status >= 500 || e.status === 409) block(true)
      handle(e)
    } finally {
      writing.current = false
      saveBusy(false)
    }
  }
  return {
    board,
    user,
    access,
    now,
    evalResult,
    forecast,
    profile,
    setProfile,
    panel,
    open,
    selected,
    pick,
    bed,
    selectBed,
    busy,
    loading: loading && !offline,
    stale: stale || offline,
    error: offline ? 'Mất kết nối cập nhật. Đang kết nối lại…' : error,
    notice,
    reload,
    send,
    forecastError,
    evaluating,
    forecasting,
    handle,
    cancelForecast: () => {
      predict.current?.abort()
      setForecast(undefined)
      capacityError('Đã hủy dự báo.')
    },
    cancelEvaluate: () => {
      solver.current?.abort()
      setResult(undefined)
      fail('Đã hủy tính phương án.')
    }
  }
}
export type BoardUI = ReturnType<typeof useBoard> & { board: Board }
