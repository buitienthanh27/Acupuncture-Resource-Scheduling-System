// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { BoardBody } from '../../src/frontend/src/features/dispatch/Board'
import { clock, rights } from '../../src/frontend/src/features/intake/desk'
import { BoardPanels } from '../../src/frontend/src/features/dispatch/Panels'
import { CapacityStrip } from '../../src/frontend/src/features/dispatch/Capacity'
import { useBoard, type BoardUI } from '../../src/frontend/src/features/dispatch/useBoard'
import type { Panel } from '../../src/frontend/src/features/dispatch/dispatch'
import { SimulationPage } from '../../src/frontend/src/features/dispatch/SimulationPage'
import { defaults, pair, start } from '../../src/frontend/src/features/dispatch/simulation'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
const minute = 60000
const user = {
  id: 'u',
  csrfToken: 'token',
  roles: ['TEAM_LEAD'],
  expires: Date.now() + 900000,
  idleUntil: Date.now() + 900000
}
const version = { revision: '1', windowKey: 'AM', configVersion: 1, epoch: 'ep', asOf: start }
const first = {
  name: 'An Mẫu',
  code: 'BN-01',
  id: 'p',
  state: 'QUEUED_FOR_BED',
  queued: start - minute,
  bypasses: 2,
  version: 1,
  completed: 2,
  total: 10,
  prior: ['old'],
  items: [{ id: 'i', name: 'Thủ thuật mẫu', minutes: 15, device: null }]
}
const free = {
  employment: 'ACTIVE',
  duty: 'ON_DUTY',
  canTreat: true,
  id: 'new',
  name: 'Người trống',
  monitorLimit: 2,
  monitors: 0
}
const plan = {
  visit: 'p',
  bed: 'g',
  start,
  treatmentEnd: start + 15 * minute,
  release: start + 17 * minute,
  parts: [{ kind: 'DIRECT', employee: 'new', start, end: start + 15 * minute, item: 'i' }]
}
const evalResult = {
  ...version,
  skipped: [],
  schedule: [plan],
  proposal: { schedule: [plan] },
  earlier: [],
  signature: 'signed',
  termination: 'BEST_FOUND'
}
const profile = { mix: [{ packageId: 'pk', weight: 100 }], initialExamRatio: 0.2 }
const forecast = {
  ...version,
  waiting: 10,
  feasible: 5,
  unserved: 2,
  unknown: 3,
  additionalNew: 0,
  conditional: true,
  termination: 'BEST_FOUND_TIME_LIMIT',
  details: [],
  allocation: [],
  profile
}
function model(panel: Panel) {
  return {
    panel,
    user,
    pick: vi.fn(),
    selectBed: vi.fn(),
    board: {
      ...version,
      start,
      gate: 'OPEN',
      recoveryEpoch: 'ep',
      actorId: 'u',
      accepting: true,
      cutoff: start + 40 * minute,
      shiftEnd: start + 60 * minute,
      mode: 'RECOMMEND_ONLY',
      preferences: { tieBreakMode: 'CONTINUITY', waitAlertMinutes: 30, waitAlertBypasses: 2 },
      visits: [first],
      active: [],
      employees: [free, { ...free, id: 'old', name: 'Người cũ', busy: true, busyUntil: start + 10 * minute }],
      beds: [{ id: 'g', code: 'G1', zone: 'MAIN', kind: 'TREATMENT_BED', admin: 'ACTIVE', state: 'READY' }],
      machines: [],
      packages: [{ id: 'pk', name: 'Gói mẫu', minutes: 15 }]
    },
    now: start,
    bed: 'g',
    selected: 'p',
    open: vi.fn(),
    access: { presence: true, lead: true },
    evalResult,
    profile,
    forecast,
    send: vi.fn(),
    setProfile: vi.fn()
  } as unknown as BoardUI
}
const button = (name: string | RegExp) => screen.getByRole('button', { name }) as HTMLButtonElement
const fill = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const draw = (ui: BoardUI) =>
  render(
    <MemoryRouter>
      <BoardPanels ui={ui} />
    </MemoryRouter>
  )
it('DSP-10 explains the available choice before continuity and displays each step and cleanup', () => {
  const ui = model('recommend')
  draw(ui)
  expect(screen.getByText(/Không chờ người cũ đang bận/)).toBeTruthy()
  expect(screen.getByText(/Bận đến 08:10/)).toBeTruthy()
  expect(screen.getByText(/Vệ sinh giường · Người trống/)).toBeTruthy()
  expect(screen.getByText('Người trống')).toBeTruthy()
  expect(ui.send).not.toHaveBeenCalled()
})

it('POS-04-S3 recording desk identity does not supply the medical approval', () => {
  const { ui, step } = careModel()
  ui.user = { ...ui.user, roles: ['ADMIN'] }
  ui.access = rights(ui.user.roles)
  Object.assign(step, { status: 'PAUSED', pauseId: 'pause' })
  ui.board.employees[0] = { ...ui.board.employees[0]!, canExamine: true, employment: 'ACTIVE' }
  const view = draw(ui)
  const sign = () => button('Xác nhận đủ điều kiện tiếp tục')
  expect(sign().disabled).toBe(true)
  const approval = (label: RegExp, value: string) =>
    fireEvent.change(
      screen.getAllByLabelText(label).find((input) => !input.closest('details'))!,
      { target: { value } }
    )
  approval(/Căn cứ xác nhận/, 'Xác nhận mẫu')
  expect(sign().disabled).toBe(true)
  approval(/Người xác nhận chuyên môn/, ui.board.employees[0]!.id)
  expect(sign().disabled).toBe(false)
  ui.board.employees[0]!.canExamine = false
  view.rerender(
    <MemoryRouter>
      <BoardPanels ui={ui} />
    </MemoryRouter>
  )
  expect(sign().disabled).toBe(true)
  expect(ui.send).not.toHaveBeenCalled()
})

it('EXE-01 blocked orders have no assignment action, maintenance is labeled without color alone', () => {
  const ui = model('staff')
  Object.assign(ui, { panel: undefined })
  ui.board.visits[0] = { ...ui.board.visits[0]!, guard: 'MISSING', items: [] }
  ui.evalResult = undefined
  ui.board.beds[0]!.admin = 'MAINTENANCE'
  render(renderBoard(ui))
  expect(screen.queryByRole('button', { name: 'Xếp tay' })).toBeNull()
  expect(button(/^G1.*Bảo trì/)).toBeTruthy()
  expect(screen.queryByRole('button', { name: /Xem và duyệt/ })).toBeNull()
})
it('DSP-06 no force override after a conflict or stale preview even with a reason', async () => {
  const ui = model('manual')
  ui.handle = vi.fn()
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ error: { code: 'RESOURCE_CONFLICT' } }, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ value: { ...evalResult, revision: '2' } }))
    .mockResolvedValueOnce(Response.json({ value: evalResult }))
  vi.stubGlobal('fetch', fetch)
  draw(ui)
  fill(/Lý do xếp tay/, 'Thực hiện tại quầy')
  const confirm = button('Xác nhận phân công')
  fireEvent.click(button('Kiểm tra lịch'))
  await screen.findByText(/Không xếp được lịch này/)
  expect(confirm.disabled).toBe(true)
  fireEvent.click(button('Kiểm tra lịch'))
  await vi.waitFor(() => expect(ui.handle).toHaveBeenCalledWith(expect.objectContaining({ code: 'STALE_REVISION' })))
  expect(confirm.disabled).toBe(true)
  fireEvent.click(button('Kiểm tra lịch'))
  await screen.findByText(/Kết thúc điều trị/)
  expect(confirm.disabled).toBe(false)
  fill(/Nhân viên trực tiếp/, 'old')
  expect(confirm.disabled).toBe(true)
  expect(ui.send).not.toHaveBeenCalled()
})
it('DSP-11 separates unknown, missed, served and advisory zero on a limited run', () => {
  const ui = model('capacity')
  render(
    <MemoryRouter>
      <CapacityStrip ui={ui} />
      <BoardPanels ui={ui} />
    </MemoryRouter>
  )
  expect(screen.getByRole('region').textContent).toMatch(/Đang chờ10Kịp ca5Chưa xếp kịp2Chưa đủ dữ liệu3Ước nhận thêm0/)
  expect(screen.getByText(/cửa tiếp nhận vẫn mở/)).toBeTruthy()
  expect(screen.getByText(/3 lượt chưa đủ dữ liệu. Đã chạm/)).toBeTruthy()
  expect(screen.getByText(/Khám đầu 20%/)).toBeTruthy()
  expect(ui.send).not.toHaveBeenCalled()
})
it('DSP-11 accepts a complete mix and initial exam ratio as a read-only profile', () => {
  const ui = model('profile')
  draw(ui)
  fill(/Tỷ lệ \(%\)/, '99')
  expect(button('Tính lại dự báo').disabled).toBe(true)
  fill(/Tỷ lệ \(%\)/, '100')
  fill(/Tỷ lệ cần khám/, '50')
  fireEvent.click(button('Tính lại dự báo'))
  expect(ui.setProfile).toHaveBeenCalledWith({ ...profile, initialExamRatio: 0.5 })
  expect(ui.send).not.toHaveBeenCalled()
})
it('DSP-16 Leader must enter reason and time within this shift', () => {
  const ui = model('wait')
  draw(ui)
  fill(/Giờ xét lại/, '09:00')
  fill(/Lý do đặt chờ/, 'Xét lại tại quầy')
  expect(button('Xác nhận đặt chờ').disabled).toBe(true)
  fireEvent.click(button('Sau 5 phút'))
  fireEvent.click(button('Xác nhận đặt chờ'))
  expect(ui.send).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'visits/p/wait',
      data: { reviewAt: start + 5 * minute, expectedVersion: 1, revision: '1', windowKey: 'AM' }
    })
  )
})
it('DSP-15 only an unused Auto reservation with an absent employee allows a reasoned recheck', () => {
  const ui = model('bed')
  ui.board.mode = 'AUTO_ASSIGN'
  ui.board.employees[1]!.duty = 'OFF_DUTY'
  const session = {
    id: 's',
    visit: 'p',
    bed: 'g',
    source: 'AUTO_ASSIGN',
    status: 'RESERVED',
    employees: ['old'],
    version: 2,
    start,
    finish: start + minute,
    primary: 'old',
    contact: true,
    review: false
  }
  ui.board.active = [session]
  const view = draw(ui)
  expect(screen.queryByRole('checkbox')).toBeNull()
  session.contact = false
  view.rerender(
    <MemoryRouter>
      <BoardPanels ui={ui} />
    </MemoryRouter>
  )
  const check = button(/Xác minh/)
  expect(check.disabled).toBe(true)
  fireEvent.click(screen.getByRole('checkbox'))
  expect(check.disabled).toBe(true)
  fill(/Lý do thay/, 'Nhân viên xin nghỉ')
  fireEvent.click(check)
  expect(ui.send).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'dispatch/recheck-staff',
      data: expect.objectContaining({ departed: 'old', session: 's', verifiedUnused: true })
    })
  )
})
it('DSP-05/17 a mode change does not approve the earlier proposal or resume after a crash', () => {
  const ui = model('mode')
  draw(ui)
  expect(button('Chuyển sang Tự động').disabled).toBe(true)
  fill(/Lý do/, 'Ca mới')
  fireEvent.click(button('Chuyển sang Tự động'))
  expect(ui.send).toHaveBeenCalledTimes(1)
  expect(ui.send).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'dispatch/mode',
      method: 'PATCH',
      data: { revision: '1', windowKey: 'AM', mode: 'AUTO_ASSIGN' }
    })
  )
})
it('DSP-05 cannot resume before reconciliation and reason', () => {
  const ui = model('resume')
  ui.board.autoResumeRequired = true
  ui.board.mode = 'AUTO_ASSIGN'
  draw(ui)
  fill(/Lý do/, 'Đã kiểm tra')
  expect(button('Tiếp tục tự động').disabled).toBe(true)
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(button('Tiếp tục tự động'))
  expect(ui.send).toHaveBeenCalledWith(expect.objectContaining({ path: 'dispatch/resume-auto' }))
})
it('SIM-03/04/05 pairs one change, distinguishes horizon, cleanup, timeout, wait and theoretical bounds', async () => {
  const scenarios = pair(defaults, 'staff')
  const run = (base: typeof scenarios.before) => ({
    manifest: { ...base, termination: 'CANDIDATE_LIMIT' },
    schedule: [],
    skipped: [],
    metrics: {
      completedWithinH: 1,
      drainEnd: start + 16 * minute,
      waitingCost: 26 * minute,
      meanServedWait: null,
      pendingWait: 21 * minute,
      bedUtilization: 0.5,
      packages: {},
      methods: {},
      cleanupMinutes: 2
    }
  })
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json(user))
    .mockResolvedValueOnce(
      Response.json({
        value: {
          before: run(scenarios.before),
          after: run(scenarios.after),
          comparison: { stops: ['CANDIDATE_LIMIT'], completedDelta: 0, waitingDelta: 0 }
        }
      })
    )
  vi.stubGlobal('fetch', fetch)
  render(
    <MemoryRouter>
      <SimulationPage />
    </MemoryRouter>
  )
  fireEvent.click(await screen.findByRole('button', { name: 'Chạy mô phỏng' }))
  await screen.findByText(/Đã chạm giới hạn/)
  expect(screen.getByText(/Hoàn tất đến 08:17/)).toBeTruthy()
  expect(screen.getByText('08:16')).toBeTruthy()
  expect(screen.getByText(/trung bình của lượt đã xếp N\/A/)).toBeTruthy()
  fireEvent.click(button('Giới hạn'))
  expect(screen.getByText(/Trần theo giường · 2 lượt/)).toBeTruthy()
  const [url, request] = fetch.mock.calls[1]!
  expect(url).toBe('/api/v1/simulations/compare')
  expect(JSON.parse(request.body)).toEqual(scenarios)
  expect(scenarios.before.snapshot.queue).toEqual(scenarios.after.snapshot.queue)
  expect(scenarios.after.snapshot.employees).toHaveLength(2)
  fill(/Lượt đang chờ/, '4')
  expect(screen.queryByText(/Trần theo giường/)).toBeNull()
})
it('SIM-04 cancels work without posting another command', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json(user))
    .mockImplementationOnce(
      (_, init) =>
        new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('cancelled'))))
    )
  vi.stubGlobal('fetch', fetch)
  render(
    <MemoryRouter>
      <SimulationPage />
    </MemoryRouter>
  )
  fireEvent.click(await screen.findByRole('button', { name: 'Chạy mô phỏng' }))
  fireEvent.click(button('Hủy mô phỏng'))
  await screen.findByRole('button', { name: 'Chạy mô phỏng' })
  expect(fetch.mock.calls[1]![1].signal.aborted).toBe(true)
  expect(fetch).toHaveBeenCalledTimes(2)
})

it('LAN-04-S5 refreshes feature settings on stale submission without discarding the scenario', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(user))
      .mockResolvedValueOnce(Response.json({ error: { code: 'FEATURE_DISABLED' } }, { status: 403 }))
  )
  const sync = vi.fn()
  window.addEventListener('clinicflow-settings', sync)
  try {
    render(
      <MemoryRouter>
        <SimulationPage />
      </MemoryRouter>
    )
    const run = await screen.findByRole('button', { name: 'Chạy mô phỏng' })
    fill(/Lượt đang chờ/, '7')
    await act(async () => {
      fireEvent.click(run)
    })
    expect(sync).toHaveBeenCalledTimes(1)
    expect((screen.getByLabelText(/Lượt đang chờ/) as HTMLInputElement).value).toBe('7')
  } finally {
    window.removeEventListener('clinicflow-settings', sync)
  }
})

function careModel() {
  const ui = model('bed')
  const step = {
    id: 'step',
    execution: 'x',
    name: 'Điện châm',
    procedure: 'e',
    device: 'm',
    machine: 'm',
    status: 'IN_PROGRESS',
    kind: 'MACHINE_RUN',
    planned: start,
    due: start + minute,
    start,
    end: null,
    employee: 'old',
    acknowledged: false,
    resumeApproved: false,
    segments: [],
    recipients: ['new']
  }
  const use = {
    id: 'portion',
    bed: 'g',
    held: start,
    contact: start,
    vacated: null,
    cleaning: null,
    minimum: null,
    cleaner: null,
    pausedMs: 0,
    pausedAt: null,
    confirmed: null
  }
  const a = {
    id: 's',
    bed: 'g',
    visit: 'p',
    version: 6,
    source: 'AUTO_ASSIGN',
    status: 'IN_PROGRESS',
    primary: 'old',
    employees: ['old'],
    start,
    finish: start + minute,
    actualStart: start,
    contact: true,
    review: false,
    beds: [use],
    steps: [step]
  }
  ui.board.active.push(a)
  ui.now = start + 2 * minute
  return { ui, a, step, use }
}
function confirmCare() {
  return screen.getByRole('alertdialog').querySelectorAll('footer button')[1] as HTMLButtonElement
}
function reasoned(name: string, text: string) {
  expect(screen.queryByLabelText(/Lý do · bắt buộc/)).toBeNull()
  fireEvent.click(button(name))
  expect(screen.getByRole('alertdialog').textContent).toContain('BN-01')
  expect(confirmCare().disabled).toBe(true)
  fill(/Lý do · bắt buộc/, text)
  expect(confirmCare().disabled).toBe(false)
  fireEvent.click(confirmCare())
}
function acceptAction(name: string) {
  fireEvent.click(button(name))
  expect(screen.getByRole('alertdialog').textContent).toContain('BN-01')
  fireEvent.click(screen.getByRole('alertdialog').querySelectorAll('button')[1]!)
}
it('EXE-02/12 the countdown never releases a bed, acknowledging targets exactly one deadline', () => {
  const { ui } = careModel()
  draw(ui)
  expect(screen.getAllByText('Quá 01:00').length).toBeGreaterThan(0)
  expect(ui.send).not.toHaveBeenCalled()
  acceptAction('Đã thấy')
  expect(ui.send).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'sessions/s/steps/step/ack-overdue',
      data: { visitId: 'p', expectedSessionVersion: 6, bedId: 'g', alarmId: 'step/' + (start + minute) }
    })
  )
})
it('EXE-04/05/09 preserves outgoing staff and the server-approved recipient, never the desk actor', () => {
  const { ui } = careModel()
  draw(ui)
  fireEvent.click(screen.getByText('Bàn giao giám sát'))
  fill(/Người nhận/, 'new')
  reasoned('Xác nhận bàn giao', 'Bàn giao tại phòng')
  expect(ui.send).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'sessions/s/steps/step/handoff',
      data: { visitId: 'p', bedId: 'g', expectedSessionVersion: 6, employeeId: 'old', recipientId: 'new' }
    })
  )
})
it.each(['COUNT', 'PRESERVE'])('EXE-03 interruption requires an explicit choice %s and reason', (decision) => {
  const { ui } = careModel()
  draw(ui)
  fireEvent.click(screen.getByText('Dừng buổi điều trị'))
  expect(button('Dừng buổi').disabled).toBe(true)
  fireEvent.click(screen.getByLabelText(decision === 'COUNT' ? /Tính một buổi/ : /Bảo lưu, không/))
  reasoned('Dừng buổi', 'Đã đối chiếu')
  expect(ui.send).toHaveBeenCalledWith(
    expect.objectContaining({ path: 'sessions/s/interrupt', data: expect.objectContaining({ decision }) })
  )
})
it('EXE-07/10 cleanup of an old bed excludes paused time and uses a separate command', () => {
  const { ui, a, use } = careModel()
  a.bed = 'other'
  Object.assign(use, { vacated: start, cleaning: start, cleaner: 'new', minimum: 2, pausedMs: minute })
  const view = draw(ui)
  expect(button('Xác nhận sạch giường cũ').disabled).toBe(true)
  ui.now += minute
  view.rerender(
    <MemoryRouter>
      <BoardPanels ui={ui} />
    </MemoryRouter>
  )
  expect(ui.send).not.toHaveBeenCalled()
  acceptAction('Xác nhận sạch giường cũ')
  expect(ui.send).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'sessions/s/bed-segments/portion/confirm-cleanup',
      data: expect.objectContaining({ bedId: 'other' })
    })
  )
})
it('EXE-07 never substitutes another bed for a newly occupied approved target', () => {
  const { ui, a } = careModel()
  Object.assign(a, { incidents: [{ id: 'fault', kind: 'BED', resource: 'g', at: start }], transferTarget: 'g2' })
  ui.board.beds.push(
    { ...ui.board.beds[0]!, id: 'g2', code: 'G2', state: 'RESERVED' },
    { ...ui.board.beds[0]!, id: 'g3', code: 'G3' }
  )
  draw(ui)
  expect(screen.getByText(/Giường đã duyệt không còn trống/)).toBeTruthy()
  expect((screen.getByLabelText(/Chuyển từ/) as HTMLSelectElement).value).toBe('')
  expect(screen.queryByText('Ghi nhận chuyển giường')).toBeNull()
})
it('EXE-01/INT-14 displays the true ratio without approving the following visits or closing a course', () => {
  const ui = model('excess')
  ui.board.visits = [
    {
      ...ui.board.visits[0]!,
      completed: 10,
      courseId: 'course',
      patientId: 'user',
      courseVersion: 4,
      guard: 'OVER_LIMIT'
    }
  ]
  draw(ui)
  expect(screen.getByText(/11\/10/)).toBeTruthy()
  expect(button('Xác nhận cho lượt này').disabled).toBe(true)
  fill(/Lý do/, 'Đã kiểm')
  fireEvent.click(button('Xác nhận cho lượt này'))
  fireEvent.click(button('Xác nhận vượt'))
  expect(ui.send).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'visits/p/ack-course-overrun',
      data: expect.objectContaining({ courseVersion: 4, total: 10, completed: 10 })
    })
  )
})

it('EXE-09 ignores a nonexistent date and binds a valid late time and its reason to the same command', () => {
  const { ui } = careModel()
  draw(ui)
  expect(screen.queryByLabelText('Ghi muộn')).toBeNull()
  expect(button('Hoàn tất bước').closest('footer')).toBeTruthy()
  fireEvent.click(button('Hoàn tất bước'))
  expect(screen.queryByLabelText(/Giờ thực tế/)).toBeNull()
  fireEvent.click(screen.getByLabelText('Ghi muộn'))
  fill(/Lý do · bắt buộc/, 'Ghi bổ sung')
  fill(/Giờ thực tế/, '31/02/2025 10:00:00')
  expect(confirmCare().disabled).toBe(true)
  fill(/Giờ thực tế/, '18/02/2025 10:00:00')
  expect(confirmCare().disabled).toBe(false)
  fireEvent.click(confirmCare())
  expect(ui.send).toHaveBeenCalledWith(
    expect.objectContaining({
      reason: 'Ghi bổ sung',
      data: expect.objectContaining({ effectiveAt: Date.parse('2025-02-18T03:00:00Z') })
    })
  )
})
it('EXE-02 implicit bed contact remains distinct from the explicit contact command, stale submissions stop', () => {
  const { ui, a, step, use } = careModel()
  Object.assign(step, { start: null, status: 'PLANNED', kind: 'SETUP_DIRECT' })
  Object.assign(a, { actualStart: null, contact: false, status: 'RESERVED' })
  Object.assign(use, { contact: null })
  const view = draw(ui)
  expect(button('Ghi nhận tiếp xúc').disabled).toBe(false)
  fireEvent.click(button('Bắt đầu bước'))
  expect(screen.getByRole('alertdialog').textContent).toMatch(/Ghi tiếp xúc cùng lúc/)
  ui.stale = true
  view.rerender(
    <MemoryRouter>
      <BoardPanels ui={ui} />
    </MemoryRouter>
  )
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(button('Bắt đầu bước').disabled).toBe(true)
  expect(ui.send).not.toHaveBeenCalled()
})

it('keeps the scheduled board refresh across clock ticks and cancels it on unmount', async () => {
  vi.useFakeTimers()
  const { board, user: session } = model('bed')
  board.visits = [{ ...board.visits[0]!, waitUntil: board.asOf + 4000 }]
  let ready!: () => void
  class Stream {
    onmessage?: (event: { data: string }) => void
    constructor() {
      ready = () =>
        this.onmessage?.({ data: JSON.stringify({ type: 'ready', boardRevision: '1', recoveryEpoch: 'ep' }) })
    }
    close() {}
  }
  vi.stubGlobal('EventSource', Stream)
  const read = vi.fn(() => Response.json({ value: board }))
  vi.stubGlobal('fetch', async (path: string) =>
    path.endsWith('/dispatch/board')
      ? read()
      : Response.json({ value: path.endsWith('/dispatch/evaluate') ? evalResult : forecast })
  )
  const expire = vi.fn()
  const { result, unmount } = renderHook(() => useBoard(session, expire))
  await act(async () => ready())
  const initial = result.current
  const liveClock = render(renderBoard({ ...initial, board }))
  for (let i = 1; i <= 4; i++) {
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(liveClock.getByText(clock(board.asOf + i * 1000))).toBeTruthy()
    if (i < 4) expect(result.current).toBe(initial)
    if (i === 4) expect(result.current.now).toBe(board.asOf + 4000)
    expect(read).toHaveBeenCalledOnce()
  }
  await act(() => vi.advanceTimersByTimeAsync(100))
  expect(read).toHaveBeenCalledTimes(2)
  liveClock.unmount()
  unmount()
  await vi.advanceTimersByTimeAsync(20000)
  expect(read).toHaveBeenCalledTimes(2)
})

it('EXE-06 buffers revisions during an in-flight read, rejects reordered signals and clears a new epoch', async () => {
  const { board: b, user: session } = model('bed')
  const expire = vi.fn()
  let push!: (type: string, boardRevision: string, recoveryEpoch?: string) => void
  class Stream {
    onmessage?: (event: { data: string }) => void
    constructor() {
      push = (type, boardRevision, recoveryEpoch = 'ep') =>
        this.onmessage?.({ data: JSON.stringify({ type, boardRevision, recoveryEpoch }) })
    }
    close() {}
  }
  vi.stubGlobal('EventSource', Stream)
  const pending = Promise.withResolvers<Response>()
  let reads = 0
  const fetch = vi.fn(async (path: string) => {
    if (path.endsWith('/dispatch/board')) {
      reads++
      if (reads === 1) return pending.promise
      return Response.json({ value: { ...b, revision: '4' } })
    }
    return Response.json({ value: { ...version, revision: reads === 1 ? '1' : '4' } })
  })
  vi.stubGlobal('fetch', fetch)
  const hook = renderHook(() => useBoard(session, expire))
  await act(async () => {
    push('ready', '1')
  })
  await act(async () => {
    push('invalidate', '2')
    push('invalidate', '4')
    push('invalidate', '3')
  })
  expect(reads).toBe(1)
  await act(async () => {
    pending.resolve(Response.json({ value: b }))
  })
  await vi.waitFor(() => expect(hook.result.current.board?.revision).toBe('4'))
  expect(reads).toBe(2)
  await act(async () => {
    push('heartbeat', '2')
  })
  expect(reads).toBe(2)
  await act(async () => hook.result.current.open('correct'))
  await act(async () => {
    push('invalidate', '5')
  })
  expect(hook.result.current.stale).toBe(true)
  await act(async () => {
    push('ready', '1', 'restored')
  })
  expect(expire).toHaveBeenCalledOnce()
  expect(hook.result.current.board).toBeUndefined()
  expect(hook.result.current.panel).toBeUndefined()
})

const renderBoard = (ui: BoardUI) => (
  <MemoryRouter>
    <BoardBody ui={ui} />
  </MemoryRouter>
)
it('EXE-01 displays the three queue groups, local wait escalation, duty, pending and stale states', () => {
  const ui = model('staff')
  Object.assign(ui, { panel: undefined })
  const v = ui.board.visits[0]!
  Object.assign(v, { bypasses: 0, arrived: v.queued })
  Object.assign(ui.board.employees[1]!, { pending: 'OFF_DUTY' })
  const view = render(renderBoard(ui))
  expect(screen.getByRole('tab', { name: 'Chờ giường 1' })).toBeTruthy()
  expect(screen.getByRole('tab', { name: 'Chờ khám 0' })).toBeTruthy()
  expect(screen.getByRole('tab', { name: 'Tạm vắng 0' })).toBeTruthy()
  expect(button(/Đi làm 1.*Chờ bàn giao 1/)).toBeTruthy()
  expect(screen.queryByText(/Chờ lâu/)).toBeNull()
  ui.now = start + 29 * minute
  view.rerender(renderBoard(ui))
  expect(screen.getByText(/Chờ lâu/)).toBeTruthy()
  ui.now = start
  Object.assign(v, { bypasses: 2 })
  view.rerender(renderBoard(ui))
  expect(screen.getByText(/Đã bị vượt 2/)).toBeTruthy()
  acceptAction('Tạm vắng')
  expect(ui.send).toHaveBeenCalledWith(expect.objectContaining({ path: 'visits/p/temporary-absence' }))
  Object.assign(v, { state: 'TEMPORARILY_ABSENT', version: 2 })
  view.rerender(renderBoard(ui))
  acceptAction('Đã trở lại')
  expect(ui.send).toHaveBeenCalledWith(
    expect.objectContaining({ path: 'visits/p/return', data: expect.objectContaining({ version: 2 }) })
  )
  ui.stale = true
  view.rerender(renderBoard(ui))
  expect(screen.getByText(/Dự báo tạm ẩn/)).toBeTruthy()
  expect(button('Đã trở lại').disabled).toBe(true)
  expect(button(/^G1/).getAttribute('aria-disabled')).toBe('true')
})
it('EXE-04/07 shows unresolved incidents only, linking to the right bed for every desk role', () => {
  const { ui, a, step } = careModel()
  Object.assign(a, {
    incidents: ['BED', 'MACHINE', 'MONITOR'].map((kind, i) => ({
      kind,
      id: kind,
      at: start,
      resource: ['g', 'm', 'old'][i]
    }))
  })
  Object.assign(step, { employee: null, status: 'PAUSED' })
  ui.panel = 'notices'
  const view = draw(ui)
  for (const role of ['OWNER', 'ADMIN', 'TEAM_LEAD']) {
    ui.user = { ...ui.user, roles: [role] }
    view.rerender(
      <MemoryRouter>
        <BoardPanels ui={ui} />
      </MemoryRouter>
    )
    expect(button(/Giường hỏng/)).toBeTruthy()
    expect(button(/Máy hỏng/)).toBeTruthy()
    fireEvent.click(button(/Thiếu người giám sát/))
    expect(ui.selectBed).toHaveBeenCalledWith('g')
    expect(ui.open).toHaveBeenCalledWith('bed')
  }
  Object.assign(step, { employee: 'new', machine: 'replacement' })
  view.rerender(
    <MemoryRouter>
      <BoardPanels ui={ui} />
    </MemoryRouter>
  )
  expect(screen.queryByText(/Máy hỏng|Thiếu người/)).toBeNull()
  expect(button(/Giường hỏng/)).toBeTruthy()
})
it('EXE-04 replacement requires matching equipment at this bed and records the selected id', () => {
  const { ui } = careModel()
  const m = { admin: 'ACTIVE', location: 'g', device: 'm', occupied: false }
  Object.assign(ui.board, {
    machines: [
      { ...m, id: 'm', code: 'M1' },
      { ...m, id: 'remote', location: 'elsewhere', code: 'M2' },
      { ...m, id: 'ok', code: 'M3' },
      { ...m, id: 'busy', occupied: true, code: 'M4' }
    ]
  })
  draw(ui)
  fireEvent.click(screen.getByText(/Sự cố máy/))
  const select = screen.getByLabelText(/Máy cùng loại/) as HTMLSelectElement
  expect([...select.options].map((o) => o.value)).toEqual(['', 'ok'])
  fill(/Máy cùng loại/, 'ok')
  reasoned('Thay máy hỏng', 'Đổi máy tại giường')
  expect(ui.send).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'sessions/s/swap-machine',
      data: expect.objectContaining({ machineId: 'm', replacementId: 'ok', stepId: 'step' })
    })
  )
})
it('EXE-01 capacity links back to the waiting patient, shows the gate and masks stale data', () => {
  const ui = model('capacity')
  ui.forecast = { ...ui.forecast!, details: [{ visit: 'p', status: 'UNKNOWN', start: null, release: null }] }
  const view = draw(ui)
  expect(screen.getByText(/cửa tiếp nhận vẫn mở/)).toBeTruthy()
  expect(screen.getByText(/Cửa tiếp nhận/)).toBeTruthy()
  fireEvent.click(button(/BN-01/))
  expect(ui.pick).toHaveBeenCalledWith('p')
  ui.stale = true
  view.rerender(
    <MemoryRouter>
      <BoardPanels ui={ui} />
    </MemoryRouter>
  )
  expect(screen.queryByText(/cửa tiếp nhận vẫn mở/)).toBeNull()
  expect(button('Điều chỉnh giả định').disabled).toBe(true)
})

it.each(['TEAM_LEAD', 'OWNER', 'ADMIN'])(
  'EXE-01 %s may review availability but preference controls follow management rights',
  (role) => {
    const ui = model('settings')
    ui.access = rights([role])
    ui.user = { ...ui.user, roles: [role] }
    draw(ui)
    expect(!!screen.queryByText('Lưu tùy chỉnh')).toBe(role !== 'TEAM_LEAD')
    expect(!!screen.queryByText('Cân bằng thời gian bận')).toBe(role !== 'TEAM_LEAD')
    expect(button('Chuyển sang Tự động')).toBeTruthy()
  }
)
it('EXE-04 pending employee cannot be considered free and a blocked amendment cannot be saved', async () => {
  const { ui, a, step } = careModel()
  ui.panel = 'staff'
  Object.assign(ui.board.employees[1]!, { pending: 'ON_BREAK' })
  draw(ui)
  expect(screen.getByText('Chờ bàn giao')).toBeTruthy()
  expect(screen.getAllByText('Trống trực tiếp')).toHaveLength(1)
  cleanup()
  ui.panel = 'bed'
  Object.assign(a, { orderVersion: 2 })
  Object.assign(step, { item: 'in-use' })
  Object.assign(ui.board.visits[0]!, { patientId: 'patient' })
  ui.board.methods = [{ id: 'add', procedureId: 'm', name: 'Mẫu', totalMinutes: 10 }]
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({
        value: [
          {
            procedureId: 'm',
            limit: 15,
            methodCount: 15,
            allowed: false,
            policyVersion: 2,
            reason: 'ALTERNATIVE_REQUIRED'
          }
        ]
      })
    )
  )
  draw(ui)
  fireEvent.click(screen.getByText('Cập nhật chỉ định'))
  expect(screen.queryByLabelText(/Bỏ mục chưa bắt đầu/)).toBeNull()
  fill(/Thủ thuật bổ sung/, 'add')
  await screen.findByText(/Đã dùng 15\/15/)
  expect(button('Cập nhật phần chưa làm').disabled).toBe(true)
  expect(ui.send).not.toHaveBeenCalled()
})

it('EXE-04 incident dialog never reuses a different action’s reason', () => {
  const { ui } = careModel()
  draw(ui)
  fireEvent.click(screen.getByText('Sự cố giường'))
  fireEvent.click(button('Báo hỏng giường'))
  expect(confirmCare().disabled).toBe(true)
  fill(/Lý do · bắt buộc/, 'Sự cố khi dùng giường')
  fireEvent.click(button('Hủy'))
  expect(ui.send).not.toHaveBeenCalled()
  fireEvent.click(button('Tạm dừng máy'))
  expect(confirmCare().disabled).toBe(true)
  expect((screen.getByLabelText(/Lý do · bắt buộc/) as HTMLInputElement).value).toBe('')
})

it('EXE-02 closed alerts do not stand in for completed treatment', () => {
  const { ui, step } = careModel()
  step.acknowledged = true
  draw(ui)
  expect(screen.getByText(/Đã thấy · Vẫn cần xử lý/)).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Đã thấy' })).toBeNull()
  expect(button('Hoàn tất bước').disabled).toBe(false)
  expect(ui.send).not.toHaveBeenCalled()
})
