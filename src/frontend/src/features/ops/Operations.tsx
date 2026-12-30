import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { NavLink, useOutletContext } from 'react-router'
import { DeskPage } from '../resources/DeskLayout'
import { ApiError, request } from '../resources/api'
import { canManage, type Session } from '../resources/resources'
import { Drawer } from '../dispatch/Workspace'
import { useConfirmation } from '../../hooks/useConfirmation'
import base from '../resources/Resources.module.css'
import s from '../account/Desk.module.css'
import o from './Operations.module.css'

const channels = {
  app: 'Dịch vụ ClinicFlow',
  postgres: 'PostgreSQL 18',
  backup: 'Bản sao trên máy',
  offsite: 'Lưu trữ Cloudinary',
  wal: 'Nhật ký phục hồi WAL',
  disk: 'Ổ sao lưu'
}
type Channel = keyof typeof channels
const states = {
  UP: 'Hoạt động',
  DOWN: 'Có sự cố',
  UNKNOWN: 'Chưa xác định',
  STALE: 'Dữ liệu cũ',
  MISSING: 'Mất kết nối ổ',
  NO_SPACE: 'Thiếu chỗ cho bản kế',
  LOW: 'Dưới ngưỡng',
  OK: 'Đủ dung lượng'
}
type Status = keyof typeof states
type Snapshot = Record<Exclude<Channel, 'disk'>, Status> & {
  now: number
  epoch: string
  version: number
  minimumFreeGB: number | null
  observedAt: number | null
  stale: boolean
  disk: { freeBytes: number | null; requiredBytes: number | null } | null
  space: Status
  walAt: number | null
  generations: { completedAt: number; verifiedAt: number | null; size: number; uploaded: boolean; catchUp: boolean }[]
  maintenance: { start: number; end: number } | null
  incidents: Partial<Record<Channel, { since: number; acknowledged: boolean; sent: number }>>
}
const stamp = (v: number | null) =>
  v ? new Date(v).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : 'Chưa có dữ liệu'
const gb = (v: number | null | undefined) =>
  v == null ? 'Chưa đo được' : (v / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 3 }) + ' GB'
function State({ value }: { value: Status }) {
  return (
    <strong className={o.state} data-state={value}>
      {states[value]}
    </strong>
  )
}
function Threshold({ data, user, close, saved }: { data: Snapshot; user: Session; close(): void; saved(): void }) {
  const [limit, set] = useState(String(data.minimumFreeGB ?? '')),
    [reason, type] = useState('')
  const [busy, wait] = useState(false),
    [error, warn] = useState('')
  const key = useRef({ body: '', id: '' })
  const { ask, modal } = useConfirmation(busy)
  async function save() {
    const body = JSON.stringify({
      minimumFreeGB: Number(limit),
      reason: reason.trim(),
      epoch: data.epoch,
      expectedBackupConfigVersion: data.version
    })
    if (key.current.body !== body) key.current = { body, id: crypto.randomUUID() }
    wait(true)
    warn('')
    try {
      await request('ops/backup-space-threshold', {
        method: 'PATCH',
        body,
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': key.current.id,
          'X-CSRF-Token': user.csrfToken
        }
      })
      saved()
    } catch (e) {
      warn(
        e instanceof ApiError && e.status === 409
          ? 'Cấu hình đã đổi. Đóng và tải lại trước khi sửa.'
          : 'Chưa xác nhận lưu. Hãy kiểm tra kết nối và thử lại.'
      )
    } finally {
      wait(false)
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!busy && reason.trim())
      ask({
        title: 'Đổi ngưỡng cảnh báo?',
        message: 'Dùng ngưỡng ' + limit + ' GB từ lần kiểm tiếp theo. Giữ toàn bộ bản sao và WAL.',
        action: 'Lưu ngưỡng',
        cancel: 'Kiểm tra lại',
        run: () => void save()
      })
  }
  return (
    <Drawer
      title='Ngưỡng dung lượng trống'
      sub={'Phiên bản ' + data.version}
      close={close}
      busy={busy}
      footer={
        <button disabled={busy || !reason.trim()} className={base.primary} form='threshold'>
          Lưu thay đổi
        </button>
      }
    >
      <form id='threshold' className={s.form} onSubmit={submit}>
        <p>Cảnh báo khi dung lượng trống thấp hơn ngưỡng hoặc không đủ chỗ cho bản tiếp theo. 1 GB bằng 1 tỷ byte.</p>
        <label>
          Dung lượng tối thiểu (GB)
          <input type='number' min='1' max='2147483647' required value={limit} onChange={(e) => set(e.target.value)} />
        </label>
        <label>
          Lý do thay đổi
          <input required maxLength={255} value={reason} onChange={(e) => type(e.target.value)} />
        </label>
        {error && (
          <p className={s.alert} role='alert'>
            {error}
          </p>
        )}
      </form>
      {modal}
    </Drawer>
  )
}

export function Operations({ backups = false }: { backups?: boolean }) {
  const user = useOutletContext<Session>()
  const [data, set] = useState<Snapshot>(),
    [editing, edit] = useState<Snapshot>()
  const [tick, reload] = useState(0),
    [error, warn] = useState(''),
    [note, tell] = useState('')
  const [busy, wait] = useState(false)
  const { ask, modal } = useConfirmation(busy)
  const refresh = () => reload((n) => n + 1)
  useEffect(() => {
    let live = true
    const timer = setTimeout(refresh, 30000)
    void request<Snapshot>('ops/status')
      .then((d) => {
        if (live) {
          set(d)
          warn('')
        }
      })
      .catch((e) => {
        if (live) {
          set(undefined)
          warn(
            e instanceof ApiError && e.status === 403
              ? 'Không có quyền xem tình trạng hệ thống.'
              : 'Chưa nhận được dữ liệu. Kiểm tra lại kết nối tại quầy.'
          )
        }
      })
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [tick])
  const manager = canManage(user)
  function acknowledge(channel: Channel, since: number, epoch: string) {
    ask({
      title: 'Nhận xử lý sự cố?',
      message: channels[channel] + ' · Dừng nhắc sự cố này. Hệ thống tiếp tục kiểm tra đến khi phục hồi.',
      action: 'Nhận xử lý',
      run: async () => {
        wait(true)
        try {
          await request('ops/acknowledge', {
            method: 'POST',
            body: JSON.stringify({ channel, since, epoch }),
            headers: {
              'Content-Type': 'application/json',
              'Idempotency-Key': crypto.randomUUID(),
              'X-CSRF-Token': user.csrfToken
            }
          })
          tell('Đã nhận xử lý. Vẫn theo dõi tình trạng thực tế.')
        } catch {
          tell('Chưa xác nhận được. Đối chiếu lại tình trạng sự cố.')
        } finally {
          wait(false)
          refresh()
        }
      }
    })
  }
  const window = data?.maintenance
  return (
    <DeskPage user={user} section='ops' busy={busy || !!editing} refresh={refresh} readOnly={false}>
      <main className={s.page}>
        <nav className={s.links} aria-label='Theo dõi hệ thống'>
          <NavLink to='/ops/status'>Tình trạng hệ thống</NavLink>
          <NavLink to='/ops/backups'>Sao lưu và ổ đĩa</NavLink>
        </nav>
        <header>
          <div>
            <h1>{backups ? 'Sao lưu và ổ đĩa' : 'Tình trạng hệ thống'}</h1>
            <small>Giờ Việt Nam · Kiểm tra gần nhất {stamp(data?.observedAt ?? null)}</small>
          </div>
          {data && manager && backups && <button onClick={() => edit(data)}>Đặt ngưỡng GB</button>}
        </header>
        {note && (
          <p className={s.summary} role='status'>
            {note}
          </p>
        )}
        {error ? (
          <p role='alert' className={s.alert}>
            {error} <button onClick={refresh}>Thử lại</button>
          </p>
        ) : !data ? (
          <LoadingSkeleton variant='compact' label='Đang đọc trạng thái…' />
        ) : (
          <>
            {(!data.observedAt || data.stale) && (
              <p className={s.alert} role='alert'>
                {data.stale ? 'Bản ghi giám sát đã cũ.' : 'Chưa có bản ghi giám sát hợp lệ trên máy.'} Chưa thể xác nhận
                tình trạng sao lưu và phục hồi.
              </p>
            )}
            {window && (
              <p className={s.summary}>
                Bảo trì dự kiến · {stamp(window.start)} – {stamp(window.end)}. Vẫn theo dõi sao lưu và WAL.
              </p>
            )}
            {backups ? (
              <BackupDetail data={data} />
            ) : (
              <section className={o.panel}>
                <h2>Giám sát tại quầy</h2>
                {(Object.keys(channels) as Channel[]).map((k) => {
                  const i = data.incidents[k]
                  return (
                    <div key={k} className={o.row}>
                      <div>
                        <b>{channels[k]}</b>
                        <small>
                          {k === 'wal'
                            ? 'Mốc ngoài máy · ' + stamp(data.walAt)
                            : k === 'disk'
                              ? 'Còn trống · ' + gb(data.disk?.freeBytes)
                              : 'Bộ giám sát tại máy'}
                        </small>
                      </div>
                      <State value={k === 'disk' ? data.space : data[k]} />
                      <div>
                        {i && <small>Từ {stamp(i.since)}</small>}
                        {i?.acknowledged ? (
                          <b>Đã nhận · Vẫn theo dõi</b>
                        ) : i?.sent && manager ? (
                          <button disabled={busy} onClick={() => acknowledge(k, i.since, data.epoch)}>
                            Nhận xử lý
                          </button>
                        ) : i ? (
                          <small>{i.sent ? 'Đã cảnh báo' : 'Đang theo dõi'}</small>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </section>
            )}
            <p>
              <small>
                Phản hồi từ ứng dụng và cơ sở dữ liệu tại {stamp(data.now)}. Trạng thái của bộ giám sát độc lập có thể
                khác.
              </small>
            </p>
          </>
        )}
      </main>
      {editing && (
        <Threshold
          data={editing}
          user={user}
          close={() => edit(undefined)}
          saved={() => {
            edit(undefined)
            tell('Đã lưu ngưỡng dung lượng.')
            refresh()
          }}
        />
      )}
      {modal}
    </DeskPage>
  )
}
function BackupDetail({ data: d }: { data: Snapshot }) {
  return (
    <>
      <section className={o.panel}>
        <div className={o.row}>
          <div>
            <b>Ổ sao lưu</b>
            <small>
              Ngưỡng {d.minimumFreeGB ? d.minimumFreeGB + ' GB' : 'chưa thiết lập'} · Phiên bản {d.version}
            </small>
          </div>
          <State value={d.space} />
          <div>
            Còn trống · {gb(d.disk?.freeBytes)}
            <small>Bản kế tiếp · {gb(d.disk?.requiredBytes)}</small>
          </div>
        </div>
        <div className={o.row}>
          <b>Lịch 00:00 · Giờ Việt Nam</b>
          <State value={d.backup} />
          <div>
            Ngoài máy · <State value={d.offsite} />
          </div>
        </div>
        <div className={o.row}>
          <b>Nhật ký phục hồi WAL</b>
          <State value={d.wal} />
          <small>Mốc ngoài máy · {stamp(d.walAt)}</small>
        </div>
      </section>
      <section className={o.panel}>
        <h2>Danh sách bản sao gần nhất</h2>
        <p>Kiểm tra tệp chỉ xác nhận toàn vẹn. Cần thử phục hồi riêng. Các bản cũ vẫn được giữ.</p>
        {!d.generations.length ? (
          <p>Chưa có thông tin bản sao để đối chiếu.</p>
        ) : (
          <table className={o.table}>
            <thead>
              <tr>
                <th>Hoàn tất</th>
                <th>Dung lượng</th>
                <th>Kiểm tra tệp</th>
                <th>Cloudinary</th>
              </tr>
            </thead>
            <tbody>
              {d.generations.map((g, i) => (
                <tr key={i}>
                  <td>
                    {stamp(g.completedAt)}
                    {g.catchUp ? ' · Chạy bù' : ''}
                  </td>
                  <td>{gb(g.size)}</td>
                  <td>{stamp(g.verifiedAt)}</td>
                  <td>{g.uploaded ? 'Đã tải lên' : 'Chưa xác nhận'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}
