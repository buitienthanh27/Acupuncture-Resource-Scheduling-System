import { useEffect, useState } from 'react'
import medicalRecordApi from '../apis/medical-record.api'
import type { Detail } from '../features/clinical/types'
import { ApiError } from '../utils/http'

type Read = { viewer: string; visitId: string; attempt: number; data?: Detail; error?: string; unavailable?: boolean }

export default function useClosurePaperDetail(viewer: string, visitId?: string) {
  const [attempt, update] = useState(0)
  const [read, store] = useState<Read>()
  useEffect(() => {
    if (!visitId) return
    const controller = new AbortController()
    const { signal } = controller
    void medicalRecordApi
      .getVisit(viewer, visitId, AbortSignal.any([signal, AbortSignal.timeout(12000)]))
      .then((data) => {
        if (!signal.aborted) store({ viewer, visitId, attempt, data })
      })
      .catch((error) => {
        if (signal.aborted) return
        const unavailable = error instanceof ApiError && [401, 403, 404].includes(error.status)
        store((previous) => {
          const data =
            !unavailable && previous?.viewer === viewer && previous.visitId === visitId ? previous.data : undefined
          return {
            viewer,
            visitId,
            attempt,
            ...(data ? { data } : {}),
            unavailable,
            error: unavailable
              ? 'Đợt không còn trong phạm vi quyền. Hãy tra lại theo mã bệnh nhân.'
              : 'Chưa đọc được bản đang lưu. Kiểm tra kết nối rồi đọc lại.'
          }
        })
      })
    return () => controller.abort()
  }, [viewer, visitId, attempt])
  const current = read?.viewer === viewer && read.visitId === visitId ? read : undefined
  return {
    detail: current?.data,
    checked: current?.data && !current.error ? current.attempt : undefined,
    reading: !!visitId && current?.attempt !== attempt,
    error: current?.attempt === attempt ? current.error : undefined,
    unavailable: !!current?.unavailable,
    clear: () => store(undefined),
    recheck: () => update((previous) => previous + 1)
  }
}
