// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { Guard } from '../../src/frontend/src/features/account/Session'
import { Auth } from '../../src/frontend/src/features/account/Auth'
import { Users } from '../../src/frontend/src/features/account/Users'
import { Audit } from '../../src/frontend/src/features/reports/Audit'
import { PrintSheet } from '../../src/frontend/src/features/intake/PrintSheet'
import { Backfill } from '../../src/frontend/src/features/intake/Backfill'
import { Recovery } from '../../src/frontend/src/features/ops/Recovery'
import { Operations } from '../../src/frontend/src/features/ops/Operations'
import { Reports } from '../../src/frontend/src/features/reports/Reports'

const user = {
  id: 'operator',
  displayName: 'Quầy Mẫu',
  roles: ['ADMIN', 'TEAM_LEAD'],
  requiresPasswordChange: false,
  expires: Date.now() + 600000,
  idleUntil: Date.now() + 300000,
  csrfToken: 'test-only'
}
const reply = (payload: unknown, status = 200) =>
  new Response(status === 204 ? null : JSON.stringify(payload), { status })
const btn = (name: string) => screen.getByRole('button', { name })
const click = (name: string) => fireEvent.click(btn(name))
const fill = (label: string, text: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value: text } })
const error = (code: string, status: number) => reply({ error: { code } }, status)
function mount(path: string, handler: (url: string, init: RequestInit) => Response, who = user) {
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    const route = url.replace('/api/v1/', '')
    if (route === 'auth/me' || route === 'auth/activity') return reply(who)
    return handler(route, init)
  })
  vi.stubGlobal('fetch', fetch)
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path='/login' element={<Auth mode='login' />} />
        <Route path='/setup' element={<Auth mode='setup' />} />
        <Route element={<Guard />}>
          <Route path='/users' element={<Users />} />
          <Route path='/board' element={<p>Đã mở quầy</p>} />
          <Route path='/change-password' element={<Auth mode='change' />} />
          <Route path='/reports/kpis' element={<Reports tab='kpis' />} />
          <Route path='/ops/recovery' element={<Recovery />} />
          <Route path='/ops/status' element={<Operations />} />
          <Route path='/ops/backups' element={<Operations backups />} />
          <Route path='/audit' element={<Audit />} />
          <Route path='/intake/backfill' element={<Backfill />} />
          <Route path='/intake/print-sheet' element={<PrintSheet />} />
          <Route path='/reports/daily' element={<Reports tab='daily' />} />
          <Route path='/reports/pending' element={<Reports tab='pending' />} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
  return fetch
}
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  delete window.clinicReports
  delete window.clinicPaper
})
it('SEC-01 retains username only after refusal and shows rate limiting without repeating a request', async () => {
  let attempts = 0
  mount('/login', () => (++attempts === 1 ? error('UNAUTHENTICATED', 401) : error('RATE_LIMIT', 429)))
  fill('Tên đăng nhập', 'fixture')
  fill('Mật khẩu', 'credential-for-test')
  click('Đăng nhập')
  await screen.findByText(/Không thể đăng nhập/)
  expect((screen.getByLabelText('Mật khẩu') as HTMLInputElement).value).toBe('')
  expect(screen.getByDisplayValue('fixture')).toBeTruthy()
  fill('Mật khẩu', 'second-attempt')
  click('Đăng nhập')
  await screen.findByText(/Đã thử quá nhiều/)
  expect(attempts).toBe(2)
})
it('SEC-05 temporary session must change the password and authenticate again, without web storage', async () => {
  const submit = vi.fn(() => reply(null, 204))
  mount('/users', submit, { ...user, roles: [], requiresPasswordChange: true })
  await screen.findByText('Đổi mật khẩu lần đầu')
  expect(screen.queryByText('Quản lý tài khoản')).toBeNull()
  fill('Mật khẩu tạm', 'test-temporary')
  fill('Mật khẩu mới', 'replacement-for-test')
  fill('Nhập lại mật khẩu mới', 'does-not-match')
  click('Lưu và đăng nhập lại')
  await screen.findByText('Hai mật khẩu chưa khớp.')
  expect(submit).not.toHaveBeenCalled()
  fill('Nhập lại mật khẩu mới', 'replacement-for-test')
  click('Lưu và đăng nhập lại')
  await screen.findByText(/Đã đổi mật khẩu/)
  expect(submit).toHaveBeenCalledOnce()
  expect(screen.queryByDisplayValue('test-temporary')).toBeNull()
  expect(localStorage.length + sessionStorage.length).toBe(0)
})
it('SEC-03 only initializes during handover and discards the single-use code on acknowledgement', async () => {
  const credential = 'a'.repeat(43)
  mount('/setup', (route) =>
    reply(route === 'system/startup' ? { status: 'SETUP_REQUIRED' } : { recoveryCode: credential })
  )
  await screen.findByText('Thiết lập Chủ phòng khám')
  fill('Tên đăng nhập', 'owner')
  fill('Họ tên hiển thị', 'Chủ Mẫu')
  fill('Mật khẩu mới', 'initial-owner-test')
  fill('Nhập lại mật khẩu mới', 'initial-owner-test')
  click('Tạo Chủ phòng khám')
  await screen.findByText('Hiện mã')
  expect((btn('Tiếp tục') as HTMLButtonElement).disabled).toBe(true)
  click('Hiện mã')
  expect(screen.getByText(credential)).toBeTruthy()
  fireEvent.click(screen.getByRole('checkbox'))
  click('Tiếp tục')
  await screen.findByText('Đăng nhập hệ thống')
  expect(screen.queryByText(credential)).toBeNull()
  expect(localStorage.length + sessionStorage.length).toBe(0)
})
it('SEC-02 combines roles, protects self and owner, requires confirmation and removes data on expiry', async () => {
  const accounts = [
    { ...user, username: 'admin' },
    { ...user, id: 'owner', username: 'owner', roles: ['OWNER'] },
    { ...user, id: 'lead', displayName: 'Trực Mẫu', username: 'lead', roles: ['TEAM_LEAD'] }
  ]
  const update = vi.fn(() => reply(null, 204))
  mount('/users', (path, init) =>
    init.method === 'PATCH'
      ? update()
      : path === 'users'
        ? reply(accounts.map((a) => ({ ...a, active: true, version: 1, employeeId: null })))
        : reply({ value: { actorId: user.id, employees: [] } })
  )
  await screen.findByText('Được bảo vệ')
  expect(screen.getByText('Đang đăng nhập')).toBeTruthy()
  expect(screen.getAllByRole('button', { name: 'Sửa' })).toHaveLength(1)
  click('Sửa')
  fireEvent.click(screen.getByRole('checkbox', { name: 'Quản trị viên' }))
  click('Lưu thay đổi')
  const modal = screen.getByRole('alertdialog')
  expect(modal.textContent).toContain('Các phiên đang mở')
  expect(modal.textContent).toContain('Quản trị viên · Điều phối viên')
  expect(update).not.toHaveBeenCalled()
  fireEvent.click(within(modal).getByRole('button', { name: 'Lưu thay đổi' }))
  await screen.findByText(/Phiên cũ đã bị thu hồi/)
  await screen.findByText('Trực Mẫu')
  click('Sửa')
  act(() => {
    window.dispatchEvent(new Event('clinicflow-expired'))
  })
  expect(screen.getByText('Cần đăng nhập lại')).toBeTruthy()
  expect(screen.queryByText('Trực Mẫu')).toBeNull()
  expect(screen.queryByRole('dialog')).toBeNull()
})
it('SEC-02 refuses a sole coordinator without querying accounts', async () => {
  const handler = vi.fn(() => reply([]))
  mount('/users', handler, { ...user, roles: ['TEAM_LEAD'] })
  await screen.findByText('Không có quyền truy cập')
  expect(handler).not.toHaveBeenCalled()
})

const item = {
  patientName: 'An Mẫu',
  patientCode: 'BN-014',
  employeeName: 'Mai Mẫu',
  employeeCode: 'NV-01',
  staff: [{ employeeName: 'Mai Mẫu', employeeCode: 'NV-01', periods: [{ start: 1000, end: 3000, role: 'MONITOR' }] }],
  methodName: 'Điện châm',
  methodCode: 'DC',
  actualStartedAt: 1000,
  actualEndedAt: 3000,
  rolesPerformed: 'MONITOR',
  actualDirectMinutes: 0,
  executionStatus: 'COMPLETED',
  diagnosisCode: 'D-01',
  diagnosisName: 'Mẫu',
  sessionId: 'visit',
  procedureExecutionId: 'step'
}
const preview = {
  limited: false,
  employees: [{ id: 'e1', label: 'Mai Mẫu · NV-01' }],
  procedures: [],
  generatedAt: 99999,
  patients: 1,
  completedPatients: 1,
  completedExecutions: 1,
  contributions: [{ employeeId: 'e1', completed: 1, backfill: 0 }],
  distinctExecutions: 1,
  rowCount: 1,
  ongoing: 1,
  page: 1,
  pageSize: 50,
  rows: [item]
}
it('RPT-01/04 shows details, invalidates old rows on filter, handles a filtered save and empty exports', async () => {
  const save = vi.fn(async () => 'filtered')
  window.clinicReports = { save, cancel: vi.fn() }
  mount('/reports/daily?date=2026-12-18', (path) =>
    reply(
      path.endsWith('/pending')
        ? { items: [] }
        : path.includes('employeeId=e1')
          ? {
              ...preview,
              rows: [],
              rowCount: 0,
              patients: 0,
              distinctExecutions: 0,
              completedPatients: 0,
              contributions: [],
              completedExecutions: 0
            }
          : preview
    )
  )
  await screen.findByText('An Mẫu')
  click('An Mẫu')
  expect(screen.getByText('D-01 · Mẫu')).toBeTruthy()
  const drawer = screen.getByRole('dialog')
  fireEvent.click(within(drawer).getAllByRole('button', { name: 'Đóng' })[0]!)
  fill('Nhân viên', 'e1')
  expect(screen.queryByText('An Mẫu')).toBeNull()
  expect(screen.queryByText('Theo nhân viên')).toBeNull()
  expect((btn('Lưu Excel') as HTMLButtonElement).disabled).toBe(true)
  click('Xem trước')
  await screen.findByText(/Không có thủ thuật kết thúc theo bộ lọc này/)
  click('Lưu Excel')
  click('Chọn nơi lưu')
  await screen.findByText(/Đã lưu theo bộ lọc/)
  expect(save).toHaveBeenCalledWith({ date: '2026-12-18', employeeId: 'e1' })
})
it('POS-31 selects the right employee by ID with identical names, then drops summary on denial', async () => {
  const requested: string[] = []
  mount('/reports/daily?date=2026-12-18', (path) => {
    requested.push(path)
    if (path.endsWith('/pending')) return reply({ items: [] })
    if (path.includes('employeeId=e2')) return error('FORBIDDEN', 403)
    return reply({
      ...preview,
      employees: [...preview.employees, { id: 'e2', label: 'Mai Mẫu · NV-02' }],
      contributions: [...preview.contributions, { employeeId: 'e2', completed: 1, backfill: 1 }]
    })
  })
  await screen.findByText('Theo nhân viên')
  click('Theo nhân viên')
  const panel = within(screen.getByRole('dialog'))
  expect(panel.getByText('Trong đó có 1 từ lịch sử nhập')).toBeTruthy()
  fireEvent.click(panel.getByRole('button', { name: /NV-02/ }))
  await screen.findByText(/Không có quyền xem/)
  expect(requested.some((path) => path.includes('date=2026-12-18') && path.includes('employeeId=e2'))).toBe(true)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.queryByText('An Mẫu')).toBeNull()
  expect(screen.queryByText('Theo nhân viên')).toBeNull()
})
it('RPT-04 retains reminders on cancellation and stale result, refreshes only from the server', async () => {
  const statuses = ['cancelled', 'stale', 'saved']
  const save = vi.fn(async () => statuses.shift()!)
  window.clinicReports = { save, cancel: vi.fn() }
  mount('/reports/pending', () => reply({ items: statuses.length ? [{ date: '2026-12-17', at: 123 }] : [] }))
  for (const label of [/Đã hủy yêu cầu/, /Đã có đính chính/, /Đã lưu đủ ngày/]) {
    await screen.findByText('Xuất đủ ngày')
    click('Xuất đủ ngày')
    click('Chọn nơi lưu')
    await screen.findByText(label)
  }
  await screen.findByText(/Không còn ngày/)
  expect(save).toHaveBeenCalledTimes(3)
})
it('RPT-01 never presents limited or denied preview as an empty file', async () => {
  let denied = false
  mount('/reports/daily', (path) =>
    path.endsWith('/pending')
      ? reply({ items: [] })
      : denied
        ? error('FORBIDDEN', 403)
        : reply({ ...preview, limited: true, rows: [] })
  )
  await screen.findByText(/Vượt giới hạn xuất/)
  expect(screen.queryByText('Theo nhân viên')).toBeNull()
  expect((btn('Lưu Excel') as HTMLButtonElement).disabled).toBe(true)
  denied = true
  click('Xem trước')
  await screen.findByText(/Không có quyền xem/)
  expect(screen.queryByText(/Không có thủ thuật kết thúc/)).toBeNull()
  expect((btn('Lưu Excel') as HTMLButtonElement).disabled).toBe(true)
})

it('RPT-01 checks local range, hides stale preview and handles cancel, failure and retry', async () => {
  const volume = { normal: 0, interruptedCounted: 0, interruptedPreserved: 0, packages: {}, methods: {} }
  const use = { percent: null, numerator: 0, denominator: null, ongoing: false }
  const from = Date.parse('2026-12-18T00:00:00+07:00'),
    to = from + 86400000
  let fault = true
  const paths: string[] = []
  const codes = ['cancelled', 'failed', 'saved']
  const save = vi.fn(async () => codes.shift()!)
  window.clinicReports = { save, cancel: vi.fn() }
  mount('/reports/kpis', (url) => {
    if (url.endsWith('/pending')) return reply({ items: [] })
    paths.push(url)
    if (fault) return error('UNAVAILABLE', 503)
    return reply({
      generatedAt: from,
      window: { from, to },
      arrivals: 55,
      patients: 50,
      live: {
        asOf: from,
        waiting: {
          total: 10,
          absent: 1,
          longestMinutes: 38,
          groups: { exam: 2, verification: 1, measurement: 2, placement: 4, reserved: 1 }
        },
        beds: { active: 9, treating: 7, ready: 0, reserved: 1, cleaning: 1 }
      },
      actual: volume,
      history: volume,
      labels: {},
      currentShift: null,
      bedUse: use,
      directUse: use,
      bounds: { bedBound: null, staffBound: null, examMinutes: 0 },
      assumptions: {},
      wait: { mean: null, sum: 0, pending: [], sample: 0, absentMinutes: 0, missing: 0 },
      departures: {},
      missing: { exits: 0 },
      bedMinutes: { ready: null, waitingForCleaner: 0, cleaning: 0 },
      late: null,
      conflicts: null,
      simulation: null
    })
  })
  await screen.findByText(/Chưa thể đọc báo cáo/)
  fault = false
  click('Tải lại')
  const period = within(await screen.findByRole('region', { name: 'Trong kỳ' }))
  expect(period.getByText('55')).toBeTruthy()
  expect(period.getByText('50')).toBeTruthy()
  expect(period.getAllByText('Chưa đủ dữ liệu')).toHaveLength(2)
  const live = within(screen.getByRole('region', { name: 'Tại thời điểm cập nhật' }))
  expect(live.getByText('7/9')).toBeTruthy()
  expect(live.getByText('38 phút')).toBeTruthy()
  await screen.findByText('Chờ giường trung bình')
  fill('Ngày báo cáo', '2026-12-17')
  expect((btn('Xuất tổng hợp') as HTMLButtonElement).disabled).toBe(true)
  expect(screen.queryByText('Chờ giường trung bình')).toBeNull()
  click('Áp dụng')
  await screen.findByText('Chờ giường trung bình')
  expect(decodeURIComponent(paths.at(-1)!)).toContain('from=2026-12-16T17:00:00.000Z')
  click('Hiệu suất và thời gian chờ')
  expect(screen.getByRole('region', { name: 'Bảng chỉ số' })).toBeTruthy()
  click('Cơ cấu và mô phỏng')
  expect(screen.getByText(/Chưa có gói hoặc thủ thuật/)).toBeTruthy()
  click('Xuất tổng hợp')
  click('Chọn nơi lưu')
  await screen.findByText(/Đã hủy yêu cầu/)
  click('Xuất tổng hợp')
  click('Chọn nơi lưu')
  await screen.findByText(/Chưa lưu được/)
  click('Thử lại')
  await screen.findByText('Đã lưu tệp KPI tổng hợp.')
  expect(save).toHaveBeenLastCalledWith({
    kind: 'kpi',
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString()
  })
})
it('SEC-03 lead cannot request audit content even by navigating directly', async () => {
  const fetch = mount('/audit', () => reply({ items: [] }), { ...user, roles: ['TEAM_LEAD'] })
  await screen.findByText('Không có quyền xem nhật ký')
  expect(fetch.mock.calls.some(([url]) => url.includes('audit-logs'))).toBe(false)
})
it('SEC-03 shows only supported correction fields and drops rows on permission failure', async () => {
  let denied = false
  mount('/audit', (path) =>
    path === 'users'
      ? reply([{ id: 'a', username: 'alice', displayName: 'Quản trị mẫu' }])
      : denied
        ? error('FORBIDDEN', 403)
        : reply({
            items: [
              {
                id: 'one',
                kind: 'USER',
                actor: 'a',
                roles: ['ADMIN'],
                at: 1,
                action: 'EXECUTION_CORRECT',
                entityType: 'session',
                reference: null,
                before: null,
                after: {
                  secret: 'PRIVATE',
                  previous: { start: 1000, end: 2000 },
                  corrected: { start: 1000, end: 3000 },
                  dates: ['2026-12-18'],
                  hasEvidence: true
                }
              }
            ],
            next: null
          })
  )
  await screen.findByText('Xem trước và sau')
  click('Xem trước và sau')
  expect(screen.getByText('Đã ghi nhận')).toBeTruthy()
  expect(screen.queryByText('PRIVATE')).toBeNull()
  fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: 'Đóng' })[0]!)
  denied = true
  click('Tải lại')
  await screen.findByText('Không có quyền xem nhật ký')
  expect(screen.queryByText(/Quản trị mẫu/)).toBeNull()
})
it('OPS-01 printing a blank form keeps copies on failure and creates no visits', async () => {
  const printBlank = vi.fn().mockResolvedValueOnce('failed').mockResolvedValueOnce('sent')
  window.clinicPaper = { printBlank }
  const fetch = mount('/intake/print-sheet', () => reply({ template: 'CLINICFLOW-PAPER-1', format: 'A4', lines: 6 }))
  await screen.findByLabelText('Số bản in')
  fill('Số bản in', '3')
  click('In phiếu A4')
  await screen.findByText('Chưa in được phiếu')
  fireEvent.click(await screen.findByRole('button', { name: 'Thử in lại' }))
  await screen.findByText(/Đã gửi lệnh in/)
  expect(printBlank.mock.calls).toEqual([[3], [3]])
  expect(fetch.mock.calls.some(([, init]) => init.method === 'POST')).toBe(false)
})
it('OPS-01 identifies the existing patient, adds multiple participants and protects the dirty paper form', async () => {
  mount('/intake/backfill', (path) =>
    path.startsWith('patients?')
      ? reply({ value: [{ id: 'sample', internalCode: 'P1', displayName: 'Tên mẫu', active: true }] })
      : reply({
          code: 'P1',
          name: 'Tên mẫu',
          courses: [{ id: 'c', total: 10, completed: 1 }],
          methods: [],
          diagnoses: [],
          employees: []
        })
  )
  await screen.findByLabelText('Tìm bệnh nhân')
  fill('Tìm bệnh nhân', 'P1')
  await screen.findByText('Chọn hồ sơ')
  click('Chọn hồ sơ')
  await screen.findByLabelText('Mã phiếu')
  fill('Mã phiếu', 'PAPER-1')
  click('+ Thêm người tham gia')
  expect(screen.getByLabelText('Nhân viên 2')).toBeTruthy()
  click('+ Thêm thủ thuật')
  expect(screen.getByText('Lần thực hiện 2')).toBeTruthy()
  fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: 'Đóng' })[0]!)
  click('Tiếp tục nhập')
  expect(screen.getByDisplayValue('PAPER-1')).toBeTruthy()
})

const monitorReport = {
  now: Date.now(),
  epoch: 'test-only',
  observedAt: Date.UTC(2026, 11, 18, 12),
  version: 2,
  minimumFreeGB: 25,
  stale: true,
  postgres: 'STALE',
  app: 'STALE',
  backup: 'STALE',
  offsite: 'STALE',
  space: 'STALE',
  wal: 'STALE',
  disk: null,
  generations: [],
  incidents: {},
  walAt: null,
  maintenance: null,
  patient: 'PRIVATE_TEST',
  key: 'SHOULD_NOT_RENDER'
}
it('OPS-03 renders the stale sample time and retries permission errors without exposing extra data', async () => {
  let allowed = false
  mount('/ops/status', () => (allowed ? reply(monitorReport) : error('FORBIDDEN', 403)))
  await screen.findByText(/Không có quyền xem tình trạng/)
  allowed = true
  click('Thử lại')
  await screen.findByText(/Bản ghi giám sát đã cũ/)
  expect(screen.getByText(/Kiểm tra gần nhất/).textContent).toContain('19:00')
  expect(document.body.textContent).not.toMatch(/PRIVATE_TEST|SHOULD_NOT_RENDER/)
  expect(screen.queryByText('Nhận xử lý')).toBeNull()
})
it('OPS-03/10 shows catch-up without management access and never equates an upload with a test restore', async () => {
  mount(
    '/ops/backups',
    () =>
      reply({
        ...monitorReport,
        stale: false,
        space: 'NO_SPACE',
        disk: { freeBytes: 28e9, requiredBytes: 32e9 },
        generations: [{ completedAt: Date.now(), verifiedAt: null, size: 3e9, uploaded: true, catchUp: true }]
      }),
    { ...user, roles: ['TEAM_LEAD'] }
  )
  await screen.findByText(/Chạy bù/)
  expect(screen.getByText('Thiếu chỗ cho bản kế')).toBeTruthy()
  expect(screen.getByText('Đã tải lên')).toBeTruthy()
  expect(screen.queryByText('Đặt ngưỡng GB')).toBeNull()
  expect(document.body.textContent).not.toMatch(/PRIVATE_TEST|SHOULD_NOT_RENDER/)
})

it('OPS-05 quarantines uncertain patient history, requires source and does not show ordinary navigation for reviewed staff', async () => {
  const who = { ...user, recovery: true, roles: ['TEAM_LEAD'] }
  mount(
    '/board',
    (url) =>
      url === 'ops/recovery'
        ? reply({
            epoch: 'new',
            version: 'r',
            startedAt: Date.now() - 60000,
            point: Date.now() - 120000,
            blocked: 1,
            rows: [
              { key: 'PATIENT-test', match: null, label: 'BN-A', category: 'PATIENT', value: 'Tiếp tục chặn điều trị' }
            ]
          })
        : error('FORBIDDEN', 403),
    who
  )
  await screen.findByText('BN-A')
  expect(screen.queryByText('Đã mở quầy')).toBeNull()
  expect(screen.queryByText('Tài khoản')).toBeNull()
  expect(btn('Kết thúc đối chiếu').hasAttribute('disabled')).toBe(true)
  click('Đối chiếu')
  expect(screen.getByLabelText('Căn cứ đối chiếu').hasAttribute('required')).toBe(true)
  expect(screen.getByLabelText('Lý do').hasAttribute('required')).toBe(true)
  expect(screen.queryByText('Sẵn sàng')).toBeNull()
})
