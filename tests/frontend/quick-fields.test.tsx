// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import SearchSelect from '../../src/frontend/src/components/SearchSelect'
import LocalDateField from '../../src/frontend/src/components/LocalDateField'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
function open() {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const field = screen.getByLabelText('Chọn người')
  fireEvent.click(field)
  const search = within(screen.getByRole('dialog')).getByRole('combobox')
  return { field, search }
}

it('Tìm không dấu, bỏ qua mục bị khóa, chỉ ghi một lần khi chọn', () => {
  const change = vi.fn(),
    submit = vi.fn()
  render(
    <form onSubmit={submit}>
      <SearchSelect aria-label='Chọn người' defaultValue='x' onChange={(e) => change(e.target.value)}>
        <option value='x'>An</option>
        <optgroup label='Tổ 1' disabled>
          <option value='y'>Đào</option>
        </optgroup>
        <option value='z'>Đào Thị Hà</option>
        <option value='a'>Đào Thị Vân</option>
      </SearchSelect>
    </form>
  )
  const { field, search } = open()
  fireEvent.change(search, { target: { value: 'dao' } })
  const dialog = within(screen.getByRole('dialog'))
  fireEvent.click(dialog.getByText('Đào'))
  expect(change).not.toHaveBeenCalled()
  fireEvent.keyDown(search, { key: 'ArrowDown' })
  fireEvent.keyDown(search, { key: 'Enter' })
  expect(change).toHaveBeenCalledExactlyOnceWith('a')
  expect(submit).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(field)
})

it('Không thay ID mất sau cập nhật bằng dòng đầu hoặc gửi nhầm người trong form', () => {
  const change = vi.fn()
  const view = (id: string, available: boolean) => (
    <form>
      <SearchSelect name='staff' aria-label='Chọn người' value={id} onChange={(e) => change(e.target.value)}>
        <option value='a'>An</option>
        {available && <option value='b'>Bình</option>}
      </SearchSelect>
    </form>
  )
  const { rerender } = render(view('b', true))
  const select = screen.getByLabelText<HTMLSelectElement>('Chọn người')
  expect(select.value).toBe('b')
  rerender(view('b', false))
  expect(select.selectedOptions[0]?.label).toBe('Cần chọn lại')
  expect(select.checkValidity()).toBe(false)
  expect(new FormData(select.form!).get('staff')).not.toBe('a')
  expect(change).not.toHaveBeenCalled()
  rerender(view('b', true))
  expect(select.value).toBe('b')
  expect(select.checkValidity()).toBe(true)
  rerender(view('b', false))
  const { search } = open()
  fireEvent.keyDown(search, { key: 'Enter' })
  expect(change).toHaveBeenCalledExactlyOnceWith('a')
  rerender(view('a', false))
  expect(select.checkValidity()).toBe(true)
  expect(new FormData(select.form!).get('staff')).toBe('a')
})

it('Không chọn khi rỗng, hủy hoặc nguồn đổi sau SSE', async () => {
  const change = vi.fn()
  const view = (name: string) => (
    <SearchSelect aria-label='Chọn người' onChange={change}>
      <option value='x'>Cũ</option>
      <option value='new'>{name}</option>
    </SearchSelect>
  )
  const { rerender } = render(view('Vy'))
  const { search, field } = open()
  fireEvent.change(search, { target: { value: 'khongco' } })
  fireEvent.keyDown(search, { key: 'Enter' })
  expect(screen.getByRole('status').textContent).toContain('Không tìm thấy')
  fireEvent.keyDown(search, { key: 'Escape' })
  expect(document.activeElement).toBe(field)
  fireEvent.keyDown(field, { key: 'v' })
  expect((screen.getByLabelText('Tìm trong danh sách') as HTMLInputElement).value).toBe('v')
  rerender(view('Khác'))
  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(change).not.toHaveBeenCalled()
})

it('Gõ ngày tháng Việt Nam, chọn từ lịch và giữ giờ địa phương chính xác tới giây', () => {
  function Example() {
    const [day, set] = useState('')
    return (
      <label>
        Ngày ký
        <LocalDateField required type='datetime-local' step='1' value={day} onValue={set} />
      </label>
    )
  }
  render(<Example />)
  const field = screen.getByLabelText('Ngày ký') as HTMLInputElement
  const native = screen.getByLabelText('Chọn từ lịch') as HTMLInputElement
  fireEvent.change(field, { target: { value: '31022026135022' } })
  fireEvent.blur(field)
  expect(field.checkValidity()).toBe(false)
  expect(native.value).toBe('')
  fireEvent.change(field, { target: { value: '05062026135022' } })
  expect(field.value).toBe('05/06/2026 13:50:22')
  expect(native.value.replace(/\.000$/, '')).toBe('2026-06-05T13:50:22')
  expect(field.checkValidity()).toBe(true)
  fireEvent.change(native, { target: { value: '2026-12-24T07:30' } })
  expect(field.value).toBe('24/12/2026 07:30')
})

it('Không mở lại danh sách cũ sau khi trường bị khóa và mở quyền lại', () => {
  const show = (disabled: boolean) => (
    <SearchSelect aria-label='Chọn người' disabled={disabled}>
      <option value='a'>A</option>
    </SearchSelect>
  )
  const { rerender } = render(show(false))
  open()
  rerender(show(true))
  rerender(show(false))
  expect(screen.queryByRole('dialog')).toBeNull()
})
