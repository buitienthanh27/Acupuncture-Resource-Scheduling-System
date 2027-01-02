// @vitest-environment jsdom
import './native-dialog'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { CourseRecord, doctorTask } from '../../src/frontend/src/components/CourseRecord'
import medicalRecordApi, { coursePath } from '../../src/frontend/src/apis/medical-record.api'
import MedicalRecords from '../../src/frontend/src/pages/MedicalRecords'
import RecordQueue from '../../src/frontend/src/pages/MedicalRecords/components/RecordQueue'
import type { ClosureDocument, Detail, Job } from '../../src/frontend/src/features/clinical/types'

afterEach(cleanup)
const item: Job = {
  id: 'r',
  version: 2,
  kind: 'RECORD',
  visitId: 'v',
  visitVersion: 7,
  status: 'ASSIGNED',
  patientCode: 'BN-01',
  patientName: 'Bệnh nhân thử',
  services: [],
  measured: true,
  reminder: false,
  next: 'Đối chiếu hồ sơ'
}
const data: Detail = {
  visitId: 'v',
  visitVersion: 7,
  examVersion: 1,
  deskId: null,
  state: 'COMPLETED',
  decision: 'Kết thúc theo sổ',
  completed: 1,
  total: 10,
  sessionVersion: 2,
  sessionStatus: 'COMPLETED',
  cleanAfter: null,
  epoch: 'ep',
  configVersion: 1,
  now: 69000,
  measured: true,
  canMeasure: false,
  position: 'RECORDS',
  actions: null,
  courseId: 'c',
  recordId: 'r',
  recordVersion: 2,
  mayCompleteRecord: true,
  mayRecordDischarge: false,
  verified: false
}
const query = { id: 'q', reason: 'Thiếu thông tin', reply: null }
it('ẩn việc giao nhận nếu phiên bản, lượt, phân công hoặc vị trí khác với hàng chờ', () => {
  const props = {
    jobs: [item],
    selected: item.visitId,
    target: item,
    viewer: 'test',
    csrfToken: 'test',
    busy: false,
    detailError: false,
    control: { busy: false, refresh: vi.fn(), send: vi.fn() },
    draft: vi.fn(),
    pick: vi.fn()
  }
  const page = (changes: Partial<Detail>) => (
    <MedicalRecords {...props} source={{ ...data, deliveryOnly: true, ...changes }} />
  )
  const delivery = () => screen.queryByRole('region', { name: 'Chuyển dữ liệu' })
  const { rerender } = render(page({}))
  for (const changed of [
    { visitId: 'other' },
    { visitVersion: 8 },
    { recordId: 'other' },
    { recordVersion: 3 },
    { position: 'DOCTOR' }
  ]) {
    expect(delivery()).not.toBeNull()
    rerender(page(changed))
    expect(delivery()).toBeNull()
    rerender(page({}))
  }
})

const action = (name: string) => screen.queryByRole('button', { name })
function view(changes: Partial<Detail>, send = vi.fn()) {
  return (
    <CourseRecord
      data={{ ...data, ...changes }}
      job={item}
      viewer='test'
      draft={vi.fn()}
      control={{ busy: false, refresh: vi.fn(), send }}
    />
  )
}

it('Giữ đúng quyền và đúng phân công khi có người thay, thiếu căn cứ hoặc đang chờ trả lời', () => {
  const { rerender } = render(view({ actions: ['READ_DETAIL'] }))
  for (const changes of [
    { recordId: 'other' },
    { recordVersion: 3 },
    { decision: null },
    { query },
    { mayCompleteRecord: false },
    { actions: ['READ_DETAIL'] }
  ]) {
    rerender(view(changes))
    for (const name of ['Yêu cầu bổ sung', 'Hoàn thiện hồ sơ', 'Hoàn thiện và ghi ra viện', 'Ghi nhận ra viện'])
      expect(action(name)).toBeNull()
  }
  rerender(view({ verified: true }))
  expect(action('Ghi nhận ra viện')).toBeNull()
  rerender(view({ verified: true, mayRecordDischarge: true, actions: ['READ_DETAIL', 'COMPLETE_RECORD'] }))
  expect(action('Ghi nhận ra viện')).toBeNull()
  rerender(view({ verified: true, mayRecordDischarge: true, actions: ['READ_DETAIL', 'DISCHARGE'] }))
  expect(action('Ghi nhận ra viện')).not.toBeNull()
  expect(action('Hoàn thiện hồ sơ')).toBeNull()
})

it('Bàn giao ngắn chỉ mở xác nhận, thu quyền bỏ người nhận và hủy xác nhận cũ', async () => {
  const fetch = vi.spyOn(medicalRecordApi, 'getTransferTargets').mockResolvedValue([{ id: 'to', name: 'Hồ sơ B' }])
  try {
    const send = vi.fn()
    const { rerender } = render(view({}, send))
    fireEvent.click(action('Bàn giao hồ sơ')!)
    fireEvent.click(await screen.findByRole('button', { name: 'Hồ sơ B' }))
    expect(screen.getByRole('alertdialog').textContent).toContain('BN-01')
    expect(send).not.toHaveBeenCalled()
    rerender(view({ actions: ['READ_DETAIL', 'COMPLETE_RECORD'] }, send))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(action('Bàn giao hồ sơ')).toBeNull()
    expect(fetch.mock.calls[0]![1].aborted).toBe(true)
    expect(send).not.toHaveBeenCalled()
  } finally {
    fetch.mockRestore()
  }
})

it('Nhiều người nhận vẫn dùng bộ tìm và chỉ ghi đúng ID khi xác nhận', async () => {
  const targets = Array.from({ length: 5 }, (_, i) => ({ id: 'u' + i, name: 'Hồ sơ ' + i }))
  const fetch = vi.spyOn(medicalRecordApi, 'getTransferTargets').mockResolvedValue(targets)
  try {
    const send = vi.fn()
    render(view({}, send))
    fireEvent.click(action('Bàn giao hồ sơ')!)
    const picker = await screen.findByLabelText('Người nhận bàn giao')
    expect(picker.hasAttribute('data-search-select')).toBe(true)
    expect((action('Chuyển hồ sơ') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(picker, { target: { value: 'u3' } })
    fireEvent.click(action('Chuyển hồ sơ')!)
    expect(screen.getByRole('alertdialog').textContent).toContain('Hồ sơ 3')
    expect(send).not.toHaveBeenCalled()
    fireEvent.click(action('Xác nhận bàn giao')!)
    expect(send).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      { action: 'TRANSFER_RECORD', visitId: 'v', visitVersion: 7, current: { id: 'r', version: 2 }, recipientId: 'u3' },
      expect.any(String)
    )
  } finally {
    fetch.mockRestore()
  }
})

it('Xác nhận đúng phiên bản trả lời, không tự ghi ra viện kể cả khi có cả hai quyền', () => {
  const send = vi.fn()
  render(view({ query: { ...query, reply: 'Đã bổ sung' }, mayRecordDischarge: true }, send))
  expect(action('Hoàn thiện và ghi ra viện')).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Chỉ hoàn thiện' }))
  expect(send).not.toHaveBeenCalled()
  const dialog = screen.getByRole('alertdialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Xác nhận hoàn thiện' }))
  expect(send).toHaveBeenCalledTimes(1)
  const command = send.mock.calls[0]![1]
  expect(command).toEqual({
    action: 'COMPLETE_RECORD',
    courseId: 'c',
    visitId: 'v',
    visitVersion: 7,
    recordId: 'r',
    recordVersion: 2,
    queryId: 'q',
    confirmed: true
  })
  expect(coursePath(command)).toBe('courses/c/issues/q/verify')
  expect(coursePath({ ...command, queryId: undefined })).toBe('courses/c/complete-record')
})

it('Từ chối lý do trắng, xác nhận và gửi duy nhất nội dung đã cắt khoảng trắng', () => {
  const send = vi.fn()
  render(view({}, send))
  fireEvent.click(screen.getByRole('button', { name: 'Yêu cầu bổ sung' }))
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: '   ' } })
  expect(action('Gửi yêu cầu')?.hasAttribute('disabled')).toBe(true)
  fireEvent.change(input, { target: { value: '  Đối chiếu sổ  ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }))
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Gửi yêu cầu' }))
  expect(send).toHaveBeenCalledTimes(1)
  expect(send.mock.calls[0]![1]).toEqual({
    action: 'REQUEST_DETAIL',
    reason: 'Đối chiếu sổ',
    visitId: 'v',
    visitVersion: 7,
    courseId: 'c',
    recordId: 'r',
    recordVersion: 2
  })
})

it('Bàn khám yêu cầu cả quyền kết thúc và hành động bổ sung, giữ việc duyệt chạy lại độc lập', () => {
  const doctor = { ...data, position: 'DOCTOR', mayCloseCourse: true, actions: ['CLOSE_COURSE'] }
  expect(doctorTask(doctor, 'DETAIL_REQUESTED')).toBeNull()
  expect(doctorTask({ ...doctor, actions: null, mayCloseCourse: false }, 'COMPLETED')).toBeNull()
  expect(doctorTask({ ...doctor, actions: ['CLOSE_COURSE', 'SUBMIT_DETAIL'] }, 'DETAIL_REQUESTED')?.kind).toBe('RECORD')
  expect(doctorTask({ ...doctor, mayCloseCourse: false }, 'PAUSED')?.kind).toBe('PHASE')
})

it('Giữ trao đổi cũ ở phần thu gọn và chỉ xác nhận câu trả lời mới nhất', () => {
  const send = vi.fn()
  const earlier = [{ id: 'old', reason: 'Lý do cũ', reply: 'Trả lời cũ', requestedAt: 1000, repliedAt: 2000 }]
  render(view({ query: { ...query, reply: 'Trả lời mới' }, earlier }, send))
  const older = screen.getByText('Trả lời cũ').closest('details')
  expect(older?.open).toBe(false)
  expect(screen.getByText('Trả lời mới').closest('details')).toBeNull()
  fireEvent.click(screen.getByText('Trao đổi trước đó (1)'))
  expect(older?.open).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Hoàn thiện hồ sơ' }))
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xác nhận hoàn thiện' }))
  expect(send.mock.calls[0]![1].queryId).toBe(query.id)
})

it('Lọc hồ sơ được giao theo trạng thái và tên không dấu, gửi đúng lượt được chọn', () => {
  const pick = vi.fn()
  const submitted = {
    ...item,
    id: 'r2',
    visitId: 'v2',
    patientName: 'Nguyễn Thị An',
    patientCode: 'BN-02',
    next: 'Cần kiểm lại giấy'
  }
  render(<RecordQueue jobs={[item, submitted]} selected='v' busy={false} pick={pick} />)
  fireEvent.change(screen.getByLabelText('Tìm hồ sơ'), { target: { value: 'nguyen thi' } })
  expect(screen.queryByRole('button', { name: /BN-01/ })).toBeNull()
  expect(screen.getByText('Hồ sơ đang mở nằm ngoài bộ lọc.')).toBeTruthy()
  expect(screen.getByRole('status').textContent).toBe('1 trong 2 hồ sơ')
  fireEvent.change(screen.getByLabelText('Trạng thái hồ sơ'), { target: { value: 'discharge' } })
  expect(screen.getByText('Không tìm thấy hồ sơ')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }))
  fireEvent.click(screen.getByRole('button', { name: /BN-02/ }))
  expect(pick).toHaveBeenCalledWith('v2')
})

it('So sánh đúng trường giấy thay đổi và giữ quyền kiểm sau ra viện', () => {
  const before = {
    outcome: 'EARLY_STOP' as const,
    decision: 'Căn cứ cũ',
    destination: null,
    signer: 'Bác sĩ A',
    signedOn: '2026-12-25'
  }
  const closure: ClosureDocument = {
    ...before,
    source: 'SIGNED_PAPER',
    revision: 2,
    signedBy: 'doctor-a',
    recordedAt: 1000,
    recorder: 'Điều phối A',
    decision: 'Căn cứ đã sửa',
    correctionReason: 'Đối chiếu lại giấy',
    requestReason: null,
    reviewedAt: null,
    previous: before
  }
  const send = vi.fn()
  render(view({ closure, completed: 6, total: 15, verified: true, discharged: true, mayRecordDischarge: true }, send))
  const table = screen.getByRole('table', { name: 'So sánh đính chính' })
  expect(within(table).getByText('Căn cứ cũ')).toBeTruthy()
  expect(within(table).getByText('Căn cứ đã sửa')).toBeTruthy()
  expect(within(table).queryByText('Bác sĩ A')).toBeNull()
  expect(screen.getByText('Đã kết thúc sớm')).toBeTruthy()
  expect(screen.getByText('6 / 15 buổi')).toBeTruthy()
  expect(screen.queryByRole('progressbar')).toBeNull()
  fireEvent.click(screen.getByRole('checkbox', { name: 'Chỉ hiện thay đổi' }))
  expect(within(table).getAllByText('Bác sĩ A')).toHaveLength(2)
  expect(action('Ghi nhận ra viện')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Xác nhận bản sửa' }))
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xác nhận đã kiểm' }))
  expect(send.mock.calls[0]![1]).toMatchObject({ action: 'REVIEW_CLOSURE_PAPER', revision: 2, recordVersion: 2 })
})

it('Khi mất quyền trả giấy, không dùng nội dung nháp để gửi yêu cầu bổ sung khác', () => {
  const closure: ClosureDocument = {
    source: 'SIGNED_PAPER',
    revision: 1,
    signedBy: 'doctor',
    signer: 'Bác sĩ thử',
    signedOn: '2026-12-25',
    outcome: 'EARLY_STOP',
    decision: 'Đã đối chiếu',
    destination: null,
    recordedAt: 1000,
    recorder: 'Điều phối thử',
    correctionReason: null,
    requestReason: null,
    reviewedAt: null
  }
  const send = vi.fn()
  const { rerender } = render(view({ closure }, send))
  fireEvent.click(screen.getByRole('button', { name: 'Yêu cầu sửa' }))
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Nội dung trên giấy' } })
  rerender(view({ closure, actions: ['REQUEST_DETAIL'] }, send))
  expect(action('Gửi yêu cầu')).toBeNull()
  expect(action('Yêu cầu sửa')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Yêu cầu bổ sung' }))
  expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('')
  expect(send).not.toHaveBeenCalled()
})

it('Chỉ hiển thị tiến độ có căn cứ và giữ nguyên số buổi vượt kế hoạch', () => {
  const { rerender } = render(view({ completed: 11, total: 10, decision: null }))
  expect(screen.getByRole('progressbar').getAttribute('aria-valuetext')).toBe('11 / 10 buổi')
  rerender(view({ completed: 11, total: 10 }))
  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(screen.getByText('11 / 10 buổi')).toBeTruthy()
  rerender(view({ total: null, closure: null }))
  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(screen.queryByRole('table')).toBeNull()
  expect(screen.queryByText('Lịch sử hồ sơ')).toBeNull()
})

it('7.17 Chặn xác nhận sớm khi đợt còn việc mở, giữ quyền trả bổ sung', () => {
  const { rerender } = render(view({ workOpen: true, mayRecordDischarge: true }))
  expect(screen.getByText(/Còn việc chưa hoàn tất/)).toBeTruthy()
  expect(action('Yêu cầu bổ sung')).not.toBeNull()
  expect(action('Chỉ hoàn thiện')).toBeNull()
  expect(action('Hoàn thiện và ghi ra viện')).toBeNull()
  rerender(view({ workOpen: true, verified: true, mayRecordDischarge: true }))
  expect(action('Ghi nhận ra viện')).toBeNull()
  rerender(view({ workOpen: false, verified: true, mayRecordDischarge: true }))
  expect(action('Ghi nhận ra viện')).not.toBeNull()
})

it('7.19 Phân biệt hai thay đổi cùng giây, giữ nhắc xuất và yêu cầu đúng quyền kiểm', () => {
  const previous = { employee: 'KTV thử', start: 51000, end: 56000 }
  const review = {
    id: 'change1',
    procedure: 'Thủ thuật thử',
    actor: 'Người sửa',
    reason: 'Đối chiếu sổ',
    evidence: 'Phiếu gốc',
    previous,
    corrected: { ...previous, end: 56001 },
    reviewedAt: null,
    reviewer: null,
    at: 75000,
    dates: ['2026-12-17', '2026-12-18']
  }
  const recordHistory = {
    verifiedAt: 60000,
    verifiedBy: 'Người kiểm',
    dischargedAt: null,
    dischargedBy: null,
    paperChecks: [],
    reviews: [review]
  }
  const info = { verified: true, mayRecordDischarge: true, recordHistory }
  const submit = 'Đã đối chiếu thủ thuật'
  const send = vi.fn()
  const { rerender } = render(view({ ...info, actions: ['READ_DETAIL', 'DISCHARGE'] }, send))
  expect(action('Ghi nhận ra viện')).toBeNull()
  expect(action(submit)).toBeNull()
  expect(screen.getByText(/Cần người có quyền hoàn thiện/)).toBeTruthy()
  rerender(view({ ...info, actions: ['COMPLETE_RECORD'] }, send))
  expect(action(submit)).toBeNull()
  rerender(view({ ...info, actions: ['READ_DETAIL', 'COMPLETE_RECORD'] }, send))
  const table = screen.getByRole('table', { name: 'Đối chiếu thực hiện' })
  expect(within(table).getByText(/\.001$/)).toBeTruthy()
  expect(within(table).queryByText('KTV thử')).toBeNull()
  expect(screen.getByText(/17\/12\/2026, 18\/12\/2026/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: submit }))
  expect(send).not.toHaveBeenCalled()
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xác nhận đã kiểm' }))
  expect(send.mock.calls[0]![1]).toEqual({
    action: 'REVIEW_EXECUTION',
    visitId: 'v',
    visitVersion: 7,
    courseId: 'c',
    recordId: 'r',
    recordVersion: 2,
    reviewId: 'change1',
    confirmed: true
  })
  expect(coursePath(send.mock.calls[0]![1])).toBe('courses/c/review-execution')
  rerender(
    view({
      ...info,
      recordHistory: { ...recordHistory, reviews: [{ ...review, reviewedAt: 76000, reviewer: 'Hồ sơ A' }] }
    })
  )
  expect(action(submit)).toBeNull()
  expect(action('Ghi nhận ra viện')).not.toBeNull()
})
