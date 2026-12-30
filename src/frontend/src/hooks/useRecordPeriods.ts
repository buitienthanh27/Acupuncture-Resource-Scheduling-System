import { useEffect, useState, useRef } from 'react'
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
      // Until the new grant snapshot arrives, old rows must not be downloadable.
      set({})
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
  const active = useRef<AbortController | null>(null)
  const pending = useRef(new Map<string, string>())
  const [busy, setBusy] = useState(false)
  const [notice, notify] = useState<{ start: string; message: string; error: boolean }>()
  useEffect(
    () => () => {
      active.current?.abort()
    },
    [viewer, csrfToken, patientId, courseId, epoch, refresh]
  )
  async function save(row: RecordPeriod, action: 'issue' | 'download' | 'previous') {
    const issue = action === 'issue'
    if (active.current || !state.rows?.includes(row) || (issue ? !row.canIssue : !row.file)) return
    let target = row
    if (action === 'previous') {
      if (!row.file?.current || !row.file.previousId || row.file.previousId === row.file.id) return
      target = { ...row, file: { id: row.file.previousId, current: false } }
    }
    const controller = new AbortController()
    active.current = controller
    setBusy(true)
    notify(undefined)
    const key = issue ? (pending.current.get(row.contentId) ?? crypto.randomUUID()) : undefined
    if (key) pending.current.set(row.contentId, key)
    try {
      const file = await api.periodFile({ viewer, csrfToken }, target, controller.signal, key)
      if (controller.signal.aborted) return
      const link = document.createElement('a')
      const url = URL.createObjectURL(file)
      link.href = url
      link.download =
        'ClinicFlow-Ky-' + row.start + '_' + row.end + (!issue && !target.file?.current ? '-ban-truoc' : '') + '.xlsx'
      try {
        link.click()
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 30000)
      }
      notify({ start: row.start, message: 'Đã chuyển tệp tới trình duyệt.', error: false })
      if (issue) update((n) => n + 1)
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && [401, 403, 404, 409].includes(error.status)) {
        set({})
        update((n) => n + 1)
        notify({ start: row.start, message: 'Quyền hoặc dữ liệu đã thay đổi. Kiểm tra lại kỳ.', error: true })
      } else {
        notify({ start: row.start, message: 'Chưa nhận được tệp. Kiểm tra lại kỳ trước khi thử lại.', error: true })
        if (issue) update((n) => n + 1)
      }
    } finally {
      active.current = null
      setBusy(false)
    }
  }
  return {
    ...state,
    busy,
    notice,
    save,
    reload: () => {
      notify(undefined)
      set({})
      update((n) => n + 1)
    }
  }
}
