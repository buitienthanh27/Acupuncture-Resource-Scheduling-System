import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router'
import type { Session } from '../../types/session.type'
import { ApiError, request } from '../resources/api'
import s from '../account/Desk.module.css'

export function useReport<T>(path: string, revision: number, keepList = false) {
  const [response, set] = useState<{ scope: string; key: string; data?: T; error?: string }>()
  const { id: viewer, position, roles } = useOutletContext<Session>()
  const scope = JSON.stringify([viewer, position, roles, path.split('?')[0]])
  const key = scope + '|' + revision + '|' + path
  useEffect(() => {
    const cancel = new AbortController()
    void request<T>('reports/' + path, {
      headers: { 'X-ClinicFlow-Viewer': viewer },
      signal: AbortSignal.any([cancel.signal, AbortSignal.timeout(15000)])
    })
      .then((data) => {
        if (!cancel.signal.aborted) set({ scope, key, data })
      })
      .catch((e) => {
        if (cancel.signal.aborted) return
        const status = e instanceof ApiError ? e.status : 0
        set({
          scope,
          key,
          error:
            status === 403
              ? 'Không có quyền xem báo cáo này.'
              : status === 422
                ? 'Kiểm tra ngày và điều kiện lọc.'
                : 'Chưa thể đọc báo cáo. Hãy tải lại.'
        })
      })
    return () => cancel.abort()
  }, [path, key, viewer, scope])
  const current = response?.key === key ? response : null
  // Only lists can retain a read-only snapshot. Detail requests must never show a different person.
  const previous = keepList && !current && response?.scope === scope ? response.data : undefined
  return {
    refreshing: previous !== undefined,
    data: current?.data ?? previous,
    feedback: current?.error ? (
      <p role='alert' className={s.alert}>
        {current.error}
      </p>
    ) : previous !== undefined ? (
      <p role='status' className={s.note}>
        Đang cập nhật. Bên dưới là kết quả lần trước.
      </p>
    ) : !current ? (
      <LoadingSkeleton layout='reports' variant='list' label='Đang đọc báo cáo…' />
    ) : null
  }
}
