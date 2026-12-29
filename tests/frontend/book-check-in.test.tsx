// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import BookCheckIn from '../../src/frontend/src/components/BookCheckIn'
import { deskPost } from '../../src/frontend/src/apis/clinical.api'
import {
  arrivalCommand,
  canCompareBook,
  type DeskState,
  type Person
} from '../../src/frontend/src/features/intake/web-desk'

vi.mock('../../src/frontend/src/apis/clinical.api', () => ({ deskPost: vi.fn() }))
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

const patient: Person = {
  id: 'p',
  internalCode: 'TEST-01',
  displayName: 'Người thử',
  version: 4,
  active: true,
  needsBirthYear: true,
  course: { id: 'c', version: 3, status: 'ACTIVE' }
}
const state: DeskState = {
  windowKey: 'morning',
  now: 1,
  epoch: 'e',
  configVersion: 2,
  position: 'RECEPTION',
  actions: ['CHECK_IN', 'REUSE_ORDER', 'READ_DETAIL', 'LOOKUP'],
  canMeasure: false,
  accepting: true
}
const user = { id: 'nurse', roles: [], csrfToken: '', expires: 4, idleUntil: 2, requiresPasswordChange: false }
const props = () => ({ user, person: patient, close: vi.fn(), accept: vi.fn(), viewVisit: vi.fn(), review: vi.fn() })

it('Chỉ mở đối chiếu khi có đủ quyền, hồ sơ, đợt và ca còn nhận', () => {
  const allowed = () => true
  expect(canCompareBook(patient, state, allowed)).toBe(true)
  for (const action of state.actions!) expect(canCompareBook(patient, state, (name) => name !== action)).toBe(false)
  for (const row of [
    { ...patient, active: false },
    { ...patient, currentVisit: { id: 'v', status: 'QUEUED_FOR_BED' } },
    { ...patient, course: null },
    { ...patient, course: { ...patient.course!, status: 'CLOSED' } }
  ])
    expect(canCompareBook(row, state, allowed)).toBe(false)
  expect(canCompareBook(patient, { ...state, accepting: false }, allowed)).toBe(false)
  expect(canCompareBook(patient, { ...state, windowKey: null }, allowed)).toBe(false)
  expect(arrivalCommand(patient, state)).toEqual({
    action: 'CHECK_IN',
    present: true,
    patientId: 'p',
    patientVersion: 4,
    courseId: 'c',
    courseVersion: 3,
    windowKey: 'morning'
  })
})

it('Đọc đúng phiên bản, không xác nhận hộ, giữ thứ tự và số buổi thực tế', async () => {
  const data = {
    status: 'COMPARE_BOOK',
    services: ['Mục B', 'Mục A'],
    total: 5,
    completed: 6,
    sourceOrderId: 'o',
    sourceVersion: 9
  }
  vi.mocked(deskPost).mockResolvedValue(data)
  const handlers = props()
  render(<BookCheckIn {...handlers} />)
  expect((await screen.findAllByRole('listitem')).map((row) => row.textContent)).toEqual(data.services)
  expect(screen.getByText(/Chưa rõ năm sinh/)).toBeTruthy()
  expect(screen.getByText(/6\/5 buổi/)).toBeTruthy()
  expect(deskPost).toHaveBeenCalledWith(
    user,
    'patients/book-preview',
    { patientId: 'p', patientVersion: 4, courseId: 'c', courseVersion: 3 },
    undefined,
    expect.any(AbortSignal)
  )
  expect(handlers.accept).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Tiếp nhận theo sổ' }))
  expect(handlers.accept).toHaveBeenCalledWith(data)
  expect(handlers.accept).toHaveBeenCalledTimes(1)
})

it('Có lượt ở trạm khác thì chỉ mở lượt đó', async () => {
  vi.mocked(deskPost).mockResolvedValue({ status: 'ACTIVE_VISIT', visitId: 'opened' })
  const handlers = props()
  render(<BookCheckIn {...handlers} />)
  await waitFor(() => expect(handlers.viewVisit).toHaveBeenCalledWith('opened'))
  expect(screen.queryByText('Tiếp nhận theo sổ')).toBeNull()
  expect(handlers.accept).not.toHaveBeenCalled()
})

it('Rà lại chỉ định phải quay về hồ sơ, không tạo lượt hay áp dụng sổ cũ', async () => {
  vi.mocked(deskPost).mockResolvedValue({ status: 'RECHECK_REQUIRED' })
  const handlers = props()
  render(<BookCheckIn {...handlers} />)
  fireEvent.click(await screen.findByText('Xem hồ sơ'))
  expect(handlers.review).toHaveBeenCalledOnce()
  expect(screen.queryByText('Tiếp nhận theo sổ')).toBeNull()
  expect(handlers.accept).not.toHaveBeenCalled()
})

it('Đóng đối chiếu khi chưa có phản hồi hủy đọc và bỏ kết quả đến muộn', async () => {
  let resolve!: (value: unknown) => void
  vi.mocked(deskPost).mockReturnValue(
    new Promise((done) => {
      resolve = done
    })
  )
  const handlers = props()
  const { unmount } = render(<BookCheckIn {...handlers} />)
  const signal = vi.mocked(deskPost).mock.calls[0]![4]
  unmount()
  expect(signal?.aborted).toBe(true)
  await act(async () => resolve({ status: 'ACTIVE_VISIT', visitId: 'old' }))
  expect(handlers.viewVisit).not.toHaveBeenCalled()
  expect(handlers.accept).not.toHaveBeenCalled()
})
