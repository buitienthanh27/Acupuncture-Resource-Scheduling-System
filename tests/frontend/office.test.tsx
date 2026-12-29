// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Office } from '../../src/frontend/src/features/resources/Office'
import type { Employee, Schedule, Staffing } from '../../src/frontend/src/features/resources/administration'
import type { Catalog, Revision } from '../../src/frontend/src/features/resources/catalog'

const base = {
  actorId: 'actor',
  revision: '5',
  configVersion: 3,
  recoveryEpoch: 'ep',
  now: Date.parse('2026-12-17T09:00:00+07:00')
}
const ui = (tab: string) =>
  render(
    <MemoryRouter
      initialEntries={[(tab === 'staff' || tab === 'calendar' ? '/resources' : '/catalog') + '?tab=' + tab]}
    >
      <Office />
    </MemoryRouter>
  )
function fixture(role = 'ADMIN') {
  const actor = {
    id: 'actor',
    roles: [role],
    csrfToken: 'local',
    idleUntil: Date.now() + 400000,
    expires: Date.now() + 600000
  }
  const staff: Employee = {
    id: 'n1',
    name: 'Nhân viên thử',
    code: 'NV01',
    jobTitle: 'KTV',
    version: 4,
    duty: 'ON_DUTY',
    employment: 'ACTIVE',
    pending: null,
    monitorLimit: 3,
    actual: 2,
    monitors: 2,
    planned: 1,
    canTreat: true,
    canExamine: false
  }
  const staffing: Staffing = { ...base, employees: [staff] }
  const schedule: Schedule = {
    ...base,
    version: 4,
    calendar: {
      timezone: 'Asia/Ho_Chi_Minh',
      cutoffBeforeEndMinutes: 20,
      windows: [
        { code: 'AM', start: '07:30', end: '11:30' },
        { code: 'PM', start: '13:00', end: '17:00' }
      ]
    },
    snapshot: {
      key: '2026-12-17/AM',
      calendarVersion: 3,
      start: base.now - 50000,
      end: base.now + 6000000,
      cutoff: base.now + 4000000
    },
    gate: 'PAUSED',
    accepting: false,
    preferences: { tieBreakMode: 'CONTINUITY', waitAlertBypasses: 2, waitAlertMinutes: 30, overdueReminderMinutes: 2 }
  }
  const item = { id: 'v1', version: 1, rowVersion: 1, approvedAt: base.now, endedAt: null, status: 'ACTIVE' as const }
  const diagnosis: Revision<'diagnosis-codes'> = {
    ...item,
    kind: 'diagnosis-codes',
    data: { name: 'Tên cũ' },
    code: 'D1',
    procedureId: null
  }
  const catalog: Catalog = {
    ...base,
    procedures: [
      {
        ...item,
        kind: 'procedures',
        code: 'TT',
        procedureId: 'p1',
        data: {
          name: 'Thử',
          totalMinutes: 15,
          requiredDeviceType: null,
          steps: [{ stepKind: 'DIRECT', durationMinutes: 15, stepOrder: 1, allowCloseoutHandoff: false }]
        }
      }
    ],
    'diagnosis-codes': [
      diagnosis,
      { ...diagnosis, id: 'v2', status: 'DRAFT', version: 2, approvedAt: null, data: { name: 'Tên mới' } }
    ],
    policies: [
      {
        ...item,
        kind: 'policies',
        code: 'DEFAULT',
        procedureId: null,
        data: {
          exam: 5,
          cleanup: 2,
          between: 1,
          transition: 1,
          move: 1,
          budgetMs: 250,
          horizon: 120,
          candidates: 500,
          uses: 21,
          returnDays: 7,
          reviewAfter: 42,
          sequence: 'FIXED',
          concurrentPairs: []
        }
      }
    ],
    packages: []
  }
  const writes: { url: string; body: { data: Record<string, unknown> } }[] = []
  const api = { save: () => Response.json({ configVersion: 4 }), session: () => Response.json(actor) }
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url.includes('/auth/')) return api.session()
    if (init.method) {
      writes.push({ url, body: JSON.parse(String(init.body)) })
      return api.save()
    }
    const value = url.endsWith('staffing')
      ? staffing
      : url.endsWith('calendar')
        ? schedule
        : url.endsWith('impact')
          ? ['order']
          : catalog
    return Response.json({ value })
  })
  return { staff, staffing, schedule, catalog, writes, api }
}
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const panel = () => within(screen.getByRole('dialog'))
const fill = (name: RegExp, value: string) => fireEvent.change(panel().getByLabelText(name), { target: { value } })
const click = (name: string | RegExp) => fireEvent.click(button(name))
const disabled = (name: string) => button(name).hasAttribute('disabled')
async function start(tab: string, action: string | RegExp) {
  ui(tab)
  fireEvent.click(await screen.findByRole('button', { name: action }))
}

it('CAT-03-S8 creates a complete profile without a reason', async () => {
  const { writes } = fixture()
  await start('staff', 'Thêm nhân viên')
  const submit = panel().getByRole('button', { name: 'Thêm nhân viên' })
  expect(submit.hasAttribute('disabled')).toBe(true)
  fill(/Mã nhân viên/, 'NV02')
  fill(/Họ và tên/, 'Nhân viên mẫu')
  fill(/Chức danh/, 'KTV')
  expect(panel().getByLabelText(/Lý do/).hasAttribute('required')).toBe(false)
  expect(submit.hasAttribute('disabled')).toBe(false)
  fireEvent.click(submit)
  await screen.findByText('Đã lưu thay đổi.')
  expect(writes).toHaveLength(1)
  expect(writes[0]).toMatchObject({ url: '/api/v1/resources/employees', body: { data: { code: 'NV02' } } })
})

it('CAT-03/06 keeps actual responsibility visible after pending leave, including restart', async () => {
  const { staff, api, writes } = fixture('TEAM_LEAD')
  api.save = () => {
    staff.pending = 'OFF_DUTY'
    return Response.json({ configVersion: 3, pending: true }, { status: 202 })
  }
  await start('staff', 'NV01 · Nghỉ')
  expect(disabled('Yêu cầu nghỉ')).toBe(true)
  fill(/Lý do/, '   ')
  expect(disabled('Yêu cầu nghỉ')).toBe(true)
  expect(writes).toHaveLength(0)
  fill(/Lý do/, 'Bàn giao')
  click('Yêu cầu nghỉ')
  await screen.findByText('Đang bàn giao', { selector: 'span' })
  expect(writes[0]?.body.data).toEqual({ expectedVersion: 4, targetStatus: 'OFF_DUTY' })
  cleanup()
  ui('staff')
  await screen.findByText('Đang bàn giao', { selector: 'span' })
  expect(screen.getByText('2 đang làm')).toBeTruthy()
  expect(screen.queryByText('Thêm nhân viên')).toBeNull()
})
it('CAT-03 retains the draft on 409 and clears sensitive content on session loss', async () => {
  const { staff, api, writes } = fixture()
  await start('staff', /^Nhân viên thử/)
  click('Sửa thông tin')
  fill(/Họ và tên/, 'Tên nháp')
  fill(/Lý do/, 'Đổi tên')
  api.save = () => Response.json({ error: { code: 'STALE_REVISION' } }, { status: 409 })
  click('Lưu thay đổi')
  const reload = await screen.findByText('Tải lại để đối chiếu')
  staff.name = 'Tên vừa đổi'
  staff.version++
  fireEvent.click(reload)
  await screen.findByText('Tôi đã đối chiếu dữ liệu mới với bản nháp')
  expect(disabled('Lưu thay đổi')).toBe(true)
  expect((panel().getByLabelText(/Họ và tên/) as HTMLInputElement).value).toBe('Tên nháp')
  api.session = () => Response.json({}, { status: 401 })
  click('Tải lại')
  await screen.findByText(/Phiên làm việc đã hết hạn/)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(writes).toHaveLength(1)
})

it('CAT-04/05 checks cleanup time and fixed ordering on new packages', async () => {
  const { writes } = fixture('ADMIN')
  await start('policies', /^DEFAULT/)
  click('Chỉnh sửa')
  fill(/Vệ sinh cuối lượt/, '0')
  fill(/Lý do/, 'Thử')
  expect(screen.getByText(/Vệ sinh cuối lượt phải/)).toBeTruthy()
  expect(disabled('Lưu bản nháp')).toBe(true)
  cleanup()
  await start('packages', 'Thêm gói điều trị')
  fill(/Mã gói/, 'GOI')
  fill(/Tên hiển thị/, 'Mẫu')
  fill(/Thêm thủ thuật/, 'p1')
  fill(/Lý do/, 'Tạo')
  click('Lưu bản nháp')
  await waitFor(() => expect(writes).toHaveLength(1))
  expect(writes[0]?.body.data).toMatchObject({
    code: 'GOI',
    data: { sequence: 'FIXED', defaultSessions: null, procedureIds: ['p1'] }
  })
})

it('CAT-04 does not allow an incomplete machine procedure or an admin to publish', async () => {
  const { writes } = fixture()
  await start('procedures', 'Thêm thủ thuật')
  fill(/Mã thủ thuật/, 'TT2')
  fill(/Tên hiển thị/, 'Thử máy')
  fill(/Loại thiết bị/, 'MAY')
  fill(/Kỹ năng/, 'MACHINE_RUN')
  fill(/Phút/, '20')
  fill(/Lý do/, 'Thử')
  expect(disabled('Lưu bản nháp')).toBe(true)
  expect(screen.getByText(/Máy cần đủ ba bước/)).toBeTruthy()
  expect(screen.queryByText('Đối chiếu và duyệt')).toBeNull()
  expect(writes).toHaveLength(0)
})
it('CAT-07 compares both versions and publishes only the chosen draft with its original logical identity', async () => {
  const { writes } = fixture('ADMIN')
  await start('diagnosis-codes', /^D1.*v2/)
  await screen.findByText(/1 chỉ định cần/)
  expect(panel().getByText('Tên cũ')).toBeTruthy()
  click('Đối chiếu và duyệt')
  await screen.findByText(/1 chỉ định cần/)
  fill(/Người duyệt chuyên môn/, 'Người mẫu')
  fill(/Lý do/, 'Duyệt bản mới')
  click('Phê duyệt và công bố')
  await waitFor(() => expect(writes[0]?.url).toContain('/diagnosis-codes/apply'))
  expect(writes[0]?.body.data).toMatchObject({
    draft: { id: 'v2', rowVersion: 1 },
    replaces: 'v1',
    approver: 'Người mẫu'
  })
})
it('CAT-07 retire is explicit and never selects a substitute code', async () => {
  const { writes } = fixture('ADMIN')
  await start('diagnosis-codes', /^D1.*v1/)
  fireEvent.click(panel().getByRole('button', { name: 'Ngừng dùng' }))
  await screen.findByText(/1 chỉ định cần/)
  fill(/Lý do/, 'Ngừng')
  click('Ngừng sử dụng')
  expect(writes).toHaveLength(0)
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Ngừng sử dụng' }))
  await waitFor(() => expect(writes[0]?.url).toContain('/diagnosis-codes/v1/retire'))
  expect(writes).toHaveLength(1)
})
it('CAT-08 locks the live shift, rejects overlap and requires comparison after a calendar conflict', async () => {
  const { schedule, api, writes } = fixture()
  await start('calendar', 'Thêm ca làm việc')
  expect(screen.getByText(/Đang vận hành · Khóa/)).toBeTruthy()
  fill(/Mã ca/, 'EV')
  fill(/Giờ bắt đầu/, '16:00')
  fill(/Giờ kết thúc/, '20:30')
  fill(/Lý do/, 'Thêm ca')
  expect(screen.getByText(/chồng lấn/)).toBeTruthy()
  expect(disabled('Xác nhận thêm ca')).toBe(true)
  fill(/Giờ bắt đầu/, '18:00')
  expect(panel().getByText('20:10')).toBeTruthy()
  api.save = () => Response.json({ error: { code: 'STALE_REVISION' } }, { status: 409 })
  click('Xác nhận thêm ca')
  const reload = await screen.findByText('Tải lại để đối chiếu')
  schedule.version++
  fireEvent.click(reload)
  await screen.findByText('Tôi đã đối chiếu dữ liệu mới với bản nháp')
  expect(disabled('Xác nhận thêm ca')).toBe(true)
  expect(writes[0]?.body.data).toMatchObject({ expectedVersion: 4 })
  expect(writes[0]?.body.data).not.toHaveProperty('snapshot')
})
it('CAT-08 front desk sees the live gate only, without controls to edit shifts', async () => {
  fixture('TEAM_LEAD')
  ui('calendar')
  await screen.findByText('Tạm ngừng nhận')
  expect(screen.queryByText('Thêm ca làm việc')).toBeNull()
  expect(screen.queryByText('Sửa khung giờ')).toBeNull()
})

it('CAT-09 shows the persisted preference after a successful reload without a spurious conflict', async () => {
  const { api, schedule } = fixture()
  api.save = () => {
    schedule.preferences.tieBreakMode = 'BALANCE_LOAD'
    schedule.configVersion++
    return Response.json({ configVersion: schedule.configVersion })
  }
  ui('preferences')
  fireEvent.click(await screen.findByLabelText('Cân bằng tải'))
  fireEvent.change(screen.getByLabelText('Lý do'), { target: { value: 'Kiểm tra ưu tiên' } })
  click('Lưu thay đổi')
  await screen.findByText('Đã lưu thay đổi.')
  expect((screen.getByLabelText('Cân bằng tải') as HTMLInputElement).checked).toBe(true)
  expect(screen.queryByText('Đã đối chiếu cấu hình mới')).toBeNull()
})
