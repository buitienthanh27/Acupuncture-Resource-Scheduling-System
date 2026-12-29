// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { completeExit, dismissExit, exitResult } from '../../src/frontend/src/features/account/completion-exit'
import { CompletionExitStatus } from '../../src/frontend/src/features/clinical/CompletionExitStatus'
import type { Session } from '../../src/frontend/src/features/resources/resources'

vi.mock('../../src/frontend/src/features/account/completion-exit', () => ({
  exitKeys: () => ['same-attempt'],
  exitResult: vi.fn(),
  completeExit: vi.fn(),
  dismissExit: vi.fn()
}))
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

it('LAN-03-S4 đối chiếu trước và chỉ gửi lại cùng mã sau khi người ban đầu xác nhận', async () => {
  const original: Session = {
    id: 'original',
    position: 'TECHNICIAN',
    roles: ['TECHNICIAN'],
    csrfToken: 'fresh',
    expires: 100,
    idleUntil: 100,
    requiresPasswordChange: false
  }
  const next = { ...original, id: 'next', csrfToken: 'next-proof' }
  const find = vi.mocked(exitResult)
  const send = vi.mocked(completeExit).mockResolvedValue(undefined)
  find.mockRejectedValueOnce(new Error('WORK_NOT_FOUND'))
  const successor = render(<CompletionExitStatus user={next} busy={false} />)
  expect(find).toHaveBeenCalledWith('same-attempt', next)
  expect(successor.container.innerHTML).toBe('')
  expect(send).not.toHaveBeenCalled()
  successor.unmount()

  find.mockResolvedValueOnce({ status: 'PENDING' })
  const pending = render(<CompletionExitStatus user={original} busy={false} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Gửi lại và đăng xuất' }))
  expect(send).not.toHaveBeenCalled()
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Gửi lại và đăng xuất' }))
  expect(send).toHaveBeenCalledExactlyOnceWith(original, 'same-attempt')
  pending.unmount()

  find.mockResolvedValueOnce({ status: 'RECORDED' })
  render(<CompletionExitStatus user={original} busy={false} />)
  await screen.findByText('Đã ghi nhận công đoạn')
  expect(screen.queryByRole('button', { name: 'Gửi lại và đăng xuất' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Đã xem' }))
  expect(dismissExit).toHaveBeenCalledExactlyOnceWith('same-attempt')
  expect(send).toHaveBeenCalledOnce()
})

it('Chưa rõ kết quả chỉ được đọc lại, không tự xác nhận hay để phiên sau thấy biên nhận', async () => {
  const user: Session = {
    id: 'original',
    position: 'TECHNICIAN',
    roles: ['TECHNICIAN'],
    csrfToken: 'fresh',
    expires: 100,
    idleUntil: 100,
    requiresPasswordChange: false
  }
  const find = vi.mocked(exitResult)
  find.mockRejectedValueOnce(new TypeError('offline')).mockResolvedValueOnce({ status: 'RECORDED' })
  const { rerender } = render(<CompletionExitStatus user={user} busy={false} />)
  const check = await screen.findByRole('button', { name: 'Kiểm tra lại' })
  expect(screen.queryByRole('button', { name: 'Gửi lại và đăng xuất' })).toBeNull()
  fireEvent.click(check)
  await screen.findByText('Đã ghi nhận công đoạn')
  expect(screen.queryByRole('alert')).toBeNull()
  find.mockRejectedValueOnce(new Error('WORK_NOT_FOUND'))
  rerender(<CompletionExitStatus user={{ ...user, id: 'other' }} busy={false} />)
  expect(screen.queryByText('Đã ghi nhận công đoạn')).toBeNull()
  expect(completeExit).not.toHaveBeenCalled()
})
