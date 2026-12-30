import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useState, type FormEvent } from 'react'
import { Sidebar } from '../resources/Navigation'
import { useNavigate, useOutletContext, useSearchParams } from 'react-router'
import { request } from '../resources/api'
import type { Session } from '../resources/resources'
import { useLogout } from '../../hooks/useLogout'
import { write } from '../../apis/session.api'
import { useConfirmation } from '../../hooks/useConfirmation'
import { Drawer } from '../dispatch/Workspace'
import base from '../resources/Resources.module.css'
import s from '../account/Desk.module.css'
import o from './Operations.module.css'

const kinds = {
  BED: 'Giường và bàn',
  MACHINE: 'Máy',
  EMPLOYEE: 'Nhân viên',
  HISTORY: 'Lịch sử',
  PATIENT: 'Hồ sơ cần rà soát',
  USER: 'Tài khoản',
  REPORTS: 'Báo cáo'
}
type Item = { key: string; category: keyof typeof kinds; label: string; value: string; match: boolean | null }
interface Review {
  epoch: string
  version: string
  startedAt: number
  point: number
  rows: Item[]
  blocked: number
}
const stamp = (n: number) => new Date(n).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
const state: Record<string, string> = {
  READY: 'Sẵn sàng',
  ACTIVE: 'Hoạt động',
  IN_TREATMENT: 'Đang điều trị',
  CLEANING: 'Đang vệ sinh',
  RESERVED: 'Đã giữ',
  ON_DUTY: 'Đi làm',
  OFF_DUTY: 'Nghỉ',
  ON_BREAK: 'Giữa giờ',
  OWNER: 'Chủ phòng khám',
  ADMIN: 'Quản trị viên',
  TEAM_LEAD: 'Điều phối viên',
  MAINTENANCE: 'Bảo trì',
  DRAINING: 'Ngừng nhận mới',
  ACTUAL: 'Đang giữ thực tế',
  PLANNED: 'Đã lên lịch',
  STAFF_DIRECT: 'Thực hiện',
  STAFF_MONITOR: 'Giám sát',
  BED: 'Giường',
  MACHINE: 'Máy',
  EXAM_DESK: 'Bàn khám'
}
const describe = (v: string) => v.replace(/[A-Z_]{2,}/g, (key) => state[key] ?? key)
function Decision({
  data,
  item,
  close,
  recorded
}: {
  data: Review
  item: Item | null
  close(): void
  recorded(): void
}) {
  const user = useOutletContext<Session>(),
    navigate = useNavigate()
  const [match, choose] = useState(''),
    [source, enter] = useState(''),
    [reason, note] = useState('')
  const [busy, wait] = useState(false),
    [error, warn] = useState('')
  const { ask, modal } = useConfirmation(busy)
  function submit(e: FormEvent) {
    e.preventDefault()
    if (busy || !reason.trim() || (item && (!source.trim() || !match))) return
    ask({
      title: item ? 'Ghi kết quả đối chiếu?' : 'Kết thúc đối chiếu sau phục hồi?',
      message: item
        ? item.label + ' · ' + (match === 'yes' ? 'Đã khớp với thực tế' : 'Còn sai lệch, tiếp tục hạn chế')
        : 'Mọi phiên sẽ kết thúc. Người trực cần đăng nhập lại và mở nhận bệnh thủ công. Tự động gán tiếp tục tạm dừng.',
      action: item ? 'Ghi kết quả' : 'Xác nhận kết thúc',
      run: async () => {
        wait(true)
        warn('')
        try {
          const response = await write<{ released: boolean; elapsed?: number }>(
            'ops/recovery/' + (item ? 'reconcile' : 'release'),
            {
              epoch: data.epoch,
              version: data.version,
              reason: reason.trim(),
              ...(item ? { item: { key: item.key, match: match === 'yes', evidence: source.trim() } } : {})
            },
            user
          )
          if (response.released) navigate('/login', { replace: true, state: { elapsed: response.elapsed } })
          else recorded()
        } catch {
          warn('Chưa xác nhận được kết quả. Đóng và tải lại để đối chiếu phiên bản trước khi thử lại.')
        } finally {
          wait(false)
        }
      }
    })
  }
  return (
    <Drawer
      title={item?.label ?? 'Xác nhận mở vận hành an toàn'}
      busy={busy}
      close={close}
      footer={
        <button form='reconcile' disabled={busy} className={base.primary}>
          {item ? 'Ghi đối chiếu' : 'Xác nhận hoàn tất'}
        </button>
      }
    >
      <form id='reconcile' className={s.form} onSubmit={submit}>
        {item ? (
          <>
            <h2>Trong bản phục hồi</h2>
            <p>{describe(item.value)}</p>
            <label>
              Kết quả kiểm tra thực tế
              <select value={match} onChange={(e) => choose(e.target.value)} required>
                <option value=''>Chọn sau khi kiểm tra</option>
                <option value='no'>Chưa khớp hoặc chưa rõ</option>
                <option value='yes'>Đã đối chiếu và khớp</option>
              </select>
            </label>
            <label>
              Căn cứ đối chiếu
              <input value={source} onChange={(e) => enter(e.target.value)} required maxLength={255} />
            </label>
            <p>Ghi kết quả không làm thay đổi giường, sửa giờ, cấp lại quyền hoặc bỏ chặn lịch sử bệnh nhân.</p>
          </>
        ) : (
          <p>
            Chỉ tiếp tục khi đã kiểm tra cả dữ liệu và tình hình tại quầy, bao gồm tài khoản, phiếu giấy và các ngày cần
            xuất lại.
          </p>
        )}
        <label>
          Lý do
          <textarea value={reason} onChange={(e) => note(e.target.value)} maxLength={255} required />
        </label>
        {error && (
          <p role='alert' className={s.alert}>
            {error}
          </p>
        )}
      </form>
      {modal}
    </Drawer>
  )
}
export function Recovery() {
  const user = useOutletContext<Session>(),
    logout = useLogout(user)
  const [query] = useSearchParams()
  const tab = query.get('tab') ?? 'all'
  const include = (r: Item) =>
    tab === 'stations'
      ? ['BED', 'MACHINE', 'EMPLOYEE'].includes(r.category)
      : tab === 'history'
        ? ['HISTORY', 'PATIENT'].includes(r.category)
        : tab === 'users'
          ? r.category === 'USER'
          : tab === 'exports'
            ? r.category === 'REPORTS'
            : tab === 'pending'
              ? r.match !== true
              : true
  const [review, set] = useState<Review>(),
    [key, refresh] = useState(0),
    [error, warn] = useState(false)
  const [selection, select] = useState<Item | null>(),
    [clock, tick] = useState(Date.now)
  useEffect(() => {
    let live = true
    const timer = setInterval(() => tick(Date.now()), 1000)
    set(undefined)
    warn(false)
    void request<Review>('ops/recovery')
      .then((v) => {
        if (live) set(v)
      })
      .catch(() => {
        if (live) warn(true)
      })
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [key])
  const minutes = review ? Math.max(0, Math.floor((clock - review.startedAt) / 60000)) : 0
  return (
    <div className={base.shell}>
      <Sidebar
        user={user}
        recoveryTab={tab}
        exitReview={logout.logout}
        busy={selection !== undefined}
        readOnly
        refresh={() => refresh((n) => n + 1)}
      />
      <main className={s.page}>
        <header>
          <h1>Đối chiếu sau phục hồi</h1>
          <strong>Chế độ hạn chế</strong>
        </header>
        <p className={s.alert}>Tạm dừng tiếp nhận, phân công và bắt đầu điều trị mới. Chưa bật tự động gán.</p>
        {error || logout.error ? (
          <p role='alert'>Chưa xác minh được phiên phục hồi. Vui lòng đăng nhập lại hoặc liên hệ quản trị viên.</p>
        ) : !review ? (
          <LoadingSkeleton variant='compact' label='Đang đọc thông tin…' />
        ) : (
          <>
            <div className={s.summary}>
              <span>Phục hồi tới {stamp(review.point)}</span>
              <span>Bắt đầu {stamp(review.startedAt)}</span>
              <span>
                {minutes} phút · {clock - review.startedAt > 1800000 ? 'Vượt mục tiêu 30 phút' : 'Đang đối chiếu'}
              </span>
            </div>
            <div className={o.checklist} key={tab}>
              {!review.rows.some(include) && <p>Không có mục trong nhóm này.</p>}
              {review.rows.filter(include).map((row) => (
                <div className={o.row} key={row.key}>
                  <div>
                    <small>{kinds[row.category]}</small>
                    <b>{row.label}</b>
                  </div>
                  <div>{describe(row.value)}</div>
                  <div>
                    <small>{row.match === null ? 'Chưa kiểm' : row.match ? 'Đã khớp' : 'Còn sai lệch'}</small>
                    <button onClick={() => select(row)}>Đối chiếu</button>
                  </div>
                </div>
              ))}
            </div>
            <footer>
              <b>Còn {review.blocked} mục cần đối chiếu</b>
              <button className={base.primary} disabled={!!review.blocked} onClick={() => select(null)}>
                Kết thúc đối chiếu
              </button>
            </footer>
            {selection !== undefined && (
              <Decision
                data={review}
                item={selection}
                close={() => select(undefined)}
                recorded={() => {
                  select(undefined)
                  refresh((n) => n + 1)
                }}
              />
            )}
          </>
        )}
      </main>
      {logout.modal}
    </div>
  )
}
