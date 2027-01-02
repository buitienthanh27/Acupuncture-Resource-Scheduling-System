import { useEffect, useState } from 'react'
import api from '../apis/medical-record.api'
import type { EntryDay, EntryViewer } from '../types/medical-record.type'
import { ApiError } from '../utils/http'

// Load only on demand. A refresh must hide old assignments before the next response.
export default function useEntryDays({ viewer, csrfToken }: EntryViewer, refresh: number) {
  const [attempt, retry] = useState(0)
  const [result, set] = useState<{ refresh: number; rows?: EntryDay[]; error?: string }>()
  useEffect(() => {
    const controller = new AbortController()
    const offline = () => {
      controller.abort()
      set({ refresh, error: 'Mất kết nối. Kiểm tra lại khi có mạng.' })
    }
    const again = () => retry((n) => n + 1)
    window.addEventListener('offline', offline)
    window.addEventListener('online', again)
    set(undefined)
    void api
      .entryDays({ viewer, csrfToken }, controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) set({ refresh, rows })
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          set({
            refresh,
            error:
              error instanceof ApiError && [401, 403].includes(error.status)
                ? 'Không còn quyền đối chiếu.'
                : 'Chưa tải được các lượt cần đối chiếu.'
          })
      })
    return () => {
      controller.abort()
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', again)
    }
  }, [viewer, csrfToken, refresh, attempt])
  return { ...(result?.refresh === refresh ? result : undefined), retry: () => retry((n) => n + 1) }
}
