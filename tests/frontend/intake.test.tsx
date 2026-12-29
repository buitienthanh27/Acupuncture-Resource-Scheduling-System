// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MethodEligibilityPanel } from '../../src/frontend/src/features/intake/OrderPanel'
import { IntakePanel } from '../../src/frontend/src/features/intake/IntakePanel'
import { gateState, type Choice, type Desk, type Visit, type Person } from '../../src/frontend/src/features/intake/desk'
import type { Controller } from '../../src/frontend/src/features/intake/useDesk'

afterEach(cleanup)
const start = Date.parse('2026-12-17T07:30:00+07:00')
const w = { key: '2026-12-17/AM', start, end: start + 240 * 60000, cutoff: start + 220 * 60000, until: null }
const person: Person = {
  id: 'p',
  internalCode: 'BN-001',
  displayName: 'Bệnh nhân mẫu',
  birthYear: 1990,
  phoneTail: '2501',
  version: 3,
  historyReviewRequired: false,
  lastAt: null,
  deferred: null,
  course: null,
  active: true
}
const course = { id: 'c', number: 1, version: 2, total: 10, completed: 10, status: 'ACTIVE' }
const visit: Visit = {
  ...person,
  id: 'v',
  patientId: 'p',
  state: 'QUEUED_FOR_BED',
  courseId: 'c',
  courseVersion: 2,
  completed: 10,
  total: 10,
  arrivedAt: start,
  windowKey: w.key,
  acknowledged: false,
  queuedAt: start + 60000,
  bypassCount: 2,
  started: null,
  due: null,
  examId: null,
  examDeskId: null,
  examinerId: null
}
const data: Desk = {
  actorId: 'actor',
  configVersion: 1,
  revision: '1',
  recoveryEpoch: 'ep',
  now: start,
  window: w,
  gate: 'OPEN',
  opened: true,
  accepting: true,
  people: [person],
  queue: [],
  examMinutes: 10,
  examiners: [],
  desks: [],
  holds: []
}
function open(choice: Choice, role = 'TEAM_LEAD', change: Partial<Desk> = {}) {
  const send = vi.fn()
  const ui = { now: change.now ?? start, send, close: vi.fn() } as unknown as Controller
  const user = {
    requiresPasswordChange: false,
    id: 'actor',
    roles: [role],
    csrfToken: 'local',
    idleUntil: Date.now() + 60000,
    expires: Date.now() + 600000
  }
  render(<IntakePanel choice={choice} ui={ui} data={{ ...data, ...change }} user={user} />)
  return send
}
const button = (name: string) => screen.getByRole('button', { name })
const reason = () => fireEvent.change(screen.getByLabelText('Lý do xác nhận'), { target: { value: 'Đã kiểm tra' } })
it('INT-04/07 manual dated window stays closed until opened, exact cutoff and extension expire', () => {
  const send = open({ kind: 'gate' }, 'TEAM_LEAD', { gate: 'PAUSED', opened: false, accepting: false })
  expect(screen.getByText('Chưa mở nhận')).toBeTruthy()
  expect(screen.queryByText('Gia hạn tiếp nhận')).toBeNull()
  expect(send).not.toHaveBeenCalled()
  reason()
  fireEvent.click(button('Mở nhận bệnh nhân'))
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({ method: 'PATCH', data: { windowKey: w.key, gate: 'OPEN' } })
  )
  expect(gateState(data, w.cutoff - 1).available).toBe(true)
  expect(gateState(data, w.cutoff).available).toBe(false)
  const extended = { ...data, window: { ...w, until: w.end - 60000 } }
  expect(gateState(extended, w.cutoff).available).toBe(true)
  expect(gateState(extended, w.end - 60000).available).toBe(false)
  cleanup()
  open({ kind: 'gate' }, 'ADMIN', { now: w.end })
  expect(screen.getByText(/Ca tiếp theo cần được mở thủ công/)).toBeTruthy()
  expect(screen.queryByRole('combobox')).toBeNull()
})
it('INT-08 authorized extension cannot exceed end or fall before cutoff', () => {
  const send = open({ kind: 'gate' }, 'TEAM_LEAD')
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'extend' } })
  reason()
  for (const value of ['11:10', '11:31', '11:22']) {
    fireEvent.change(screen.getByLabelText('Gia hạn đến'), { target: { value } })
    expect((button('Xác nhận gia hạn') as HTMLButtonElement).disabled).toBe(value !== '11:22')
  }
  fireEvent.click(button('Xác nhận gia hạn'))
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'intake/extensions',
      data: { windowKey: w.key, until: '2026-12-17T04:22:00.000Z' }
    })
  )
})
it('INT-09/12 waits for reason and explicit deferral without incrementing or prebooking anything', () => {
  const send = open({ kind: 'visit', visit })
  fireEvent.click(button('Hẹn lại ca khác'))
  expect(screen.getByText(/không cộng buổi/)).toBeTruthy()
  expect((button('Xác nhận · Hẹn lại ca khác') as HTMLButtonElement).disabled).toBe(true)
  reason()
  fireEvent.click(button('Xác nhận · Hẹn lại ca khác'))
  fireEvent.click(button('Xác nhận thao tác'))
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'visits/v/cancel-waiting',
      data: { patientId: 'p', version: 3, action: 'DEFER', confirmed: true }
    })
  )
})
it.each([false, true])('INT-01/03/14 check-in requires actual presence, current course %s', (existing) => {
  const send = open({ kind: 'arrive', person: { ...person, course: existing ? course : null } })
  expect(screen.getByText(/•••• 2501/)).toBeTruthy()
  expect(!!screen.queryByText(/Dự kiến vượt 1 buổi/)).toBe(existing)
  fireEvent.click(button('Xác nhận có mặt'))
  expect(send).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(button('Xác nhận có mặt'))
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      data: expect.objectContaining({
        patientId: 'p',
        present: true,
        courseId: existing ? 'c' : null,
        courseVersion: existing ? 2 : null
      })
    })
  )
})
it('INT-09 absent and returned are recorded by the operator, and occupied beds cannot be released here', () => {
  for (const state of ['QUEUED_FOR_BED', 'TEMPORARILY_ABSENT'] as const) {
    const send = open({ kind: 'visit', visit: { ...visit, state } }, 'TEAM_LEAD')
    const absent = state === 'QUEUED_FOR_BED'
    const name = absent ? 'Xác nhận tạm vắng' : 'Xác nhận đã trở lại'
    fireEvent.click(button(name))
    reason()
    fireEvent.click(button('Xác nhận · ' + name))
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'visits/v/' + (absent ? 'temporary-absence' : 'return') })
    )
    cleanup()
  }
  open({ kind: 'visit', visit: { ...visit, state: 'ALLOCATED' } }, 'TEAM_LEAD')
  expect(screen.queryByText('Xác nhận tạm vắng')).toBeNull()
  expect(screen.queryByText('Hẹn lại ca khác')).toBeNull()
})
it('INT-14/16 preserves 11/10 and limits acknowledgment and closure to appropriate roles', () => {
  open({ kind: 'visit', visit })
  expect(screen.getByText(/Buổi dự kiến 11\/10/)).toBeTruthy()
  expect(button('Xác nhận vượt cho lượt này')).toBeTruthy()
  cleanup()
  const send = open({ kind: 'course', person: { ...person, course: { ...course, completed: 11 } } }, 'TEAM_LEAD')
  expect(screen.getByText('11/10 buổi')).toBeTruthy()
  reason()
  fireEvent.click(button('Xác nhận kết thúc liệu trình'))
  fireEvent.click(button('Kết thúc liệu trình'))
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({ path: 'courses/c/close', data: { patientId: 'p', courseVersion: 2 } })
  )
})

it('INT-05 a threshold cannot be unlocked by the client clock or waiting without an alternative', () => {
  const value = {
    procedureId: 'm',
    methodCount: 21,
    limit: 21,
    inProgress: 0,
    proposed: 1,
    allowed: false,
    reason: 'ALTERNATIVE_REQUIRED',
    returnEligibleAt: null,
    opensNextCycle: false
  }
  const { rerender } = render(<MethodEligibilityPanel rule={value} name='Mẫu' days={7} />)
  expect(screen.getByText(/Chưa có mốc quay lại/)).toBeTruthy()
  rerender(
    <MethodEligibilityPanel
      name='Mẫu'
      days={7}
      rule={{ ...value, reason: 'WAIT_AFTER_ALTERNATIVE', returnEligibleAt: Date.parse('2026-12-08T10:00:00+07:00') }}
    />
  )
  expect(screen.getByText(/Đủ 7 ngày lúc 10:00 ngày 08.12.2026/)).toBeTruthy()
  expect(screen.queryByText(/Đủ điều kiện/)).toBeNull()
  rerender(
    <MethodEligibilityPanel
      name='Mẫu'
      days={7}
      rule={{ ...value, methodCount: 20, proposed: 2, reason: 'ORDER_EXCEEDS_LIMIT' }}
    />
  )
  expect(screen.getByText(/Chỉ định thêm 2 lần/)).toBeTruthy()
  expect(screen.getByText(/vượt giới hạn/)).toBeTruthy()
  expect(screen.queryByRole('button')).toBeNull()
})
it('INT-03/06 lets the operator record the actual verification or order without changing users', () => {
  for (const state of ['PENDING_EXTERNAL', 'PENDING_ORDER_DETAILS'] as const) {
    open({ kind: 'visit', visit: { ...visit, state } })
    expect(button(state === 'PENDING_EXTERNAL' ? 'Xác minh y lệnh ngoài' : 'Bổ sung chỉ định')).toBeTruthy()
    cleanup()
  }
})

it('INT-01 requires a fresh CSV preview, shows row errors and removes the old receipt on replacement', async () => {
  const send = open({ kind: 'csv' })
  const input = document.querySelector('input[type=file]') as HTMLInputElement
  const choose = (name: string) => {
    const bytes = new TextEncoder().encode('a,b')
    fireEvent.change(input, {
      target: { files: [{ name, size: bytes.length, arrayBuffer: async () => bytes.buffer }] }
    })
  }
  choose('first.csv')
  send.mockImplementationOnce((_change, show) =>
    show({ rows: 2, problems: [{ line: 3, code: 'REVIEW_DUPLICATE' }], previewId: null })
  )
  fireEvent.click(await screen.findByText('Xem trước dữ liệu'))
  expect(screen.getByText(/Trùng họ tên/)).toBeTruthy()
  expect(screen.queryByText(/Nhập \d+ hồ sơ/)).toBeNull()
  choose('second.csv')
  expect(screen.queryByText(/Trùng họ tên/)).toBeNull()
  send.mockImplementationOnce((_change, show) => show({ rows: 1, problems: [], previewId: 'new' }))
  fireEvent.click(await screen.findByText('Xem trước dữ liệu'))
  fireEvent.click(button('Nhập 1 hồ sơ'))
  fireEvent.click(button('Xác nhận nhập'))
  expect(send).toHaveBeenLastCalledWith(
    expect.objectContaining({ data: { csv: 'a,b', previewId: 'new', dryRun: false } })
  )
})
it('INT-01/09 existing visits can only be inspected, never checked in twice', () => {
  open({ kind: 'profile', person }, 'TEAM_LEAD', { queue: [visit] })
  expect(screen.queryByText('Tiếp nhận bệnh nhân')).toBeNull()
  expect(screen.getByText(/Không tạo lượt trùng/)).toBeTruthy()
  fireEvent.click(button('Xem lượt hiện tại'))
  expect(screen.getByText('Rời hàng chờ')).toBeTruthy()
})

it('INT-06 shows the frozen code and source without choosing a diagnosis or reusing the previous approval', async () => {
  const previous = Object.freeze({
    visitId: 'prior',
    primaryCode: 'D-TEST',
    catalogVersion: 1,
    completedAt: start - 86400000,
    source: 'Phiếu cũ',
    employeeId: 'doctor'
  })
  const data = {
    actorId: 'actor',
    visitId: 'v',
    version: 3,
    courseVersion: 2,
    configVersion: 1,
    epoch: 'ep',
    historyRevision: 'h',
    packages: [
      {
        id: 'pkg',
        name: 'Gói mẫu',
        version: 1,
        defaultSessions: 10,
        procedureIds: ['test'],
        available: true,
        conditions: [{ procedureId: 'test', methodCount: 0, limit: 21, proposed: 1, inProgress: 0, allowed: true }]
      }
    ],
    methods: [{ id: 'm1', procedureId: 'test', name: 'Mẫu', version: 1, totalMinutes: 10, steps: [] }],
    diagnoses: [{ id: 'new', code: 'D-TEST', version: 2, name: 'Tên mới' }],
    policyVersion: 1,
    returnDays: 7,
    reviewRequired: true,
    consecutive: 42,
    lastCode: 'D-TEST',
    reviewAfter: 42,
    timeline: [previous],
    previous: null
  }
  const fetcher = vi.fn(async (path: string) =>
    Response.json(
      path.endsWith('/auth/me')
        ? {
            id: 'actor',
            csrfToken: 'local',
            idleUntil: Date.now() + 60000,
            expires: Date.now() + 60000,
            roles: ['TEAM_LEAD']
          }
        : { value: data }
    )
  )
  vi.stubGlobal('fetch', fetcher)
  try {
    const send = open({ kind: 'visit', visit: { ...visit, state: 'PENDING_ORDER_DETAILS' } }, 'TEAM_LEAD', {
      examiners: [{ id: 'doctor', name: 'Nhân viên mẫu', code: 'NV01', available: true }]
    })
    fireEvent.click(button('Bổ sung chỉ định'))
    fireEvent.change(await screen.findByLabelText('Gói đã duyệt'), { target: { value: 'pkg' } })
    fireEvent.click(button('Tiếp tục xác nhận mã bệnh'))
    const select = screen.getByLabelText('Mã bệnh chính') as HTMLSelectElement
    expect(select.value).toBe('')
    expect(screen.getByText(/42 lượt hoàn tất liên tiếp/)).toBeTruthy()
    fireEvent.click(screen.getByText(/Lịch sử mã bệnh/))
    expect(screen.getByText(/D-TEST · Bản 1/)).toBeTruthy()
    expect(screen.getByText(/Phiếu cũ/)).toBeTruthy()
    fireEvent.change(select, { target: { value: 'new' } })
    expect((screen.getByLabelText('Quyết định') as HTMLSelectElement).value).toBe('')
    expect((button('Xác nhận chỉ định') as HTMLButtonElement).disabled).toBe(true)
    expect(send).not.toHaveBeenCalled()
    expect(previous.catalogVersion).toBe(1)
  } finally {
    vi.unstubAllGlobals()
  }
})

it.each(['TEAM_LEAD', 'OWNER', 'ADMIN'])('EXE-01 %s sees the blocker rather than closing an active course', (role) => {
  const send = open({ kind: 'course', person: { ...person, course } }, role, { queue: [visit] })
  expect(screen.getByText(/Chưa thể kết thúc khi còn lượt hoạt động/)).toBeTruthy()
  expect(screen.queryByText('Xác nhận kết thúc liệu trình')).toBeNull()
  expect(send).not.toHaveBeenCalled()
})
