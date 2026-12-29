// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import AssignedQueue from '../../src/frontend/src/components/AssignedQueue'
import type { Job } from '../../src/frontend/src/features/clinical/types'
import { navigateResults } from '../../src/frontend/src/utils/navigateResults'

afterEach(cleanup)
const one: Job = {
  id: 'a',
  visitId: 'v1',
  visitVersion: 1,
  version: 1,
  status: 'IN_PROGRESS',
  kind: 'PHASE',
  patientCode: 'BN-01',
  patientName: 'Đỗ An',
  services: [],
  measured: true,
  reminder: true,
  next: 'Đang làm'
}
const two: Job = { ...one, id: 'b', visitId: 'v2', patientCode: 'BN-02' }
const enter = (element: HTMLElement) => fireEvent.keyDown(element, { key: 'Enter' })

it.each([true, false])('Tìm không dấu ở danh sách được giao, không chọn nhầm người trùng tên · doctor=%s', (doctor) => {
  const pick = vi.fn()
  render(<AssignedQueue jobs={[one, two]} target={one} busy={false} doctor={doctor} pick={pick} />)
  const input = screen.getByRole('searchbox')
  fireEvent.change(input, { target: { value: 'do an' } })
  enter(input)
  const [a, b] = screen.getAllByRole('button')
  expect(a?.getAttribute('aria-current')).toBe('true')
  fireEvent.keyDown(input, { key: 'ArrowDown' })
  expect(document.activeElement).toBe(a)
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
  expect(document.activeElement).toBe(b)
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
  expect(document.activeElement).toBe(input)
  expect(pick).not.toHaveBeenCalled()
  fireEvent.change(input, { target: { value: 'bn-02' } })
  enter(input)
  expect(pick.mock.calls).toEqual([['v2']])
})

it('Đang ghi, vừa mất lượt, hoặc hết quyền thì không mở lại kết quả cũ', () => {
  const pick = vi.fn()
  const panel = (jobs: Job[], busy: boolean) => (
    <AssignedQueue jobs={jobs} target={undefined} busy={busy} doctor={false} pick={pick} />
  )
  const { rerender } = render(panel([one, two], true))
  const input = screen.getByRole('searchbox')
  fireEvent.change(input, { target: { value: 'BN-02' } })
  enter(input)
  rerender(panel([one], false))
  enter(input)
  expect(screen.queryByText('BN-02')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }))
  expect(screen.getByText('BN-01')).toBeTruthy()
  rerender(panel([], false))
  expect(screen.queryByText('BN-01')).toBeNull()
  expect(pick).not.toHaveBeenCalled()
})

it('Enter chỉ đi tới nút xem, bỏ qua ô khác, trang cuối, IME, giữ phím và phím tắt hệ thống', () => {
  const open = vi.fn(),
    save = vi.fn()
  const renderPage = (complete: boolean) => (
    <section onKeyDown={(e) => navigateResults(e, complete)}>
      <input type='search' data-lookup />
      <input aria-label='Khác' defaultValue='BN' />
      <button onClick={save}>Lưu</button>
      <button data-open-result onClick={open}>
        Xem
      </button>
    </section>
  )
  const { rerender } = render(renderPage(false))
  const input = screen.getByRole('searchbox')
  fireEvent.change(input, { target: { value: 'BN' } })
  enter(input)
  rerender(renderPage(true))
  enter(screen.getByLabelText('Khác'))
  for (const mod of [
    { keyCode: 229 },
    { isComposing: true },
    { repeat: true },
    { ctrlKey: true },
    { altKey: true },
    { metaKey: true },
    { shiftKey: true }
  ]) {
    fireEvent.keyDown(input, { key: 'Enter', ...mod })
  }
  expect(open).not.toHaveBeenCalled()
  enter(input)
  fireEvent.change(input, { target: { value: '   ' } })
  enter(input)
  expect(open).toHaveBeenCalledTimes(1)
  expect(save).not.toHaveBeenCalled()
})
