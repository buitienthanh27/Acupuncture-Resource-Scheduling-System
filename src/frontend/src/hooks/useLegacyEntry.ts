import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../apis/medical-record.api'
import type { EntryItem, EntryViewer, EntryView, LegacyTarget } from '../types/medical-record.type'
import { ApiError } from '../utils/http'

const same = (a: LegacyTarget, b: LegacyTarget) =>
  a.patientId === b.patientId && a.courseId === b.courseId && a.visitId === b.visitId && a.day === b.day
type State = { view?: EntryView; error?: string; notice?: string; denied?: boolean }
function failure(error: unknown, write: boolean): State {
  if (error instanceof ApiError) {
    if ([401, 403, 404].includes(error.status)) return { denied: true, error: 'Không còn quyền đối chiếu lượt này.' }
    if (error.status === 409) return { error: 'Dữ liệu đã thay đổi. Tải lại để kiểm đúng bản.' }
  }
  return {
    error: write ? 'Chưa rõ kết quả. Kiểm tra lại trước khi xác nhận.' : 'Chưa tải được dữ liệu. Kiểm tra kết nối.'
  }
}

// One instance per authorized visit/day. The confirmation is never retried by a refresh.
export default function useLegacyEntry({ viewer, csrfToken }: EntryViewer, target: LegacyTarget, refresh: number) {
  const [state, set] = useState<State>({})
  const [saving, lock] = useState(false)
  const reading = useRef<AbortController | null>(null)
  const writing = useRef<AbortController | null>(null)
  const needsCheck = useRef(false)
  const afterWrite = useRef<(() => Promise<void>) | null>(null)
  const { patientId, courseId, visitId, day } = target
  const load = useCallback(async () => {
    if (writing.current) return
    needsCheck.current = false
    reading.current?.abort()
    const controller = new AbortController()
    reading.current = controller
    const query = { patientId, courseId, visitId, day }
    // Fields may have been reassigned while this sheet was open.
    set({})
    try {
      const view = await api.entryFields({ viewer, csrfToken }, query, controller.signal)
      if (!same(view, query)) throw new ApiError(404, 'WORK_NOT_FOUND')
      if (!controller.signal.aborted) set({ view })
    } catch (error) {
      if (!controller.signal.aborted) set(failure(error, false))
    }
  }, [viewer, csrfToken, patientId, courseId, visitId, day])
  useEffect(() => {
    const refreshView = () => {
      if (needsCheck.current) return
      // SSE can arrive before the receipt. Hide old fields, coalesce invalidations and only re-read.
      if (writing.current) {
        afterWrite.current = load
        set({})
      } else void load()
    }
    refreshView()
    const offline = () => {
      reading.current?.abort()
      if (needsCheck.current) return
      // The server may already have committed. Discard late results and require a fresh read.
      if (writing.current) {
        needsCheck.current = true
        writing.current.abort()
        writing.current = null
        afterWrite.current = null
        lock(false)
      }
      set(failure(null, needsCheck.current))
    }
    window.addEventListener('offline', offline)
    window.addEventListener('online', refreshView)
    return () => {
      reading.current?.abort()
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', refreshView)
    }
  }, [load, refresh])
  useEffect(() => () => writing.current?.abort(), [])
  async function confirm(item: EntryItem) {
    const { view } = state
    if (
      needsCheck.current ||
      !view?.items.includes(item) ||
      writing.current ||
      !item.canConfirm ||
      item.status === 'CONFIRMED'
    )
      return
    reading.current?.abort()
    const controller = new AbortController()
    writing.current = controller
    lock(true)
    try {
      const receipt = await api.confirmEntry({ viewer, csrfToken }, view, item, controller.signal)
      if (
        !same(receipt, view) ||
        receipt.epoch !== view.epoch ||
        receipt.sourceId !== item.sourceId ||
        receipt.field !== item.field ||
        receipt.revision !== item.revision
      )
        throw new Error('Unexpected receipt')
      if (!controller.signal.aborted && !afterWrite.current)
        set({
          view: {
            ...view,
            items: view.items.map((i) => (i === item ? { ...item, status: 'CONFIRMED', last: receipt } : i))
          },
          notice: 'Đã lưu xác nhận.'
        })
    } catch (error) {
      if (!controller.signal.aborted) {
        needsCheck.current = true
        set(failure(error, true))
      }
    } finally {
      if (writing.current === controller && !controller.signal.aborted) {
        writing.current = null
        const reread = afterWrite.current
        afterWrite.current = null
        lock(false)
        if (!needsCheck.current && reread) await reread()
      }
    }
  }
  return { ...state, saving, confirm, load }
}
