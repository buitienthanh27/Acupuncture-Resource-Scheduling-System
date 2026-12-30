import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router'
import type { Session } from '../../types/session.type'
import { ApiError, request } from '../resources/api'
import s from '../account/Desk.module.css'

export function useReport<T>(path: string, revision: number) {
  const [response, set] = useState<{ key: string; data?: T; error?: string }>()
  const viewer = useOutletContext<Session>().id
  const key = viewer + '|' + revision + '|' + path
  useEffect(() => {
    const cancel = new AbortController()
    void request<T>('reports/' + path, {
      headers: { 'X-ClinicFlow-Viewer': viewer },
      signal: AbortSignal.any([cancel.signal, AbortSignal.timeout(15000)])
    })
      .then((data) => {
        if (!cancel.signal.aborted) set({ key, data })
      })
      .catch((e) => {
        if (cancel.signal.aborted) return
        const status = e instanceof ApiError ? e.status : 0
        set({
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
  }, [path, key, viewer])
  const current = response?.key === key ? response : null
  return {
    data: current?.data,
    feedback: current?.error ? (
      <p role='alert' className={s.alert}>
        {current.error}
      </p>
    ) : !current ? (
      <LoadingSkeleton layout='reports' variant='list' label='Đang đọc báo cáo…' />
    ) : null
  }
}
