import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useState, type ReactNode } from 'react'
import { Frame } from './Session'
import { clientHeaders } from './client'

const messages: Record<string, string> = {
  INCOMPATIBLE_PROTOCOL: 'Phiên bản giao diện đã cũ. Tải lại để cập nhật.',
  WRONG_CLINIC: 'Địa chỉ hoặc cơ sở chưa khớp. Kiểm tra lại đường dẫn với quản trị viên.',
  STATION_NOT_AUTHORIZED: 'Thiết bị chưa được cấp quyền, đã hết hạn hoặc bị thu hồi. Liên hệ Chủ phòng khám.',
  CONNECTION: 'Chưa thể xác minh kết nối. Kiểm tra mạng rồi thử lại.'
}
async function check(signal: AbortSignal) {
  const target = document.querySelector<HTMLMetaElement>('meta[name="clinicflow-origin"]')?.content
  const headers = clientHeaders()
  if (
    target !== location.origin ||
    !headers.get('X-ClinicFlow-Dataset') ||
    (location.protocol !== 'https:' && location.hostname !== 'localhost')
  )
    return 'WRONG_CLINIC'
  const result = await fetch('/api/v1/system/client', { headers, signal, redirect: 'error', cache: 'no-store' })
  const data = await result.json()
  if (!result.ok) return data?.error?.code ?? 'CONNECTION'
  if (data.origin !== target || data.datasetId !== headers.get('X-ClinicFlow-Dataset')) return 'WRONG_CLINIC'
  if (String(data.protocol) !== headers.get('X-ClinicFlow-Protocol')) return 'INCOMPATIBLE_PROTOCOL'
  return data.access === (location.protocol === 'https:' ? 'STATION' : 'LOOPBACK_DEMO')
    ? 'ready'
    : 'STATION_NOT_AUTHORIZED'
}

export function WebStartup({ children }: { children: ReactNode }) {
  const [state, set] = useState('checking')
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const c = new AbortController()
    function stop(event: Event) {
      c.abort()
      const code = (event as CustomEvent<string>).detail
      set((previous) => (previous === 'ready' && code === 'INCOMPATIBLE_PROTOCOL' ? 'outdated' : code))
    }
    window.addEventListener('clinicflow-endpoint', stop)
    void check(AbortSignal.any([c.signal, AbortSignal.timeout(8000)]))
      .then((v) => {
        if (!c.signal.aborted) set(v)
      })
      .catch(() => {
        if (!c.signal.aborted) set('CONNECTION')
      })
    return () => {
      c.abort()
      window.removeEventListener('clinicflow-endpoint', stop)
    }
  }, [attempt])
  if (state === 'ready') return children
  if (state === 'checking')
    return (
      <Frame note=''>
        <LoadingSkeleton variant='form' rows={2} label='Đang kiểm tra kết nối…' />
      </Frame>
    )
  if (state === 'outdated')
    return (
      <Frame note=''>
        <h1>Cần cập nhật ClinicFlow</h1>
        <p role='alert'>
          Phiên bản này đã ngừng nhận thay đổi. Kiểm tra nội dung chưa lưu với trạm đã cập nhật trước khi tải lại.
        </p>
        <button onClick={() => window.location.reload()}>Đã đối chiếu, tải lại</button>
      </Frame>
    )
  const reload = state === 'INCOMPATIBLE_PROTOCOL' || state === 'WRONG_CLINIC'
  return (
    <Frame note=''>
      <h1>Chưa thể mở ClinicFlow</h1>
      <p role='alert'>{messages[state] ?? messages.CONNECTION}</p>
      <button
        onClick={() => {
          if (reload) window.location.reload()
          else {
            set('checking')
            retry((a) => a + 1)
          }
        }}
      >
        {reload ? 'Tải lại trang' : 'Kiểm tra lại'}
      </button>
    </Frame>
  )
}
