// @vitest-environment jsdom
import './native-dialog'
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import LoadingSkeleton from '../../src/frontend/src/components/LoadingSkeleton'
import IntakeGate from '../../src/frontend/src/components/IntakeGate'
import { Doctor } from '../../src/frontend/src/features/clinical/Doctor'
import VisitInterruption from '../../src/frontend/src/components/VisitInterruption'
import { Technician, TechnicianExit } from '../../src/frontend/src/features/clinical/Technician'
import { canExitWithStep } from '../../src/frontend/src/features/clinical/technicianSteps'
import { Running } from '../../src/frontend/src/features/clinical/Workspace'
import { GuideAssignment } from '../../src/frontend/src/features/clinical/Guidance'
import AllocationReview from '../../src/frontend/src/components/AllocationReview'
import { Dispatch } from '../../src/frontend/src/features/clinical/Dispatch'
import { Timeline } from '../../src/frontend/src/features/clinical/Timeline'
import { request } from '../../src/frontend/src/features/resources/api'
import type { Board, BoardVisit, Detail, Job, Step } from '../../src/frontend/src/features/clinical/types'

vi.mock('../../src/frontend/src/features/resources/api', () => ({ request: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const job: Job = {
  id: 'i',
  visitId: 'v',
  visitVersion: 1,
  version: 1,
  status: 'IN_PROGRESS',
  kind: 'PHASE',
  patientName: 'Mẫu',
  patientCode: 'CF-TEST',
  services: [],
  measured: true,
  reminder: false,
  next: 'Kiểm tra'
}
const step: Step = {
  kind: 'MACHINE_RUN',
  method: 'Điện châm',
  id: 'run',
  status: 'IN_PROGRESS',
  started: 10000,
  finished: null,
  deadline: 70000,
  planned: 9000,
  minutes: 1,
  pauseId: null,
  resumeApproved: false,
  latest: null,
  earliest: null,
  canStart: false,
  canFinish: false
}
const data: Detail = {
  visitId: 'v',
  visitVersion: 1,
  examVersion: 1,
  deskId: null,
  state: 'IN_TREATMENT',
  bedCode: 'G07',
  completed: 0,
  total: 10,
  measured: true,
  sessionVersion: 2,
  sessionStatus: 'IN_PROGRESS',
  cleanAfter: null,
  epoch: 'ep',
  configVersion: 1,
  now: 69000,
  position: 'TECHNICIAN',
  canMeasure: false,
  actions: null,
  steps: [
    step,
    { ...step, id: 'direct', method: 'Cứu', kind: 'DIRECT', started: 40000, deadline: 100000, canFinish: true }
  ]
}

it('KTV chọn lý do bằng tay, không ghi đè nội dung đã sửa, không dùng nháp sau khi phân công đổi', () => {
  const send = vi.fn()
  const props = { job, control: { busy: false, refresh: vi.fn(), send } }
  const { rerender } = render(<Technician {...props} data={data} />)
  fireEvent.click(screen.getByRole('button', { name: 'Hoàn tất Trực tiếp' }))
  const submit = screen.getByRole('button', { name: 'Xác nhận hoàn tất' }) as HTMLButtonElement
  const reason = screen.getByLabelText('Lý do hoàn tất sớm') as HTMLTextAreaElement
  expect(submit.disabled).toBe(true)
  expect(reason.value).toBe('')
  fireEvent.click(screen.getByRole('button', { name: 'Không cần chờ hỗ trợ' }))
  expect(reason.value).toBe('Không cần chờ hỗ trợ')
  expect(submit.disabled).toBe(false)
  fireEvent.change(reason, { target: { value: 'Căn cứ riêng' } })
  fireEvent.click(screen.getByRole('button', { name: 'Đã có người hỗ trợ' }))
  expect(reason.value).toBe('Căn cứ riêng')
  rerender(<Technician {...props} data={{ ...data, sessionVersion: 3 }} />)
  expect(screen.queryByLabelText('Lý do hoàn tất sớm')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Xác nhận hoàn tất' })).toBeNull()
  expect(send).not.toHaveBeenCalled()
})

it('Tới hạn khi đang nhập không tự kết thúc và không gửi lý do hoàn tất sớm', () => {
  vi.useFakeTimers()
  const send = vi.fn()
  render(<Technician job={job} control={{ busy: false, refresh: vi.fn(), send }} data={data} />)
  fireEvent.click(screen.getByRole('button', { name: 'Hoàn tất Trực tiếp' }))
  fireEvent.click(screen.getByRole('button', { name: 'Không cần chờ hỗ trợ' }))
  act(() => vi.advanceTimersByTime(32000))
  expect(send).not.toHaveBeenCalled()
  expect(screen.queryByLabelText('Lý do hoàn tất sớm')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Xác nhận hoàn tất' }))
  expect(send).toHaveBeenCalledExactlyOnceWith(
    data,
    { action: 'COMPLETE_STEP', visitId: 'v', sessionVersion: 2, stepId: 'direct' },
    expect.anything()
  )
})

it('Từng pha giữ mốc máy chủ, quá giờ chỉ nhắc kiểm tra và chỉ gửi bước được chọn', () => {
  vi.useFakeTimers()
  const send = vi.fn()
  const { rerender } = render(<Technician data={data} job={job} control={{ busy: false, refresh: vi.fn(), send }} />)
  const machine = screen.getByRole('timer', { name: /Điện châm/ })
  const direct = screen.getByRole('timer', { name: 'Cứu' })
  expect(machine.textContent).toBe('00:01')
  expect(direct.textContent).toBe('00:31')
  act(() => vi.advanceTimersByTime(2000))
  expect(machine.textContent).toBe('+00:01')
  expect(direct.textContent).toBe('00:29')
  expect(screen.getByText('Đến hạn · Kiểm tra thực tế')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Hoàn tất Chạy máy' }))
  expect(send).not.toHaveBeenCalled()
  rerender(<Technician data={{ ...data, now: 80000 }} job={job} control={{ busy: false, refresh: vi.fn(), send }} />)
  expect(direct.textContent).toBe('00:20')
  rerender(<Technician data={{ ...data, now: 101000 }} job={job} control={{ busy: false, refresh: vi.fn(), send }} />)
  fireEvent.click(screen.getByRole('button', { name: 'Hoàn tất Trực tiếp' }))
  expect(send).toHaveBeenCalledExactlyOnceWith(
    expect.anything(),
    { action: 'COMPLETE_STEP', visitId: 'v', sessionVersion: 2, stepId: 'direct' },
    expect.any(String)
  )
})

it('Không có quyền ghi vẫn thấy đồng hồ nhưng không hiện nút ghi hoặc báo sự cố', () => {
  render(
    <Technician
      data={{ ...data, actions: ['READ_DETAIL'] }}
      job={job}
      control={{ busy: false, refresh: vi.fn(), send: vi.fn() }}
    />
  )
  expect(screen.getAllByRole('timer')).toHaveLength(2)
  expect(screen.queryAllByRole('button')).toHaveLength(0)
})

it('Hết đếm vệ sinh chỉ mở nút cho người đủ quyền, không tự trả giường', () => {
  vi.useFakeTimers()
  const send = vi.fn()
  const view = (actions: string[]) => (
    <Technician
      data={{ ...data, actions, steps: [], sessionStatus: 'AWAITING_CLEANUP', cleanAfter: data.now + 1200 }}
      job={job}
      control={{ busy: false, refresh: vi.fn(), send }}
    />
  )
  const { rerender } = render(view(['CLEAN']))
  const clean = screen.getByRole('button', { name: 'Xác nhận sạch' }) as HTMLButtonElement
  expect(clean.disabled).toBe(true)
  expect(screen.getByRole('timer', { name: 'Chờ xác nhận sạch' }).textContent).toBe('00:02')
  rerender(view(['READ_DETAIL']))
  act(() => vi.advanceTimersByTime(2000))
  expect(screen.queryByRole('timer')).toBeNull()
  expect(clean.disabled).toBe(true)
  rerender(view(['CLEAN']))
  expect(clean.disabled).toBe(false)
  expect(send).not.toHaveBeenCalled()
  fireEvent.click(clean)
  expect(send).toHaveBeenCalledExactlyOnceWith(
    expect.anything(),
    { action: 'CLEAN', visitId: 'v', sessionVersion: 2 },
    expect.any(String)
  )
})

function dispatchFixture() {
  const visit: BoardVisit = {
    visitId: 'v',
    state: 'QUEUED_FOR_BED',
    version: 3,
    since: 1,
    measured: true,
    screeningPending: false,
    guiding: false,
    guidanceDone: false,
    desk: null,
    doctor: null,
    examVersion: 1,
    bed: null,
    sessionStatus: null,
    treatmentOutcome: null,
    itemNames: {},
    methods: ['Cứu'],
    signedPair: false,
    issues: [],
    sessionVersion: null,
    phases: []
  }
  const board: Board = {
    outstanding: [],
    start: 0,
    end: 120,
    cutoff: 90,
    accepting: true,
    visits: [visit],
    plan: null,
    mayChangeMode: false,
    mayResumeAuto: false,
    mayInterrupt: false,
    technicians: [],
    doctors: [],
    desks: [],
    beds: [],
    staff: [],
    machines: [],
    programs: [],
    epoch: 'ep',
    configVersion: 1,
    now: 10,
    position: 'DISPATCH',
    canMeasure: false,
    actions: ['ASSIGN_GUIDE', 'REFERRAL_TARGETS']
  }
  return { board, visit }
}

it('keeps the timeline scroll position on a clock update and centers a new shift', () => {
  const { board } = dispatchFixture()
  const disconnect = vi.fn()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect = disconnect
    }
  )
  const view = (start: number, now: number) => (
    <Timeline
      data={{ ...board, start, now, end: start + 3600000 }}
      beds={[]}
      all={[]}
      plans={[]}
      caption={String}
      axis='bed'
      select={vi.fn()}
      selection=''
    />
  )
  const { rerender } = render(view(1000, 1000))
  const grid = screen.getByRole('region', { name: 'Lịch trong ca' })
  Object.defineProperties(grid, { scrollWidth: { value: 1110 }, clientWidth: { value: 510 } })
  grid.scrollLeft = 84
  rerender(view(1000, 61000))
  expect(grid.scrollLeft).toBe(84)
  expect(disconnect).not.toHaveBeenCalled()
  rerender(view(3601000, 5401000))
  expect(grid.scrollLeft).toBe(300)
  expect(disconnect).toHaveBeenCalledOnce()
})

it('Giao khám phân biệt người trùng tên, hiện bàn đã ghép và chặn lựa chọn mất hiệu lực', () => {
  const { board, visit } = dispatchFixture()
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const name = 'Bác sĩ thử có tên dài'
  const send = vi.fn()
  const a = { id: 'a', name, code: 'BS-01' }
  const b = { id: 'b', name, code: 'BS-02' }
  const view = (doctors: Board['doctors']) => (
    <Dispatch
      viewer='desk'
      recorder='desk'
      draft={vi.fn()}
      preview={vi.fn()}
      control={{ busy: false, refresh: vi.fn(), send }}
      jobs={[{ ...job, kind: 'VISIT' }]}
      data={{
        ...board,
        actions: ['ASSIGN_EXAM'],
        doctors,
        desks: [{ id: 'desk1', code: 'EX-01' }],
        visits: [{ ...visit, state: 'WAITING_INITIAL_EXAM', doctor: 'a', desk: 'desk1' }]
      }}
    />
  )
  const { rerender } = render(view([a, b]))
  fireEvent.click(screen.getByRole('button', { name: /^Chờ khám/ }))
  fireEvent.click(screen.getByRole('button', { name: /CF-TEST/ }))
  const field = screen.getByLabelText('Bác sĩ khám')
  expect(within(field).getByRole('option', { name: name + ' · BS-02' })).toBeTruthy()
  expect(screen.getByText('Đã giao · ' + name + ' · BS-01 · EX-01')).toBeTruthy()
  fireEvent.change(field, { target: { value: 'b' } })
  fireEvent.click(screen.getByRole('button', { name: 'Đổi phân công' }))
  expect(screen.getByRole('alertdialog').textContent).toContain('BS-02')
  rerender(view([a]))
  expect(screen.queryByRole('alertdialog')).toBeNull()
  const change = screen.getByRole('button', { name: 'Đổi phân công' })
  expect(change.hasAttribute('disabled')).toBe(true)
  fireEvent.click(change)
  expect(send).not.toHaveBeenCalled()
})

it('Giường trống có thời gian dự kiến chưa giữ chỗ, chỉ cho phân sau khi có phương án ngay', () => {
  const { board, visit } = dispatchFixture()
  const send = vi.fn()
  const place = {
    bed: 'b',
    visit: visit.visitId,
    start: 60010,
    release: 960010,
    parts: [{ kind: 'DIRECT', employee: 't', equipment: null, item: 'i', start: 60010, end: 960010, busyUntil: 960010 }]
  }
  const view = (now: boolean) => (
    <Dispatch
      viewer='desk'
      recorder='desk'
      draft={vi.fn()}
      preview={vi.fn()}
      control={{ busy: false, refresh: vi.fn(), send }}
      jobs={[{ ...job, kind: 'VISIT', visitVersion: visit.version }]}
      data={{
        ...board,
        actions: ['ALLOCATE'],
        staff: [{ id: 't', name: 'KTV mẫu' }],
        now: now ? place.start : board.now,
        beds: [{ id: 'b', code: 'G01', zone: 'P1', admin: 'ACTIVE', state: 'READY' }],
        end: 1200000,
        cutoff: 1000000,
        plan: {
          preference: 'CONTINUITY',
          assignments: [],
          mode: 'RECOMMEND_ONLY',
          autoPaused: false,
          options: [],
          revision: now ? '2' : '1',
          proposal: 'p',
          asOf: now ? place.start : board.now,
          immediate: now ? [place] : [],
          future: now ? [] : [place],
          skipped: [],
          shortfalls: [],
          gap: null,
          termination: 'BEST_FOUND'
        }
      }}
    />
  )
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const original = HTMLElement.prototype.scrollIntoView
  HTMLElement.prototype.scrollIntoView = vi.fn()
  try {
    const { rerender } = render(view(false))
    fireEvent.click(screen.getByRole('button', { name: /CF-TEST.*Dự kiến/ }))
    expect(screen.getByText('Giường trống')).toBeTruthy()
    expect(screen.getByText(/Dự kiến · chưa giữ/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Phân giường G01' })).toBeNull()
    rerender(view(true))
    expect(screen.queryByText(/Dự kiến · chưa giữ/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Phân giường G01' })).toBeTruthy()
    expect(send).not.toHaveBeenCalled()
  } finally {
    HTMLElement.prototype.scrollIntoView = original
    vi.unstubAllGlobals()
  }
})

it('Tìm hướng dẫn không dấu, bỏ lựa chọn cũ khi đổi từ khóa và chỉ gửi đúng ID sau khi xác nhận', async () => {
  const { board, visit } = dispatchFixture()
  const targets = ['Mẫu An', 'Mẫu Hà', 'Mẫu Sơn', 'Mẫu Bảo', 'Mẫu Hải'].map((name, i) => ({
    name,
    id: 'user-' + i,
    inProgress: i
  }))
  vi.mocked(request).mockResolvedValue({ desk: 'GUIDE', epoch: 'ep', configVersion: 1, targets, assignments: [] })
  const send = vi.fn().mockResolvedValue(true)
  render(
    <GuideAssignment
      board={board}
      visit={visit}
      caption='CF-TEST'
      viewer='desk'
      quick
      done={vi.fn()}
      control={{ busy: false, send, refresh: vi.fn() }}
    />
  )
  const input = await screen.findByRole('searchbox')
  const submit = screen.getByRole('button', { name: 'Xác nhận giao' }) as HTMLButtonElement
  fireEvent.click(screen.getByRole('radio', { name: /Mẫu An/ }))
  expect(submit.disabled).toBe(false)
  fireEvent.change(input, { target: { value: 'mau son' } })
  expect(submit.disabled).toBe(true)
  expect(screen.getAllByRole('radio')).toHaveLength(1)
  fireEvent.click(screen.getByRole('radio', { name: /Mẫu Sơn/ }))
  expect(send).not.toHaveBeenCalled()
  fireEvent.click(submit)
  expect(send).toHaveBeenCalledExactlyOnceWith(
    board,
    { action: 'ASSIGN_GUIDE', visitId: 'v', visitVersion: 3, recipientId: 'user-2', current: null },
    expect.any(String)
  )
})

it('Đổi lượt xem từ thanh việc khác, tách nhắc quá hạn và máy tạm dừng', () => {
  const select = vi.fn()
  render(
    <Running
      server={data.now}
      select={select}
      disabled={false}
      timers={[
        { visitId: 'a', stepId: 'x', method: 'Điện châm', bed: 'G03', end: 68000, paused: false },
        { visitId: 'b', stepId: 'y', method: 'Điện châm', bed: 'G04', end: 68000, paused: true }
      ]}
    />
  )
  expect(screen.getByRole('button', { name: /G04.*Đã dừng/ })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /G03.*Đến hạn/ }))
  expect(select).toHaveBeenCalledExactlyOnceWith('a')
})

it('Không có nút rời máy ở thanh công việc và chỉ xét bước đang chạy có thể hoàn tất', () => {
  render(<Technician data={data} job={job} control={{ busy: false, refresh: vi.fn(), send: vi.fn() }} />)
  expect(screen.queryByRole('button', { name: /đăng xuất/i })).toBeNull()
  expect(canExitWithStep(data)).toBe(true)
  expect(canExitWithStep({ ...data, actions: ['READ_DETAIL'] })).toBe(false)
  expect(canExitWithStep({ ...data, position: 'DOCTOR' })).toBe(false)
  expect(canExitWithStep({ ...data, sessionStatus: 'AWAITING_CLEANUP' })).toBe(false)
  expect(canExitWithStep({ ...data, steps: [step, { ...step, status: 'PAUSED', canFinish: true }] })).toBe(false)
})

function exitActions(original: Detail) {
  const confirm = vi.fn(),
    logout = vi.fn(),
    cancel = vi.fn()
  const view = (detail: Detail, stale = false) => (
    <TechnicianExit
      referenceKey='44af7261-271e-4ba6-a4d1-a34fcd17dc23'
      data={detail}
      original={original}
      patientCode={job.patientCode}
      stale={stale}
      busy={false}
      refresh={vi.fn()}
      cancel={cancel}
      logout={logout}
      confirm={confirm}
    />
  )
  const { rerender } = render(view(original))
  return { confirm, logout, cancel, update: (next: Detail, stale = false) => rerender(view(next, stale)) }
}

it('Chỉ đăng xuất không cần lý do, không ghi pha và không hỏi lần hai', () => {
  const { logout, confirm } = exitActions(data)
  expect(screen.getAllByRole('alertdialog')).toHaveLength(1)
  expect(screen.queryByRole('textbox')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Chỉ đăng xuất' }))
  expect(logout).toHaveBeenCalledTimes(1)
  expect(confirm).not.toHaveBeenCalled()
})

it('Hoàn tất sớm chỉ hỏi căn cứ sau khi chọn, xác nhận chính xác pha chèn', () => {
  const { confirm, logout } = exitActions(data)
  fireEvent.click(screen.getByRole('button', { name: /Hoàn tất sớm và đăng xuất/ }))
  const send = screen.getByRole('button', { name: 'Xác nhận và đăng xuất' })
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '   ' } })
  fireEvent.click(send)
  expect(confirm).not.toHaveBeenCalled()
  fireEvent.change(screen.getByRole('textbox'), { target: { value: ' Đã thực hiện xong ' } })
  fireEvent.click(send)
  expect(confirm).toHaveBeenCalledExactlyOnceWith(data, {
    action: 'COMPLETE_STEP',
    stepId: 'direct',
    visitId: 'v',
    sessionVersion: 2,
    earlyReason: 'Đã thực hiện xong'
  })
  expect(logout).not.toHaveBeenCalled()
})

it('Hai công đoạn hợp lệ phải chọn đích danh, đúng hạn không đòi lý do', () => {
  const ready = { ...data, now: 102000, steps: [{ ...step, canFinish: true }, data.steps![1]!] }
  const { confirm } = exitActions(ready)
  const send = screen.getByRole('button', { name: 'Xác nhận và đăng xuất' })
  fireEvent.click(send)
  expect(confirm).not.toHaveBeenCalled()
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'run' } })
  expect(screen.queryByRole('textbox')).toBeNull()
  fireEvent.click(send)
  expect(confirm).toHaveBeenCalledExactlyOnceWith(ready, {
    action: 'COMPLETE_STEP',
    stepId: 'run',
    visitId: 'v',
    sessionVersion: 2
  })
})

it('Đổi quyền, đổi lượt hoặc bản cũ chỉ còn cho đăng xuất riêng', () => {
  const { confirm, logout, update } = exitActions(data)
  for (const state of [
    { visitId: 'v2' },
    { sessionVersion: 3 },
    { visitVersion: 2 },
    { configVersion: 2 },
    { epoch: 'e2' },
    { actions: [] }
  ]) {
    update({ ...data, ...state })
    expect(screen.getByRole('alert').textContent).toContain('đã thay đổi')
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận và đăng xuất' }))
  }
  update(data, true)
  expect(screen.getByRole('alert')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Chỉ đăng xuất' }))
  expect(confirm).not.toHaveBeenCalled()
  expect(logout).toHaveBeenCalledTimes(1)
})

it('Điều phối tách một lượt khỏi duyệt nhóm, nêu mốc trả giường và bỏ xác nhận khi lịch đổi', () => {
  const { board, visit } = dispatchFixture()
  const send = vi.fn(),
    refresh = vi.fn()
  const ids = ['v', 'other']
  const visits = ids.map((visitId) => ({ ...visit, visitId }))
  const jobs = visits.map((v, i) => ({
    ...job,
    id: v.visitId,
    visitId: v.visitId,
    visitVersion: v.version,
    kind: 'VISIT' as const,
    patientCode: 'BN' + i
  }))
  const beds = ids.map((id, i) => ({ id, code: 'G0' + (i + 1), zone: 'P1', admin: 'ACTIVE', state: 'READY' as const }))
  const start = Date.parse('2026-12-29T08:38:00+07:00'),
    end = start + 20 * 60000,
    release = end + 2 * 60000
  const immediate = ids.map((visit) => ({
    visit,
    bed: visit,
    start,
    treatmentEnd: end,
    release,
    parts: [{ kind: 'DIRECT', employee: 'e', item: 'i', equipment: null, start, end, busyUntil: release }]
  }))
  const options = ids.map((visit) => ({
    visit,
    doctor: false,
    monitor: false,
    closer: false,
    machines: [],
    machineRequired: false
  }))
  const renderBoard = (revision: string, grant = true) => (
    <Dispatch
      viewer='desk'
      recorder='desk'
      jobs={jobs}
      control={{ busy: false, send, refresh }}
      draft={vi.fn()}
      preview={vi.fn()}
      data={{
        ...board,
        visits,
        beds,
        actions: grant ? ['ALLOCATE'] : [],
        now: start,
        plan: {
          preference: 'CONTINUITY',
          assignments: [],
          mode: 'RECOMMEND_ONLY',
          autoPaused: false,
          options,
          revision,
          proposal: 'group',
          asOf: start,
          immediate,
          future: [],
          skipped: [],
          shortfalls: [],
          gap: null,
          termination: 'BEST_FOUND'
        }
      }}
    />
  )
  const original = HTMLElement.prototype.scrollIntoView
  HTMLElement.prototype.scrollIntoView = vi.fn()
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  try {
    const { container, rerender } = render(renderBoard('v1'))
    const group = () => screen.getByRole('button', { name: 'Phân cả 2 lượt' })
    const queue = within(screen.getByRole('region', { name: 'Hàng chờ' }))
    fireEvent.click(queue.getByRole('button', { name: /BN1/ }))
    const selected = container.querySelectorAll('button[data-state][aria-current=true]')
    expect(selected.length).toBe(1)
    expect(selected[0]?.textContent).toContain('G02')
    expect(selected[0]?.textContent).toContain('08:38 – 08:58')
    expect(selected[0]?.textContent).toContain('09:00')
    expect(screen.getByRole('button', { name: 'Phân thủ công' }).closest('footer')).toBeTruthy()
    expect(group().closest('footer')).toBeNull()
    fireEvent.click(group())
    expect(within(screen.getByRole('alertdialog')).getAllByRole('listitem')).toHaveLength(2)
    rerender(renderBoard('v2'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect((group() as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Xem lại' }))
    expect(refresh).toHaveBeenCalledOnce()
    fireEvent.click(group())
    expect(screen.getByRole('alertdialog')).toBeTruthy()
    rerender(renderBoard('v2', false))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Phân cả 2 lượt' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Phân thủ công' })).toBeNull()
    expect(send).not.toHaveBeenCalled()
  } finally {
    HTMLElement.prototype.scrollIntoView = original
    vi.unstubAllGlobals()
  }
})

it('Đối chiếu chỉ gộp giờ khi các lượt một pha trùng đủ ba mốc', () => {
  const { visit } = dispatchFixture()
  const start = Date.parse('2026-12-29T09:00:00+07:00')
  const end = start + 600000
  const release = end + 120000
  const part = { kind: 'DIRECT', employee: 'KTV-A', item: 'a', equipment: null, start, end, busyUntil: release }
  const original = { visit: 'v', bed: 'G01', start, release, parts: [part] }
  const another = { ...original, visit: 'w', bed: 'G02' }
  const identity = (id: string) => id
  const view = (b: typeof another) => (
    <AllocationReview
      rows={[original, b]}
      visits={[
        { ...visit, itemNames: { a: 'Cứu' } },
        { ...visit, visitId: 'w', itemNames: { a: 'Xoa bóp' } }
      ]}
      caption={identity}
      name={identity}
      location={identity}
      phaseName={(item) => item.kind}
    />
  )
  const { rerender } = render(view(another))
  expect(screen.getAllByText(/Dự kiến trả giường/)).toHaveLength(1)
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  expect(screen.getByText(/Xoa bóp/)).toBeTruthy()
  for (const other of [
    { ...another, release: release + 60000 },
    { ...another, parts: [{ ...part, end: end - 60000 }] },
    { ...another, parts: [{ ...part, start: start + 60000 }] },
    { ...another, parts: [part, { ...part, employee: 'KTV-B' }] }
  ]) {
    rerender(view(other))
    expect(screen.getAllByText(/Dự kiến trả giường/)).toHaveLength(2)
  }
  expect(screen.getByText('KTV-B')).toBeTruthy()
})

it('Hàng chờ xét toàn ca, trạng thái giường chỉ đếm phòng đang mở và không hứa giờ trả', () => {
  const { board, visit } = dispatchFixture()
  const bed = { id: 'b', code: 'G08', zone: 'P02', admin: 'ACTIVE', state: 'READY' as const }
  const view = (reason: string, beds: Board['beds'], termination = 'BEST_FOUND') => (
    <Dispatch
      viewer='desk'
      recorder='desk'
      jobs={[{ ...job, kind: 'VISIT', visitVersion: visit.version }]}
      draft={vi.fn()}
      preview={vi.fn()}
      control={{ busy: false, send: vi.fn(), refresh: vi.fn() }}
      data={{
        ...board,
        beds,
        machines: [{ id: 'm', location: 'b', name: 'Máy mẫu', code: 'M08', admin: 'MAINTENANCE' }],
        plan: {
          preference: 'CONTINUITY',
          assignments: [],
          mode: 'RECOMMEND_ONLY',
          autoPaused: false,
          options: [],
          revision: 'r',
          proposal: 'p',
          asOf: 1,
          immediate: [],
          future: [],
          skipped: [{ visit: 'v', reason }],
          shortfalls: [],
          gap: null,
          termination
        }
      }}
    />
  )
  const { rerender } = render(view('NO_SLOT', [bed]))
  const queue = within(screen.getByRole('region', { name: 'Hàng chờ' }))
  expect(screen.getByRole('button', { name: /G08.*Hạn chế.*M08.*Bảo trì/ })).toBeTruthy()
  const busy = { ...bed, state: 'RESERVED' as const }
  rerender(view('NO_SLOT', [busy, { ...bed, id: 'c', code: 'G01', zone: 'P01' }]))
  fireEvent.change(screen.getByLabelText('Lọc phòng'), { target: { value: 'P02' } })
  expect(screen.getByText('Trống 0 · Đã giữ 1 · Đang điều trị 0')).toBeTruthy()
  expect(queue.queryByText('Chờ giường trống')).toBeNull()
  rerender(view('NO_SLOT', [busy]))
  expect(queue.getByText('Chờ giường trống')).toBeTruthy()
  rerender(view('MISSING_DEVICE', [busy]))
  expect(queue.getByText('Thiếu máy phù hợp')).toBeTruthy()
  rerender(view('NO_SLOT', [bed], 'CANDIDATE_LIMIT'))
  expect(queue.getByText('Chưa tìm thấy trong giới hạn tính')).toBeTruthy()
  expect(queue.queryByText(/Dự kiến/)).toBeNull()
})

it('closes the intake confirmation at the server cutoff without submitting', () => {
  vi.useFakeTimers()
  const { board } = dispatchFixture()
  const send = vi.fn()
  render(
    <IntakeGate
      control={{ busy: false, send, refresh: vi.fn() }}
      data={{
        ...board,
        windowKey: 'A',
        gate: 'OPEN',
        intakeInHours: true,
        intakeUntil: board.now + 1700,
        actions: ['INTAKE_GATE']
      }}
    />
  )
  fireEvent.click(screen.getByText('Tạm ngừng nhận'))
  act(() => vi.advanceTimersByTime(1699))
  expect(screen.getByRole('alertdialog')).toBeTruthy()
  act(() => vi.advanceTimersByTime(1))
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true)
  expect(send).not.toHaveBeenCalled()
})

it('P1 · gate checks permission, window and config while confirmation is open', () => {
  const { board } = dispatchFixture()
  const send = vi.fn()
  const view = (allowed: boolean, version: number, inside = true) => (
    <IntakeGate
      control={{ busy: false, send, refresh: vi.fn() }}
      data={{
        ...board,
        windowKey: 'A',
        configVersion: version,
        gate: 'OPEN',
        intakeInHours: inside,
        actions: allowed ? ['INTAKE_GATE'] : []
      }}
    />
  )
  const { rerender } = render(view(false, 1))
  expect(screen.queryByRole('button')).toBeNull()
  rerender(view(true, 1))
  fireEvent.click(screen.getByText('Tạm ngừng nhận'))
  expect(screen.getByRole('alertdialog')).toBeTruthy()
  rerender(view(true, 2))
  expect(screen.queryByRole('alertdialog')).toBeNull()
  rerender(view(true, 2, false))
  expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true)
  rerender(view(true, 2))
  fireEvent.click(screen.getByText('Tạm ngừng nhận'))
  rerender(view(false, 2))
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(send).not.toHaveBeenCalled()
})

it('P1 · no contact means no reserved interruption and contact never offers counting a session', () => {
  const { board, visit } = dispatchFixture()
  const send = vi.fn()
  const view = (reservedContact: boolean, mayInterrupt: boolean) => (
    <VisitInterruption
      patient='CF-TEST'
      visit={{ ...visit, state: 'ALLOCATED', reservedContact, sessionStatus: 'RESERVED', sessionVersion: 2 }}
      data={{ ...board, mayInterrupt, actions: ['INTERRUPT'] }}
      control={{ busy: false, send, refresh: vi.fn() }}
    />
  )
  const { rerender } = render(view(false, true))
  expect(screen.queryByRole('button')).toBeNull()
  rerender(view(true, false))
  expect(screen.queryByRole('button')).toBeNull()
  rerender(view(true, true))
  fireEvent.click(screen.getByRole('button', { name: 'Dừng cả lượt' }))
  expect(screen.queryByRole('radio')).toBeNull()
  expect(screen.getByText(/Không tính buổi hoặc suất ngày/)).toBeTruthy()
  expect(send).not.toHaveBeenCalled()
})

it('P1 · a day approval needs a dedicated grant, no pending screening and a current visit', () => {
  const send = vi.fn()
  const state = {
    ...data,
    position: 'DOCTOR',
    state: 'QUEUED_FOR_BED',
    steps: [],
    actions: ['APPROVE_DAY'],
    dayLimit: { day: '2026-12-30', used: 1, allowed: 1 }
  }
  const today: Detail = { ...state }
  delete today.steps
  const view = (d: Detail) => (
    <Doctor job={job} data={d} draft={vi.fn()} control={{ busy: false, send, refresh: vi.fn() }} />
  )
  const { rerender } = render(view({ ...today, screeningPending: true }))
  expect(screen.queryByRole('spinbutton')).toBeNull()
  rerender(view({ ...today, actions: ['SIGN_ORDER'] }))
  expect(screen.queryByRole('spinbutton')).toBeNull()
  rerender(view(today))
  fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '2' } })
  const review = screen.getByRole('button', { name: 'Xem lại tổng suất' }) as HTMLButtonElement
  expect(review.disabled).toBe(true)
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Đã đối chiếu' } })
  fireEvent.click(review)
  expect(screen.getByRole('alertdialog').textContent).toContain('30/12/2026')
  rerender(view({ ...today, visitVersion: 2 }))
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(send).not.toHaveBeenCalled()
})

it('P1 · prior bed timer cannot release by itself or confirm the new bed', () => {
  vi.useFakeTimers()
  const send = vi.fn()
  const view = (actions: string[]) => (
    <Technician
      data={{
        ...data,
        actions,
        steps: [],
        priorCleanups: [{ bedCode: 'G09', reservationId: 'old', cleanAfter: data.now + 1250 }]
      }}
      job={job}
      control={{ busy: false, refresh: vi.fn(), send }}
    />
  )
  const { rerender } = render(view([]))
  expect(screen.queryByText(/Vệ sinh giường cũ/)).toBeNull()
  rerender(view(['CLEAN']))
  const clean = screen.getByRole('button', { name: /Xác nhận sạch G09/ }) as HTMLButtonElement
  expect(clean.disabled).toBe(true)
  act(() => vi.advanceTimersByTime(2100))
  expect(clean.disabled).toBe(false)
  expect(send).not.toHaveBeenCalled()
  fireEvent.click(clean)
  fireEvent.click(screen.getByText('Trả giường cũ'))
  expect(send).toHaveBeenCalledWith(
    expect.anything(),
    { action: 'CLEAN_OLD', visitId: 'v', sessionVersion: 2, reservationId: 'old' },
    expect.any(String)
  )
})

it('shared skeleton announces one label, bounds rows and never takes focus', () => {
  const view = render(<LoadingSkeleton variant='form' rows={99} label='Đang mở Bàn khám…' />)
  const status = screen.getByRole('status')
  expect(status.textContent).toBe('Đang mở Bàn khám…')
  expect(status.querySelectorAll('[aria-hidden="true"]')).toHaveLength(10)
  expect(status.querySelector('button,input,[tabindex]')).toBeNull()
  view.rerender(<LoadingSkeleton variant='compact' />)
  expect(status.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1)
})
