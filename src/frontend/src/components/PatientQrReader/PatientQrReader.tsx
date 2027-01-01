import { useRef, useState, useEffect } from 'react'
import type { Session } from '../../types/session.type'
import { DeskModal } from '../../features/Confirmation'
import { reviewScan } from '../../apis/patientIdentity.api'
import { identityScan } from '../../utils/identityScan'
import type { ScanPreview } from '../../types/patientIdentity.type'
import LoadingSkeleton from '../LoadingSkeleton'
import { ApiError } from '../../utils/http'
import s from './PatientQrReader.module.css'

type Props = {
  user: Session
  today: string
  version: number
  finish: (scan: ScanPreview) => void
  close: () => void
  manual: () => void
  findPatient: () => void
}
export default function PatientQrReader({ user, today, version, finish, close, manual, findPatient }: Props) {
  const field = useRef<HTMLInputElement>(null)
  const active = useRef<AbortController | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, show] = useState('')
  useEffect(() => {
    field.current?.focus()
    function interrupt() {
      const input = field.current
      if (!input || (!active.current && !input.value)) return
      input.value = ''
      active.current?.abort()
      active.current = null
      setLoading(false)
      show('Đọc mã bị gián đoạn. Quét lại hoặc nhập tay.')
    }
    function onVisibility() {
      if (document.hidden) interrupt()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('offline', interrupt)
    return () => {
      active.current?.abort()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('offline', interrupt)
    }
  }, [])
  function leave(next: () => void) {
    active.current?.abort()
    if (field.current) field.current.value = ''
    next()
  }
  async function read() {
    if (active.current || !field.current) return
    const fields = identityScan(field.current.value, today)
    field.current.value = ''
    if (!fields) {
      show('Không đọc được mã. Quét lại hoặc nhập tay.')
      field.current.focus()
      return
    }
    const request = new AbortController()
    active.current = request
    setLoading(true)
    show('')
    try {
      const review = await reviewScan(user, fields, version, request.signal)
      if (!request.signal.aborted) finish({ fields, review })
    } catch (e) {
      if (request.signal.aborted) return
      show(
        e instanceof ApiError && [403, 409].includes(e.status)
          ? 'Cấu hình hoặc quyền đã đổi. Cập nhật quầy trước khi quét lại.'
          : 'Chưa đối chiếu được. Thử lại hoặc nhập tay.'
      )
      requestAnimationFrame(() => field.current?.focus())
    } finally {
      if (active.current === request) {
        active.current = null
        if (!request.signal.aborted) setLoading(false)
      }
    }
  }
  return (
    <DeskModal title='Quét QR căn cước' dismiss={() => leave(close)}>
      <form
        className={s.scan}
        onSubmit={(e) => {
          e.preventDefault()
          void read()
        }}
      >
        <label>
          Đầu đọc QR
          <input
            ref={field}
            type='text'
            placeholder='Quét thẻ rồi nhấn Enter'
            readOnly={loading}
            autoComplete='off'
            autoCapitalize='off'
            spellCheck={false}
            onBlur={(e) => {
              if (!e.relatedTarget) e.currentTarget.value = ''
            }}
            onChange={() => show('')}
          />
        </label>
        {loading ? (
          <LoadingSkeleton variant='compact' label='Đang đối chiếu…' />
        ) : error ? (
          <p role='alert'>{error}</p>
        ) : (
          <p>Chỉ điền trước họ tên, ngày sinh và số căn cước.</p>
        )}
        <footer>
          <button type='button' onClick={() => leave(findPatient)}>
            Tìm hồ sơ
          </button>
          <button type='button' onClick={() => leave(manual)}>
            Nhập tay
          </button>
          <button type='button' onClick={() => leave(close)}>
            Hủy
          </button>
          <button type='submit' className={s.primary} disabled={loading}>
            Đối chiếu
          </button>
        </footer>
      </form>
    </DeskModal>
  )
}
