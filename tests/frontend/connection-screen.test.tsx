// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from '../../src/frontend/src/app/App'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('shows local status only and preserves focus across a failed retry', async () => {
  const first = Promise.withResolvers<Response>()
  const retry = Promise.withResolvers<Response>()
  const fetcher = vi
    .fn()
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(retry.promise)
    .mockResolvedValueOnce(Response.json({ status: 'healthy' }))
  vi.stubGlobal('fetch', fetcher)
  render(<App />)
  const status = screen.getByRole('status')
  expect(status.textContent).toContain('Đang kết nối')
  expect(screen.queryByRole('button')).toBeNull()

  await act(async () => {
    first.reject(new Error('sensitive'))
  })
  expect(status.textContent).toContain('Chưa thể kết nối')
  expect(document.body.textContent).not.toContain('sensitive')
  const button = screen.getByRole('button', { name: 'Thử lại' })
  button.focus()
  fireEvent.click(button)
  expect(status.textContent).toContain('Đang kết nối lại')
  expect(button.getAttribute('aria-disabled')).toBe('true')
  fireEvent.click(button)
  expect(fetcher).toHaveBeenCalledTimes(2)

  await act(async () => {
    retry.resolve(new Response('sensitive', { status: 503 }))
  })
  expect(document.activeElement).toBe(button)
  expect(button.textContent).toBe('Thử lại')
  expect(document.body.textContent).not.toContain('sensitive')
  fireEvent.click(button)
  await screen.findByRole('heading', { name: 'Đã kết nối' })
  expect(screen.queryByRole('button')).toBeNull()
  expect(status.textContent).toContain('Dịch vụ trên máy đã phản hồi.')
  expect(fetcher).toHaveBeenCalledTimes(3)
})

it('waits for verified startup and only restarts the database retry budget on explicit request', async () => {
  const { MemoryRouter, Routes, Route } = await import('react-router')
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ status: 'healthy' }))
    .mockResolvedValueOnce(Response.json({ status: 'STARTING', retryAllowed: true }))
    .mockResolvedValueOnce(Response.json({ status: 'READY' }))
  vi.stubGlobal('fetch', fetcher)
  render(
    <MemoryRouter>
      <Routes>
        <Route path='/' element={<App enter />} />
        <Route path='/login' element={<p>Mở đăng nhập</p>} />
      </Routes>
    </MemoryRouter>
  )
  const retry = await screen.findByRole('button', { name: 'Thử lại' }, { timeout: 3000 })
  expect(screen.queryByText('Mở đăng nhập')).toBeNull()
  expect(fetcher).toHaveBeenCalledTimes(2)
  fireEvent.click(retry)
  await screen.findByText('Mở đăng nhập')
  expect(fetcher.mock.calls[2]![0]).toBe('/api/v1/system/startup?retry=manual')
})
