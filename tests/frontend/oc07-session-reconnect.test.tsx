// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { Guard } from '../../src/frontend/src/features/account/Session'
import { request } from '../../src/frontend/src/features/resources/api'
import type { Session } from '../../src/frontend/src/features/resources/resources'

vi.mock(import('../../src/frontend/src/features/resources/api'), async (original) => ({
  ...(await original()),
  request: vi.fn()
}))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

async function openStation() {
  vi.stubEnv('MODE', 'web')
  vi.useFakeTimers()
  const user: Session = {
    id: 'first',
    roles: ['TECHNICIAN'],
    position: 'TECHNICIAN',
    csrfToken: 'first-test',
    expires: Date.now() + 60000,
    idleUntil: Date.now() + 3000,
    requiresPasswordChange: false
  }
  const read = vi.mocked(request).mockResolvedValue(user)
  await act(async () => {
    render(
      <MemoryRouter initialEntries={['/worklist']}>
        <Routes>
          <Route element={<Guard />}>
            <Route path='/worklist' element={<p>Việc được giao</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )
  })
  expect(screen.getByText('Việc được giao')).toBeTruthy()
  return { read, user }
}

it('LAN-04-S3 · nối mạng ngay trong cùng lượt sự kiện vẫn kiểm phiên đúng một lần', async () => {
  const { read } = await openStation()
  await act(async () => {
    window.dispatchEvent(new Event('offline'))
    window.dispatchEvent(new Event('online'))
    window.dispatchEvent(new Event('online'))
  })
  expect(read.mock.calls).toEqual([['auth/me'], ['auth/me']])
  expect(screen.getByText('Việc được giao')).toBeTruthy()
})

it('LAN-03-S5 · phiên hết hạn khi đang ngoại tuyến không tự mở lại công việc', async () => {
  const { read } = await openStation()
  fireEvent(window, new Event('offline'))
  expect(screen.queryByText('Việc được giao')).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(3001))
  fireEvent(window, new Event('online'))
  expect(screen.getByText('Cần đăng nhập lại')).toBeTruthy()
  expect(read).toHaveBeenCalledTimes(1)
})

it('LAN-03-S5 · đổi người khi mất mạng thì từ chối khôi phục phiên cũ', async () => {
  const { read, user } = await openStation()
  fireEvent(window, new Event('offline'))
  read.mockResolvedValue({ ...user, id: 'second', csrfToken: 'second-test' })
  await act(async () => {
    window.dispatchEvent(new Event('online'))
  })
  expect(screen.getByText('Cần đăng nhập lại')).toBeTruthy()
  expect(screen.queryByText('Việc được giao')).toBeNull()
})
