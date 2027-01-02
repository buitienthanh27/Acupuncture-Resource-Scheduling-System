import { useEffect, useState, useRef } from 'react'
import { serviceValues } from '../apis/serviceValues.api'
import type { Session } from '../types/session.type'
import type { Period, Values } from '../types/serviceValues.type'
import { ApiError } from '../utils/http'
import { downloadBlob } from '../utils/download'
import { useNotify } from './useNotify'
import { dateFormat } from '../features/reports/reportTime'

function errorText(e: unknown) {
  if (e instanceof ApiError) {
    if (e.status === 413) return 'Kỳ này có quá nhiều dòng. Chọn khoảng ngày ngắn hơn.'
    if (e.status === 403) return 'Chức năng đang tắt hoặc tài khoản không có quyền xem giá trị.'
    if (e.status === 409 || e.code === 'STALE_REVISION') return 'Dữ liệu đã thay đổi. Cập nhật rồi xem trước lại.'
    if (e.code === 'PRICE_IN_PAST') return 'Giá mới phải có hiệu lực từ thời điểm sau hiện tại.'
    if (e.status === 422 || e.status === 400) return 'Kiểm tra lại phạm vi ngày, phiên bản và số tiền.'
  }
  return 'Chưa xác định được kết quả. Cập nhật để đối chiếu trước khi thử lại.'
}
export function useServiceValues(user: Session) {
  const [period, setPeriod] = useState<Period>(() => {
    const to = dateFormat.format(Date.now())
    return { from: to.slice(0, 8) + '01', to }
  })
  const [result, set] = useState<{ user: Session; period: Period; revision: number; data: Values }>()
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const [revision, bump] = useState(0)
  const current = result?.user === user && result.revision === revision ? result : undefined
  const data = current?.data
  const refreshing = !!current && current.period !== period
  const reload = () => bump((v) => v + 1)
  const request = useRef<AbortController | null>(null)
  const notify = useNotify()
  useEffect(() => {
    const ctrl = new AbortController()
    request.current = ctrl
    fail('')
    wait(false)
    void serviceValues(user, AbortSignal.any([ctrl.signal, AbortSignal.timeout(20000)]))
      .get(period)
      .then((v) => {
        if (v.report.from !== period.from || v.report.to !== period.to) throw new ApiError(409, 'STALE_REVISION')
        if (!ctrl.signal.aborted) set({ user, period, revision, data: v })
      })
      .catch((e) => {
        if (ctrl.signal.aborted) return
        set(undefined)
        fail(errorText(e))
      })
      .finally(() => {
        if (request.current === ctrl) request.current = null
      })
    return () => {
      ctrl.abort()
      request.current?.abort()
      request.current = null
    }
  }, [period, user, revision])
  async function run<T>(
    action: (api: ReturnType<typeof serviceValues>) => Promise<T>,
    done: (value: T) => void,
    mode?: 'download'
  ) {
    if (!data || refreshing || request.current) return
    const ctrl = new AbortController()
    request.current = ctrl
    fail('')
    wait(true)
    try {
      const result = await action(serviceValues(user, AbortSignal.any([ctrl.signal, AbortSignal.timeout(60000)])))
      if (!ctrl.signal.aborted) done(result)
    } catch (e) {
      if (!ctrl.signal.aborted) {
        const staleFile = mode === 'download' && e instanceof ApiError && e.status === 409
        if (staleFile || (e instanceof ApiError && [401, 403].includes(e.status))) set(undefined)
        fail(staleFile ? 'Dữ liệu đã thay đổi. Cập nhật trước khi tải Excel.' : errorText(e))
      }
    } finally {
      if (request.current === ctrl) {
        request.current = null
        wait(false)
      }
    }
  }
  function excel() {
    if (!data || data.report.from !== period.from || data.report.to !== period.to) return
    void run(
      (api) => api.export(period, data.snapshotId),
      ({ file }) => {
        downloadBlob(file, 'ClinicFlow-Services-' + period.from + '-' + period.to + '.xlsx')
        notify('Đã gửi tệp đến trình duyệt. Lượt tải chưa xác nhận lưu.')
      },
      'download'
    )
  }
  function saved() {
    notify('Đã cập nhật giá trị dịch vụ.')
    reload()
  }
  return { period, setPeriod, data, error, busy, refreshing, run, excel, reload, saved, clear: () => fail('') }
}
