import { workspaceActivity } from '../../apis/session.api'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSaveNotice } from '../../hooks/useNotify'
import { ApiError, readWorkspace, session, save, type writeIntent, type Version } from './api'
import { schedule, staffing } from './administration'
import { catalog } from './catalog'
import type { Session } from './resources'

import type { ConditionCatalog } from './Conditions'
type Source = 'staff' | 'schedule' | 'catalog' | 'conditions'
async function load(source: Source, user: Session) {
  if (source === 'conditions')
    return { kind: 'conditions' as const, value: await readWorkspace<ConditionCatalog>('catalog/conditions', user) }
  if (source === 'staff') return { kind: 'staff' as const, value: await staffing(user) }
  if (source === 'schedule') return { kind: 'schedule' as const, value: await schedule(user) }
  return { kind: 'catalog' as const, value: await catalog(user) }
}
type Data = Awaited<ReturnType<typeof load>>
type Intent = ReturnType<typeof writeIntent>
interface Issue {
  text: string
  reload: boolean
}
const messages: Record<string, string> = {
  LINKED_CATALOG: 'Mục này còn được liên kết. Hãy kiểm tra bệnh chi tiết, lịch sử mẫu hoặc trạm của phòng.',
  DUPLICATE_CONDITION: 'Đã có mã hoặc tên này. Hãy đối chiếu danh sách.',
  INACTIVE_DIAGNOSIS: 'Mã bệnh không còn áp dụng.',
  INVALID_STEP: 'Kiểm tra thứ tự và thời lượng các bước.',
  INVALID_PACKAGE: 'Kiểm tra các thủ thuật và cặp được phép.',
  INVALID_CALENDAR: 'Kiểm tra mã ca và thời gian ngừng nhận.',
  INVALID_WINDOW: 'Kiểm tra thời gian hoặc các ca chồng lấn.',
  WINDOW_ALREADY_STARTED: 'Khung giờ này đã bắt đầu. Hãy chọn khung giờ tương lai.',
  INVALID_RANGE: 'Thời điểm kết thúc phải sau thời điểm bắt đầu.',
  INACTIVE_PROCEDURE: 'Thủ thuật đã ngừng áp dụng.',
  INVALID_POLICY: 'Kiểm tra các định mức và giới hạn tính toán.',
  RETIRED: 'Mã đã ngừng sử dụng. Hãy kiểm tra lịch sử.',
  RESOURCE_CONFLICT: 'Trùng mã, trùng thời gian hoặc nguồn lực đã thay đổi. Tải lại để đối chiếu.',
  ACTIVE_WINDOW: 'Không thể đổi ca đang vận hành.',
  STALE_REVISION: 'Dữ liệu đã thay đổi. Bản nháp vẫn được giữ.',
  IMMUTABLE_VERSION: 'Phiên bản này đã được xử lý. Hãy đối chiếu lịch sử.'
}
const denied = (e: unknown) => e instanceof ApiError && [401, 403].includes(e.status)
const changedUser = (a: Session, b: Session) =>
  a.id !== b.id || a.csrfToken !== b.csrfToken || a.roles.join() !== b.roles.join()
export interface Controls {
  user: Session
  revision: string
  busy: boolean
  issue: Issue | undefined
  reload(): void
  submit(action: Intent): void
  expire(): void
}

// Read again after each commit. A stale or unacknowledged command always needs an explicit comparison.
export function useAdministration(source: Source) {
  const [space, setSpace] = useState<{ user: Session; data: Data }>()
  const [busy, setBusy] = useState(true)
  const [issue, warn] = useState<Issue>()
  const [notice, notify] = useSaveNotice()
  const [expired, lock] = useState(false)
  const [generation, reset] = useState(0)
  const request = useRef(0)
  const unresolved = useRef<Intent | undefined>(undefined)
  const last = useRef(0)
  const expire = useCallback(() => {
    request.current++
    unresolved.current = undefined
    setSpace(undefined)
    notify('')
    lock(true)
    setBusy(false)
    warn(undefined)
  }, [notify])
  const refresh = useCallback(
    async (previous?: { user: Session; data: Data }, message = '', success = false) => {
      const ticket = ++request.current
      setBusy(true)
      try {
        const user = await session()
        if (ticket !== request.current) return
        if (previous && changedUser(user, previous.user)) return expire()
        const data = await load(source, user)
        if (ticket !== request.current) return
        if (previous && previous.data.value.recoveryEpoch !== data.value.recoveryEpoch) {
          unresolved.current = undefined
          reset((n) => n + 1)
          message = 'Dữ liệu đã phục hồi. Hãy kiểm tra lại trước khi sửa.'
          success = false
        }
        setSpace({ user, data })
        warn(undefined)
        lock(false)
        notify(
          message ||
            (unresolved.current ? 'Đã tải dữ liệu hiện tại. Hãy kiểm tra kết quả trước khi thao tác tiếp.' : ''),
          success
        )
      } catch (e) {
        if (ticket !== request.current) return
        if (denied(e)) return expire()
        if (e instanceof ApiError && e.code === 'RECOVERY_REQUIRED') setSpace(undefined)
        warn({
          text: message
            ? message + ' Chưa tải được danh sách mới.'
            : 'Chưa tải được dữ liệu. Hãy kiểm tra lại kết nối và phiên làm việc.',
          reload: true
        })
      } finally {
        if (ticket === request.current) setBusy(false)
      }
    },
    [expire, source, notify]
  )
  useEffect(() => {
    void refresh()
    return () => {
      request.current += 1
    }
  }, [refresh])
  const user = space?.user
  useEffect(() => {
    if (!user) return
    let live = true
    const timer = setTimeout(expire, Math.min(user.idleUntil, user.expires) - Date.now())
    const active = () => {
      if (Date.now() - last.current < 30000) return
      last.current = Date.now()
      void workspaceActivity(user)
        .then((next) => {
          if (!live) return
          if (changedUser(next, user)) return expire()
          setSpace((s) => (s?.user === user ? { ...s, user: next } : s))
        })
        .catch((e) => {
          if (live && denied(e)) expire()
        })
    }
    window.addEventListener('pointerdown', active)
    window.addEventListener('keydown', active)
    return () => {
      live = false
      clearTimeout(timer)
      window.removeEventListener('pointerdown', active)
      window.removeEventListener('keydown', active)
    }
  }, [user, expire])
  async function submit(action: Intent) {
    if (busy || !space || issue?.reload) return
    const id = ++request.current
    setBusy(true)
    notify('')
    warn(undefined)
    const prior = unresolved.current
    if (!prior || prior.path !== action.path || prior.body !== action.body || prior.method !== action.method)
      unresolved.current = action
    try {
      const result = await save(unresolved.current ?? action, space.user)
      if (id !== request.current) return
      unresolved.current = undefined
      // Never initialize a fresh form with the snapshot from before the commit.
      setSpace(undefined)
      reset((n) => n + 1)
      await refresh(
        space,
        result.pending ? 'Đang bàn giao. Nhân viên không nhận thêm việc mới.' : 'Đã lưu thay đổi.',
        !result.pending
      )
    } catch (e) {
      if (id !== request.current) return
      setBusy(false)
      if (denied(e)) return expire()
      if (e instanceof ApiError && e.status < 500) {
        unresolved.current = undefined
        warn({
          text: messages[e.code] ?? 'Không thể lưu. Kiểm tra dữ liệu và phiên bản đã chọn.',
          reload: e.status === 409 || e.status === 404
        })
      } else {
        if (e instanceof ApiError && e.code === 'RECOVERY_REQUIRED') setSpace(undefined)
        warn({
          text: 'Chưa xác định được kết quả lưu. Hãy tải lại để đối chiếu. Hệ thống không tự gửi lại lệnh.',
          reload: true
        })
      }
    }
  }
  const reload = () => {
    if (!busy) void refresh(space)
  }
  const controls: Controls | undefined =
    user && space ? { user, revision: space.data.value.revision, busy, issue, reload, submit, expire } : undefined
  return { controls, data: space?.data, generation, busy, expired, notice, issue, reload }
}

export const sameVersion = (a: Version, b: Version) =>
  a.actorId === b.actorId &&
  a.recoveryEpoch === b.recoveryEpoch &&
  a.revision === b.revision &&
  a.configVersion === b.configVersion
