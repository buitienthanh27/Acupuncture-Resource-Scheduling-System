import { useEffect, useState } from 'react'
import api from '../apis/medical-record.api'
import type { EntryViewer, PeriodTarget, RecordPeriod } from '../types/medical-record.type'
import { ApiError } from '../utils/http'

type State = { rows?: RecordPeriod[]; error?: string; denied?: boolean }

export default function useRecordPeriods(
  { viewer, csrfToken }: EntryViewer,
  { patientId, courseId }: PeriodTarget,
  epoch: string,
  refresh: number
) {
  const [state, set] = useState<State>({})
  const [revision, update] = useState(0)
  useEffect(() => {
    // The shared session guard unmounts this view when the browser goes offline.
    const current = new AbortController()
    async function load() {
      const { signal } = current
      const matches = (row: PeriodTarget) => row.patientId === patientId && row.courseId === courseId
      try {
        const rows = await api.periods({ viewer, csrfToken }, { patientId, courseId }, signal)
        if (signal.aborted) return
        if (!rows.every((r) => matches(r) && r.epoch === epoch && r.services.every(matches))) {
          set({ error: 'Kỳ không khớp hồ sơ. Đóng và tải lại hồ sơ.', denied: true })
          return
        }
        set({ rows })
      } catch (error) {
        if (signal.aborted) return
        const denied = error instanceof ApiError && [401, 403, 404].includes(error.status)
        set({ denied, error: denied ? 'Không còn quyền xem kỳ của đợt này.' : 'Chưa tải được kỳ. Vui lòng thử lại.' })
      }
    }
    void load()
    return () => current.abort()
  }, [viewer, csrfToken, patientId, courseId, epoch, refresh, revision])
  return {
    ...state,
    reload: () => {
      set({})
      update((n) => n + 1)
    }
  }
}
