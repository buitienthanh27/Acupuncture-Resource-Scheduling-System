import { useEditorState } from '../features/account/EditorMemory'
import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router'
import { useNotify } from './useNotify'
import type { Session } from '../types/session.type'
import { ApiError } from '../utils/http'
import { useConfirmation } from './useConfirmation'
import { write } from '../apis/session.api'
import s from '../features/account/System.module.css'

const messages: Record<string, string> = {
  STALE_REVISION: 'Dữ liệu đã thay đổi. Tải lại và đối chiếu trước khi lưu.',
  DUPLICATE_TEMPLATE: 'Tên mẫu đã tồn tại trong vị trí này.',
  RESOURCE_CONFLICT: 'Tên đăng nhập hoặc liên kết nhân viên đã được sử dụng.',
  INVALID_EMPLOYEE_LINK: 'Nhân viên chưa đủ điều kiện cho vị trí đã chọn.',
  RECORD_RECIPIENT_REQUIRED: 'Việc chờ hoặc quyền người nhận đã đổi. Đóng và mở lại để kiểm tra.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  INVALID_DATA: 'Kiểm tra lại thông tin vừa nhập.',
  ACTIVE_WINDOW: 'Không thể thay đổi giờ của ca đang mở.',
  INVALID_WINDOW: 'Kiểm tra giờ bắt đầu, kết thúc và khoảng ngừng nhận.',
  WINDOW_ALREADY_STARTED: 'Không thể sửa ca đã bắt đầu.'
}
export function useSystem<T>(load: (user: Session, signal: AbortSignal) => Promise<T>, retainOnRefresh = false) {
  const user = useOutletContext<Session>()
  const [snapshot, put] = useState<{ user: Session; data: T; revision: number }>()
  const data = snapshot?.user === user ? snapshot.data : undefined

  const [revision, bump] = useState(0)
  const refreshing = !!data && snapshot?.revision !== revision
  const [busy, pending] = useState(false)
  const [failure, fail] = useState('')
  const [unknown, block] = useEditorState('unconfirmed', false)
  const uncertain = unknown
  const lock = useRef(false)
  const notify = useNotify()
  const confirm = useConfirmation(busy, JSON.stringify([user.id, user.position, revision]))
  const reset = () => {
    fail('')
    block(false)
  }
  const refresh = () => {
    reset()
    if (!retainOnRefresh) put(undefined)
    bump((n) => n + 1)
  }
  useEffect(() => {
    const controller = new AbortController()
    void load(user, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) put({ user, data: value, revision })
      })
      .catch(() => {
        if (controller.signal.aborted) return
        put(undefined)
        fail('Chưa tải được dữ liệu. Kiểm tra kết nối và quyền truy cập.')
      })
    return () => {
      controller.abort()
    }
  }, [revision, load, user])
  async function run<R>(execute: () => Promise<R>, success: string, done: (value: R) => void) {
    if (refreshing || uncertain || lock.current) return
    lock.current = true
    pending(true)
    block(true)
    fail('')
    try {
      const value = await execute()
      done(value)
      refresh()
      if (success) notify(success)
    } catch (e) {
      const known = e instanceof ApiError && e.status < 500
      const code = known ? e.code : ''
      block(!known || code === 'STALE_REVISION')
      fail(
        messages[code] ??
          (known
            ? 'Không thể lưu. Kiểm tra lại dữ liệu và quyền truy cập.'
            : 'Chưa xác định kết quả. Hãy kiểm tra lại dữ liệu trước khi gửi tiếp.')
      )
    } finally {
      lock.current = false
      pending(false)
    }
  }
  const command = (path: string, body: object, method = 'POST') =>
    write<{ temporaryPassword?: string }>(path, body, user, method)
  return {
    user,
    data,
    refreshing,
    busy,
    failure,
    uncertain,
    confirm,
    refresh,
    reset,
    run,
    command,
    feedback: (failure || (uncertain && !busy)) && (
      <p role='alert' className={s.alert}>
        {failure || 'Chưa xác định kết quả. Đóng ngăn và kiểm tra lại trước khi gửi.'}
      </p>
    )
  }
}
export type SystemState<T> = ReturnType<typeof useSystem<T>>
