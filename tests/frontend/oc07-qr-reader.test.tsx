// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import PatientQrReader from '../../src/frontend/src/components/PatientQrReader'
import * as api from '../../src/frontend/src/apis/patientIdentity.api'
import type { Review } from '../../src/frontend/src/types/patientIdentity.type'

const first = '000000000737||Lê Minh An|29022000|Nữ|Mẫu thử|02022023'
const second = '000000000736||Trần An Bình|19031986|Nam|Mẫu thử|02022023'
const review: Review = { items: [], cursor: null, proof: null }

function reader() {
  const finish = vi.fn()
  const manual = vi.fn()
  const findPatient = vi.fn()
  const user = { id: 'desk', roles: [], csrfToken: 'test', expires: 1, idleUntil: 1, requiresPasswordChange: false }
  const { unmount } = render(
    <PatientQrReader
      user={user}
      today='2027-01-01'
      version={1}
      finish={finish}
      close={vi.fn()}
      manual={manual}
      findPatient={findPatient}
    />
  )
  const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Đầu đọc QR' })
  function submit(raw: string) {
    fireEvent.change(input, { target: { value: raw } })
    fireEvent.submit(input.form!)
  }
  return { finish, manual, findPatient, input, submit, unmount }
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('Xóa mã đang đọc dở khi ẩn trang, vẫn cho nhập tay và không gửi mã thiếu', () => {
  const read = vi.spyOn(api, 'reviewScan')
  const { input, manual } = reader()
  fireEvent.change(input, { target: { value: first.slice(0, 20) } })
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  fireEvent(document, new Event('visibilitychange'))
  expect(input.value).toBe('')
  fireEvent.click(screen.getByText('Nhập tay'))
  expect(manual).toHaveBeenCalledOnce()
  expect(read).not.toHaveBeenCalled()
})

it.each(['offline', 'visibilitychange'])('Chặn kết quả QR đến muộn sau %s khi đã quét người khác', async (event) => {
  const previous = Promise.withResolvers<Review>()
  const next = Promise.withResolvers<Review>()
  const read = vi.spyOn(api, 'reviewScan').mockReturnValueOnce(previous.promise).mockReturnValueOnce(next.promise)
  const { input, submit, finish } = reader()
  submit(first)
  fireEvent.submit(input.form!)
  expect(read).toHaveBeenCalledOnce()
  expect(input.value).toBe('')
  if (event === 'offline') {
    fireEvent(window, new Event('offline'))
    fireEvent(window, new Event('online'))
  } else {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event(event))
    hidden.mockReturnValue(false)
    fireEvent(document, new Event(event))
  }
  expect(read.mock.calls[0]![3].aborted).toBe(true)
  expect(input.readOnly).toBe(false)
  submit(second)
  await act(async () => previous.resolve(review))
  expect(finish).not.toHaveBeenCalled()
  expect(input.readOnly).toBe(true)
  await act(async () => next.resolve(review))
  expect(finish).toHaveBeenCalledOnce()
  expect(finish).toHaveBeenCalledWith({
    fields: { nationalId: '000000000736', displayName: 'Trần An Bình', birthDate: '1986-03-19' },
    review
  })
})

it.each(['Tìm hồ sơ', 'Nhập tay', 'Hủy'])('Rời đầu đọc qua %s hủy ngay yêu cầu trước khi tháo hộp', async (action) => {
  const pending = Promise.withResolvers<Review>()
  const read = vi.spyOn(api, 'reviewScan').mockReturnValue(pending.promise)
  const { submit, input, finish, manual, findPatient } = reader()
  submit(first)
  fireEvent.click(screen.getByRole('button', { name: action }))
  expect(input.value).toBe('')
  expect(read.mock.calls[0]![3].aborted).toBe(true)
  expect(findPatient).toHaveBeenCalledTimes(action === 'Tìm hồ sơ' ? 1 : 0)
  expect(manual).toHaveBeenCalledTimes(action === 'Nhập tay' ? 1 : 0)
  await act(async () => pending.resolve(review))
  expect(finish).not.toHaveBeenCalled()
})

it('Đóng đầu đọc khi còn chờ kết quả không mở lại nháp', async () => {
  const pending = Promise.withResolvers<Review>()
  const read = vi.spyOn(api, 'reviewScan').mockReturnValue(pending.promise)
  const { submit, finish, unmount } = reader()
  submit(first)
  unmount()
  expect(read.mock.calls[0]![3].aborted).toBe(true)
  await act(async () => pending.resolve(review))
  expect(finish).not.toHaveBeenCalled()
})
