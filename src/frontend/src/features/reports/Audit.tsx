import LoadingSkeleton from '../../components/LoadingSkeleton'
import RecordDiffViewer from '../../components/RecordDiffViewer'
import SearchSelect from '../../components/SearchSelect'
import LocalDateField from '../../components/LocalDateField'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useOutletContext } from 'react-router'
import { SystemNav } from '../account/SystemLayout'
import { labels, positions, type Grant } from '../account/system'
import { DeskPage } from '../resources/DeskLayout'
import { Drawer } from '../dispatch/Workspace'
import { ApiError, request } from '../resources/api'
import { canManage, roles, type Session } from '../resources/resources'
import base from '../resources/Resources.module.css'
import s from '../account/Desk.module.css'
import { time, day } from './reportTime'

interface Segment {
  start: number
  end: number
  employeeId: string | null
}
interface State {
  employeeCode?: string
  exam?: boolean
  treat?: boolean
  verifiedBy?: string
  fileId?: string
  importStatus?: string
  grants?: Grant[]
  qr?: boolean
  history?: boolean
  drafts?: boolean
  simulation?: boolean
  basis?: string
  days?: number
  actions?: string[]
  templateId?: string
  userId?: string
  position?: string
  minimumFreeGB?: number
  version?: number
  roles?: string[]
  active?: boolean
  previous?: Segment
  corrected?: Segment
  dates?: string[]
  hasEvidence?: boolean
}
interface Entry {
  id: string
  at: number
  kind: 'SYSTEM' | 'USER'
  actor: string | null
  roles: string[]
  action: string
  entityType: string
  reference: string | null
  before: State | null
  after: State | null
}
type Page = { items: Entry[]; next: string | null }
type Account = { id: string; displayName: string; username: string }
const actions: Record<string, string> = {
  WORK_PREFERENCES: 'Đổi nhiệm vụ khám và điều trị',
  CALENDAR_CHANGED: 'Đổi lịch làm việc',
  STATION_APPROVED: 'Cấp quyền thiết bị',
  STATION_REVOKED: 'Thu hồi thiết bị',
  WEB_LOGIN: 'Đăng nhập theo vị trí',
  WEB_LOGOUT: 'Đăng xuất theo vị trí',
  WEB_POSITION_CHANGED: 'Chuyển vị trí',
  CREDENTIAL_RESET: 'Cấp lại mật khẩu tạm',
  SESSION_REVOKED: 'Thu hồi phiên',
  WORKFLOW_SETTINGS_CHANGED: 'Đổi cấu hình nghiệp vụ',
  ROLE_TEMPLATE_CREATED: 'Tạo mẫu vai trò',
  ROLE_TEMPLATE_UPDATED: 'Sửa mẫu vai trò',
  ROLE_TEMPLATE_ASSIGNED: 'Gán mẫu vai trò',
  ROLE_TEMPLATE_STOPPED: 'Ngừng mẫu vai trò',
  LOGIN: 'Đăng nhập',
  LOGOUT: 'Đăng xuất',
  OWNER_INITIALIZED: 'Bàn giao tài khoản Chủ',
  OWNER_RECOVERED: 'Khôi phục tài khoản Chủ',
  USER_CHANGED: 'Cập nhật tài khoản',
  PASSWORD_CHANGED: 'Đổi mật khẩu',
  OWNER_CODE_REPLACED: 'Đổi mã khôi phục',
  EXECUTION_CORRECT: 'Đính chính thực hiện',
  DAILY_EXPORT_ISSUED: 'Cấp tệp thực hiện ngày',
  DAILY_EXPORT_SAVED: 'Đã lưu đủ ngày',
  DAILY_EXPORT_INVALIDATED: 'Cần xuất lại báo cáo',
  KPI_EXPORT_ISSUED: 'Xuất KPI tổng hợp',
  DUTY_STATUS_CHANGED: 'Đổi trạng thái đi làm',
  BED_CHANGED: 'Cập nhật giường',
  EMPLOYEE_CHANGED: 'Cập nhật nhân viên',
  CHECK_IN: 'Tiếp nhận',
  DEFER: 'Hẹn lại',
  CANCEL: 'Hủy lượt',
  BACKUP_THRESHOLD: 'Điều chỉnh ngưỡng ổ sao lưu',
  OPS_ACKNOWLEDGED: 'Nhận xử lý sự cố',
  PAPER_IMPORTED: 'Nhập bù phiếu giấy',
  CREDENTIAL_ISSUED: 'Cấp mật khẩu tạm',
  WEB_PAPER_PRINT: 'Lấy mẫu phiếu dự phòng',
  WEB_PAPER_PREVIEW: 'Đối chiếu phiếu giấy',
  WEB_PAPER_VERIFY: 'Xác minh phiếu giấy',
  WEB_PAPER_CONFIRM: 'Ghi phiếu giấy',
  WEB_HISTORY_TEMPLATE: 'Tải mẫu lịch sử',
  WEB_HISTORY_PREVIEW: 'Xem trước lịch sử',
  WEB_HISTORY_VERIFY: 'Đối chiếu chuyên môn Excel',
  WEB_HISTORY_CONFIRM: 'Kết quả ghi tệp lịch sử',
  WEB_HISTORY_ERRORS: 'Tải danh sách lỗi lịch sử',
  HISTORY_VERIFIED: 'Xác minh lịch sử',
  HISTORY_IMPORTED: 'Nhập lịch sử',
  ACCESS_DENIED: 'Từ chối truy cập'
}
const results: Record<string, string> = {
  DENIED: 'Từ chối',
  OK: 'Thành công',
  PARTIAL: 'Một phần',
  REJECTED: 'Không ghi',
  VERIFIED: 'Đã xác minh',
  IMPORTED: 'Đã ghi',
  FAILED: 'Có lỗi',
  HAS_ERRORS: 'Có nhóm cần sửa'
}
const entities: Record<string, string> = {
  position_template: 'Mẫu vai trò',
  identity: 'Tài khoản',
  catalog: 'Danh mục',
  patient: 'Hồ sơ',
  visit: 'Lượt',
  course: 'Liệu trình',
  intake: 'Tiếp nhận',
  dispatch: 'Điều phối',
  shift: 'Ca làm việc',
  session: 'Điều trị',
  DAILY_EXPORT: 'Báo cáo ngày',
  KPI_EXPORT: 'KPI'
}
const roleNames = (list?: string[]) => list?.map((r) => roles[r]).join(' · ') || '—'
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(Date.now())
const afterDay = (d: string) => new Date(Date.parse(d + 'T00:00:00+07:00') + 86400000).toISOString()
const filters = () => ({ start: today(), end: today(), action: '', entityType: '', actorId: '' })
const enabled = (value?: boolean) => (value === undefined ? undefined : value ? 'Đang hoạt động' : 'Đã khóa')
const grants = (a?: Grant[]) =>
  a
    ?.map((g) =>
      [
        positions[g.position],
        g.medicalStaff ? 'Nhân viên y tế' : '',
        g.templateId?.slice(0, 8),
        ...g.permissions.map((k) => labels[k])
      ]
        .filter(Boolean)
        .join(' · ')
    )
    .join(', ')
const on = (v?: boolean) => (v === undefined ? undefined : v ? 'Bật' : 'Tắt')
const basis = (v?: string) => (v ? (v === 'CALENDAR' ? 'Ngày lịch' : 'Ngày điều trị') : undefined)
function detail(e: Entry) {
  const a = e.before,
    b = e.after,
    p = b?.previous,
    n = b?.corrected
  return [
    ['Phiên bản', a?.version, b?.version],
    ['Nhận khám', on(a?.exam), on(b?.exam)],
    ['Nhận điều trị', on(a?.treat), on(b?.treat)],
    [
      'Vị trí',
      a?.position && positions[a.position],
      !b?.importStatus && b?.position ? positions[b.position] : undefined
    ],
    ['Phân quyền', grants(a?.grants), grants(b?.grants)],
    ['Quét QR', on(a?.qr), on(b?.qr)],
    ['Nhập nháp', on(a?.drafts), on(b?.drafts)],
    ['Lịch sử Excel', on(a?.history), on(b?.history)],
    ['Mô phỏng', on(a?.simulation), on(b?.simulation)],
    ['Độ dài kỳ', a?.days, b?.days],
    ['Cách tính', basis(a?.basis), basis(b?.basis)],
    ['Quyền', a?.actions?.map((k) => labels[k] ?? k).join(', '), b?.actions?.map((k) => labels[k] ?? k).join(', ')],
    ['Mã mẫu', a?.templateId, b?.templateId],
    ['Tài khoản được gán', a?.userId, b?.userId],
    ['Ngưỡng ổ sao lưu (GB)', a?.minimumFreeGB, b?.minimumFreeGB],
    [e.entityType === 'position_template' ? 'Trạng thái mẫu' : 'Tài khoản', enabled(a?.active), enabled(b?.active)],
    ['Vai trò', a?.roles && roleNames(a.roles), b?.roles && roleNames(b.roles)],
    ['Bắt đầu', p && time(p.start), n && time(n.start)],
    ['Kết thúc', p && time(p.end), n && time(n.end)],
    ['Mã người thực hiện', p?.employeeId, n?.employeeId]
  ].filter(([, v, w]) => v != null || w != null)
}

function Denied() {
  return (
    <section className={s.card}>
      <h1>Không có quyền xem nhật ký</h1>
      <p>Chỉ Chủ phòng khám và Quản trị viên được xem nhật ký thao tác.</p>
      <Link className={s.action} to='/board'>
        Về điều phối
      </Link>
    </section>
  )
}

export function Audit() {
  const user = useOutletContext<Session>()
  const [draft, edit] = useState(filters),
    [query, set] = useState(draft)
  const cache = useRef<{ user: Session; accounts: Account[] } | undefined>(undefined)
  const [refreshing, pending] = useState(false)
  const [accounts, people] = useState<Account[]>([])
  const [page, update] = useState<Page>()
  const [stack, move] = useState<string[]>([])
  const [error, fail] = useState(''),
    [invalid, warn] = useState(false)
  const [expanded, expand] = useState(false)
  const [revision, bump] = useState(0)
  const [selection, select] = useState<Entry>()
  const allowed = canManage(user)
  function clear() {
    pending(true)
    select(undefined)
    fail('')
  }
  const refresh = () => {
    clear()
    move([])
    bump((v) => v + 1)
  }
  useEffect(() => {
    if (!allowed) {
      cache.current = undefined
      return
    }
    const control = new AbortController()
    const signal = AbortSignal.any([control.signal, AbortSignal.timeout(15000)])
    const params = new URLSearchParams({ from: query.start + 'T00:00:00+07:00', to: afterDay(query.end), limit: '25' })
    for (const key of ['actorId', 'action', 'entityType'] as const) if (query[key]) params.set(key, query[key])
    const after = stack.at(-1)
    if (after) params.set('after', after)
    const headers = { 'X-ClinicFlow-Viewer': user.id }
    const users =
      cache.current?.user === user ? cache.current.accounts : request<Account[]>('users', { signal, headers })
    void Promise.all([request<Page>('audit-logs?' + params, { signal, headers }), users])
      .then(([result, users]) => {
        if (!control.signal.aborted) {
          cache.current = { user, accounts: users }
          pending(false)
          update(result)
          people(users)
        }
      })
      .catch((e) => {
        if (control.signal.aborted) return
        cache.current = undefined
        pending(false)
        update(undefined)
        select(undefined)
        people([])
        fail(
          e instanceof ApiError && e.status === 403
            ? 'denied'
            : 'Chưa đọc được nhật ký. Hãy kiểm tra kết nối và tải lại.'
        )
      })
    return () => control.abort()
  }, [allowed, query, stack, revision, user])
  function apply(e: FormEvent) {
    e.preventDefault()
    if (draft.start > draft.end) {
      warn(true)
      return
    }
    warn(false)
    set(draft)
    refresh()
    expand(false)
  }
  function actor(e: Entry) {
    if (e.kind === 'SYSTEM') return 'Hệ thống'
    const u = accounts.find((a) => a.id === e.actor)
    return u ? u.displayName + ' · ' + u.username : (e.actor?.slice(0, 8) ?? 'Chưa xác định')
  }
  const selected = selection && page?.items.find((e) => e.id === selection.id)
  return (
    <DeskPage
      section='audit'
      user={user}
      readOnly={false}
      busy={false}
      refresh={() => {
        cache.current = undefined
        refresh()
      }}
    >
      {!allowed || error === 'denied' ? (
        <main className={s.center}>
          <Denied />
        </main>
      ) : (
        <main className={s.page} data-system={import.meta.env.MODE === 'web'}>
          {import.meta.env.MODE === 'web' && <SystemNav user={user} />}
          <header>
            <div>
              <h1>Nhật ký thao tác</h1>
              <small>Chỉ đọc · Giờ Việt Nam · Mới nhất trước</small>
            </div>
            <Link to='/board'>Về điều phối</Link>
          </header>
          {import.meta.env.MODE === 'web' && (
            <button
              type='button'
              className={s.filterToggle}
              aria-expanded={expanded}
              aria-controls='audit-filters'
              onClick={() => {
                expand(!expanded)
                warn(false)
              }}
            >
              <strong>{expanded ? 'Ẩn bộ lọc' : 'Bộ lọc'}</strong>
              <span>
                {query.start === query.end ? day(query.start) : day(query.start) + ' – ' + day(query.end)}
                {[query.actorId, query.action, query.entityType].some(Boolean) ? ' · Đã lọc' : ''}
              </span>
            </button>
          )}
          <form id='audit-filters' className={s.filters} onSubmit={apply}>
            <label>
              Từ ngày
              <LocalDateField
                type='date'
                required
                value={draft.start}
                onValue={(value) => edit({ ...draft, start: value })}
              />
            </label>
            <label>
              Đến ngày
              <LocalDateField
                type='date'
                required
                value={draft.end}
                onValue={(value) => edit({ ...draft, end: value })}
              />
            </label>
            <label>
              Người thao tác
              <SearchSelect value={draft.actorId} onChange={(e) => edit({ ...draft, actorId: e.target.value })}>
                <option value=''>Tất cả</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.displayName} · {a.username}
                  </option>
                ))}
              </SearchSelect>
            </label>
            <label>
              Hành động
              <SearchSelect value={draft.action} onChange={(e) => edit({ ...draft, action: e.target.value })}>
                <option value=''>Tất cả</option>
                {Object.entries(actions).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </SearchSelect>
            </label>
            <label>
              Đối tượng
              <SearchSelect value={draft.entityType} onChange={(e) => edit({ ...draft, entityType: e.target.value })}>
                <option value=''>Tất cả</option>
                {Object.entries(entities).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </SearchSelect>
            </label>
            <button className={base.primary} aria-busy={refreshing} aria-label='Lọc'>
              {refreshing ? 'Đang lọc…' : 'Lọc'}
            </button>
            <button
              type='button'
              onClick={() => {
                const clean = filters()
                edit(clean)
                set(clean)
                warn(false)
                refresh()
                expand(false)
              }}
            >
              Đặt lại
            </button>
          </form>
          {invalid && (
            <p className={s.alert} role='alert'>
              Ngày kết thúc phải từ ngày bắt đầu trở đi.
            </p>
          )}
          {error ? (
            <p role='alert' className={s.alert}>
              {error}
            </p>
          ) : !page ? (
            <LoadingSkeleton variant='list' label='Đang đọc nhật ký…' />
          ) : (
            <>
              <div
                className={s.table}
                inert={refreshing}
                aria-busy={refreshing}
                role='region'
                aria-label='Lịch sử thao tác'
                tabIndex={0}
              >
                {page.items.length ? (
                  <table>
                    <thead>
                      <tr>
                        <th>Thời gian</th>
                        <th>Người thao tác và vai trò</th>
                        <th>Hành động</th>
                        <th>Đối tượng</th>
                        <th>Đối chiếu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.items.map((e) => (
                        <tr key={e.id}>
                          <td>{time(e.at)}</td>
                          <td data-field='Người ghi'>
                            {actor(e)}
                            <small>{roleNames(e.roles)}</small>
                          </td>
                          <td data-field='Hành động'>{actions[e.action] ?? e.action}</td>
                          <td data-field='Đối tượng'>
                            {e.action === 'SESSION_REVOKED'
                              ? 'Phiên đăng nhập'
                              : (entities[e.entityType] ?? e.entityType)}
                            <small>{e.reference?.slice(0, 8)}</small>
                          </td>
                          <td>
                            <button className={s.link} onClick={() => select(e)}>
                              {detail(e).length ? 'Xem trước và sau' : 'Chi tiết'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p>Không có thao tác phù hợp trong khoảng đã chọn.</p>
                )}
              </div>
              <footer>
                <small>
                  {refreshing ? (
                    'Đang cập nhật · Kết quả lần trước'
                  ) : (
                    <>
                      Trang {stack.length + 1} · {page.items.length} sự kiện
                    </>
                  )}
                </small>
                <div className={s.actions}>
                  <button
                    disabled={refreshing || !stack.length}
                    onClick={() => {
                      clear()
                      move(stack.slice(0, -1))
                    }}
                  >
                    Trang trước
                  </button>
                  <button
                    disabled={refreshing || !page.next}
                    onClick={() => {
                      if (page.next) {
                        clear()
                        move([...stack, page.next])
                      }
                    }}
                  >
                    Trang sau
                  </button>
                </div>
              </footer>
            </>
          )}
          {selected && (
            <Drawer title='Chi tiết nhật ký' sub={time(selected.at)} close={() => select(undefined)}>
              <h2>{actions[selected.action] ?? selected.action}</h2>
              <dl className={s.detail}>
                <dt>Người thao tác</dt>
                <dd>{actor(selected)}</dd>
                <dt>Vai trò lúc ghi</dt>
                <dd>{selected.after?.position ? positions[selected.after.position] : roleNames(selected.roles)}</dd>
                {selected.after?.employeeCode ? (
                  <>
                    <dt>Mã nhân viên</dt>
                    <dd>{selected.after.employeeCode}</dd>
                  </>
                ) : (
                  <>
                    <dt>Tham chiếu</dt>
                    <dd>{selected.reference ?? '—'}</dd>
                  </>
                )}
                {selected.after?.fileId && (
                  <>
                    <dt>
                      {selected.action.includes('PAPER_')
                        ? 'Mã đối chiếu'
                        : selected.action === 'HISTORY_VERIFIED'
                          ? 'Mã nguồn'
                          : 'Mã tệp'}
                    </dt>
                    <dd>{selected.after.fileId}</dd>
                  </>
                )}
                {selected.after?.importStatus && (
                  <>
                    <dt>Kết quả</dt>
                    <dd>{results[selected.after.importStatus]}</dd>
                  </>
                )}
                {selected.after?.verifiedBy && (
                  <>
                    <dt>Người xác minh</dt>
                    <dd>{actor({ ...selected, actor: selected.after.verifiedBy })}</dd>
                  </>
                )}
                {selected.after?.hasEvidence !== undefined && (
                  <>
                    <dt>Căn cứ</dt>
                    <dd>{selected.after.hasEvidence ? 'Đã ghi nhận' : 'Chưa ghi'}</dd>
                  </>
                )}
              </dl>
              {selected.action === 'WORKFLOW_SETTINGS_CHANGED' ? (
                <RecordDiffViewer
                  compact
                  title='Thay đổi cấu hình'
                  beforeLabel='Trước'
                  afterLabel='Sau'
                  fields={detail(selected).map(([field, a, b]) => ({
                    id: String(field),
                    label: String(field),
                    before: a == null ? null : String(a),
                    after: b == null ? null : String(b)
                  }))}
                />
              ) : (
                detail(selected).length > 0 && (
                  <div className={s.table}>
                    <table>
                      <thead>
                        <tr>
                          <th>Trường</th>
                          <th>Trước</th>
                          <th>Sau</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail(selected).map(([key, a, b]) => (
                          <tr key={key}>
                            <td>{key}</td>
                            <td data-field='Trước'>{a ?? '—'}</td>
                            <td data-field='Sau'>
                              <strong>{b ?? '—'}</strong>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}
              {!!selected.after?.dates?.length && (
                <>
                  <p>Ngày liên quan · {selected.after.dates.map(day).join(', ')}</p>
                  <Link to='/reports/pending'>Kiểm tra ngày cần xuất lại</Link>
                </>
              )}
              <small>Nhật ký chỉ đọc. Chỉ hiển thị các trường đã được phép đối chiếu.</small>
            </Drawer>
          )}
        </main>
      )}
    </DeskPage>
  )
}
