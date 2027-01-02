// @vitest-environment jsdom
import './native-dialog'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router'
import { Discharges } from '../../src/frontend/src/features/reports/Discharges'
import ServiceValues from '../../src/frontend/src/pages/ServiceValues'
import { reportActivity } from '../../src/frontend/src/apis/session.api'
import type { Session } from '../../src/frontend/src/types/session.type'
import { ApiError, request } from '../../src/frontend/src/utils/http'

vi.mock('../../src/frontend/src/utils/http', async (original) => ({
  ...(await original<{ ApiError: typeof ApiError }>()),
  request: vi.fn()
}))

const user: Session = {
  id: 'viewer',
  roles: ['owner'],
  csrfToken: 'sample',
  expires: 0,
  idleUntil: 0,
  requiresPasswordChange: false
}
const read = vi.mocked(request)
afterEach(() => {
  cleanup()
  read.mockReset()
})

it.each([
  ['đợt', 'other', 'A', 'A'],
  ['mã bệnh nhân', 'one', 'B', 'A'],
  ['người thực hiện thủ thuật cho bệnh nhân khác', 'one', 'A', 'B']
])('ẩn toàn bộ chi tiết ra viện khi không khớp %s', async (_, courseId, patientCode, executionCode) => {
  const row = {
    courseId: 'one',
    patientCode: 'A',
    patientName: 'Hồ sơ thử',
    admitted: '2026-12-01',
    checked: '2026-12-10',
    secondary: []
  }
  read.mockResolvedValueOnce({ rows: [row], more: false }).mockResolvedValueOnce({
    course: { ...row, courseId, patientCode, patientName: 'Không được hiển thị' },
    executions: [{ patientCode: executionCode }]
  })
  render(
    <MemoryRouter>
      <Routes>
        <Route element={<Outlet context={user} />}>
          <Route index element={<Discharges revision={1} save={vi.fn()} />} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
  fireEvent.click(await screen.findByRole('button', { name: row.patientName }))
  expect((await screen.findByRole('alert')).textContent).toContain('Đợt không khớp danh sách')
  expect(screen.queryByText(/Không được hiển thị/)).toBeNull()
})

it('shares overlapping activity calls only within the same session', async () => {
  read.mockResolvedValue(user)
  const first = reportActivity(user)
  expect(reportActivity({ ...user })).toBe(first)
  const next = reportActivity({ ...user, csrfToken: 'rotated' })
  expect(next).not.toBe(first)
  expect(read).toHaveBeenCalledTimes(2)
  await Promise.all([first, next])
  await reportActivity(user)
  expect(read).toHaveBeenCalledTimes(3)
})

function emptyReport(from: string, to: string) {
  const totals = { knownVnd: '0', priced: 0, count: 0, missing: 0 }
  return {
    snapshotId: 'test',
    pending: [],
    report: { from, to, details: [], changes: [], totals, byKind: { MACHINE: totals } }
  }
}

it('hides values for a different period and prevents exporting them', async () => {
  read.mockResolvedValueOnce(emptyReport('2001-01-01', '2001-01-31'))
  render(<ServiceValues user={user} />)
  expect((await screen.findByRole('alert')).textContent).toContain('Dữ liệu đã thay đổi')
  expect(screen.queryByRole('button', { name: 'Tổng quan' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Tải Excel' }).hasAttribute('disabled')).toBe(true)
})

it('keeps the last period inert while reading, aborts obsolete reads and clears on denial', async () => {
  const waiting = Promise.withResolvers<unknown>()
  const denied = Promise.withResolvers<unknown>()
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(Date.now())
  read
    .mockResolvedValueOnce(emptyReport(today.slice(0, 8) + '01', today))
    .mockReturnValueOnce(waiting.promise)
    .mockReturnValueOnce(denied.promise)
  const { container } = render(<ServiceValues user={user} />)
  const results = await screen.findByRole('button', { name: 'Tổng quan' })
  const apply = screen.getByRole('button', { name: 'Xem kỳ' })
  const excel = screen.getByRole('button', { name: 'Tải Excel' })
  fireEvent.click(results)
  fireEvent.click(apply)
  expect(read).toHaveBeenCalledTimes(1)
  const field = container.querySelector('form input[type="text"]')!
  fireEvent.change(field, { target: { value: '01/01/2020' } })
  fireEvent.click(apply)
  expect(results.closest('[inert][aria-busy="true"]')).toBeTruthy()
  expect(container.querySelector('[data-skeleton]')).toBeNull()
  expect(excel.hasAttribute('disabled')).toBe(true)
  const signal = read.mock.calls[1]?.[1]?.signal
  fireEvent.click(screen.getByRole('button', { name: 'Hôm nay' }))
  expect(signal?.aborted).toBe(true)
  await act(async () => waiting.resolve(emptyReport('2020-01-01', today)))
  expect(results.closest('[inert]')).toBeTruthy()
  await act(async () => denied.reject(new ApiError(403, 'FORBIDDEN')))
  expect(screen.getByRole('alert').textContent).toContain('không có quyền')
  expect(results.isConnected).toBe(false)
  expect(excel.hasAttribute('disabled')).toBe(true)
})
