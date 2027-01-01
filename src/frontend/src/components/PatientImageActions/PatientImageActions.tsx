import { useEffect, useRef, useState } from 'react'
import type { Session } from '../../types/session.type'
import type { Person } from '../../types/patientIdentity.type'
import { DeskModal } from '../../features/Confirmation'
import { useConfirmation } from '../../hooks/useConfirmation'
import usePatientImages from '../../hooks/usePatientImages'
import LoadingSkeleton from '../LoadingSkeleton'
import s from './PatientImageActions.module.css'

type Props = { person: Person; user: Session; busy: boolean }
type Controller = ReturnType<typeof usePatientImages>
const labels = { ADD: 'Thêm ảnh', REPLACE: 'Thay ảnh', DELETE: 'Xóa ảnh' }
const clock = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })
function Preview({ image }: { image: Blob }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    let active = true
    void createImageBitmap(image)
      .then((bitmap) => {
        try {
          if (!active) return
          const ctx = canvas.getContext('2d')
          if (!ctx) return setFailed(true)
          canvas.width = bitmap.width
          canvas.height = bitmap.height
          ctx.drawImage(bitmap, 0, 0)
        } finally {
          bitmap.close()
        }
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
      canvas.width = 0
      canvas.height = 0
    }
  }, [image])
  return failed ? (
    <span role='alert'>Không hiển thị được ảnh.</span>
  ) : (
    <canvas ref={ref} role='img' aria-label='Ảnh căn cước đang đối chiếu' />
  )
}

export default function PatientImageActions({ person, user, busy }: Props) {
  const api = usePatientImages(user, person.id, person.version)
  const a = api.access
  const allowed = a && (a.add || a.view || a.remove || a.history || a.replace)
  return (
    <>
      {allowed && (
        <button type='button' disabled={busy} onClick={api.show}>
          Ảnh căn cước
        </button>
      )}
      {!api.open && api.error && (
        <button type='button' onClick={api.retry}>
          Kiểm tra lại quyền ảnh
        </button>
      )}
      {api.open && <Dialog key={a?.imageVersion} api={api} person={person} user={user} />}
    </>
  )
}

function Dialog({ api, person, user }: { api: Controller; person: Person; user: Session }) {
  const { access: a } = api
  const [reason, setReason] = useState('')
  const [deleting, remove] = useState(false)
  const [selected, select] = useState<File>()
  const [reading, wait] = useState(false)
  const [problem, report] = useState('')
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const busy = reading || api.busy
  const subject = person.internalCode + ' · ' + person.displayName
  const scope = a ? [person.id, a.imageVersion, a.add, a.replace, a.remove].join('/') : ''
  const { ask, modal } = useConfirmation(busy, scope)
  const valid =
    selected &&
    a &&
    selected.size > 0 &&
    selected.size <= a.maxBytes &&
    ['image/jpeg', 'image/png'].includes(selected.type)
  async function send() {
    if (!valid || !selected || !a) return
    wait(true)
    try {
      const bytes = new Uint8Array(await selected.arrayBuffer())
      if (!mounted.current || document.hidden) return
      let binary = ''
      for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
      await api.save({ action: a.add ? 'ADD' : 'REPLACE', bytes: btoa(binary) })
    } catch {
      report('Không đọc được tệp. Chọn lại ảnh.')
    } finally {
      wait(false)
    }
  }
  const cancel = () => {
    if (busy) return
    if (deleting) {
      remove(false)
      setReason('')
    } else api.close()
  }
  return (
    <DeskModal title='Ảnh căn cước' dismiss={cancel}>
      <div className={s.body}>
        <div className={s.person}>
          <strong>{person.displayName}</strong>
          <span>
            {person.internalCode}
            {a && a.imageVersion > 0 ? ' · Phiên bản ' + a.imageVersion : ''}
          </span>
        </div>
        {a && !deleting && (
          <>
            {a.view && (
              <div className={s.preview}>
                {api.image && <Preview key={String(api.full)} image={api.image} />}
                {!api.full && (
                  <button disabled={busy} onClick={() => void api.read(!!api.image)}>
                    {api.image ? 'Xem ảnh lớn' : 'Xem ảnh nhỏ'}
                  </button>
                )}
              </div>
            )}
            {(a.add || a.replace) && (
              <label>
                {a.add ? 'Thêm ảnh' : 'Chọn ảnh thay thế'}
                <span className={s.picker}>
                  <span>{selected ? 'Chọn lại' : 'Chọn tệp'}</span>
                  <span>{selected?.name ?? 'Chưa chọn ảnh'}</span>
                  <input
                    aria-label={a.add ? 'Thêm ảnh' : 'Chọn ảnh thay thế'}
                    type='file'
                    disabled={busy}
                    accept='image/jpeg,image/png'
                    onChange={(e) => {
                      select(e.target.files?.[0])
                      report('')
                    }}
                  />
                </span>
                <small>PNG hoặc JPEG · Tối đa {Math.floor(a.maxBytes / 1000)} KB</small>
              </label>
            )}
            {selected && !valid && <span role='alert'>Tệp không hợp lệ hoặc quá dung lượng.</span>}
            {a.history && (
              <div>
                {api.history === undefined ? (
                  <button disabled={busy} onClick={() => void api.timeline()}>
                    Lịch sử ảnh
                  </button>
                ) : api.history.length === 0 ? (
                  <span>Chưa có thay đổi.</span>
                ) : (
                  <ol aria-label='Lịch sử ảnh'>
                    {api.history
                      .slice()
                      .reverse()
                      .map((event) => (
                        <li key={event.version}>
                          <strong>{labels[event.action]}</strong>
                          <span>
                            {clock.format(event.at)} ·{' '}
                            {event.actor === user.id ? 'Bạn' : 'Mã ' + event.actor.slice(0, 8)}
                          </span>
                          {event.reason && <span>{event.reason}</span>}
                        </li>
                      ))}
                  </ol>
                )}
              </div>
            )}
          </>
        )}
        {deleting && a?.remove && (
          <label>
            Lý do xóa
            <textarea
              value={reason}
              disabled={busy}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              maxLength={256}
              autoFocus
            />
          </label>
        )}
        {busy && <LoadingSkeleton variant='compact' label='Đang xử lý…' />}
        {(api.error || problem) && <span role='alert'>{api.error || problem}</span>}
      </div>
      <footer className={s.actions}>
        {a?.remove && !deleting && (
          <button disabled={busy} className={s.remove} onClick={() => remove(true)}>
            Xóa ảnh
          </button>
        )}
        <button disabled={busy} onClick={cancel}>
          {deleting ? 'Hủy' : 'Đóng'}
        </button>
        {deleting && a?.remove && (
          <button
            className={s.remove}
            disabled={!reason.trim() || busy}
            onClick={() =>
              ask({
                title: 'Xóa ảnh căn cước?',
                message: subject + '. Xóa cả ảnh gốc và ảnh nhỏ. Giữ nguyên số căn cước, hồ sơ và lịch sử.',
                action: 'Xóa ảnh',
                danger: true,
                run: () => void api.save({ action: 'DELETE', reason: reason.trim() })
              })
            }
          >
            Xác nhận xóa
          </button>
        )}
        {!deleting && valid && (
          <button
            disabled={busy}
            className={s.primary}
            onClick={() =>
              ask({
                title: a.add ? 'Gắn ảnh vào hồ sơ?' : 'Thay ảnh căn cước?',
                message:
                  subject +
                  (a.add ? '. Kiểm tra đúng người trước khi lưu.' : '. Ảnh mới sẽ thay cả ảnh gốc và ảnh nhỏ.'),
                action: a.add ? 'Lưu ảnh' : 'Thay ảnh',
                run: () => void send()
              })
            }
          >
            {a.add ? 'Lưu ảnh' : 'Thay ảnh'}
          </button>
        )}
      </footer>
      {modal}
    </DeskModal>
  )
}
