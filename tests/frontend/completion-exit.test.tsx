// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { completeExit, dismissExit, exitResult } from '../../src/frontend/src/features/account/completion-exit'
import { CompletionExitStatus } from '../../src/frontend/src/features/clinical/CompletionExitStatus'
import type { Session } from '../../src/frontend/src/features/resources/resources'

vi.mock('../../src/frontend/src/features/account/completion-exit', () => ({
  exitKeys: vi.fn(() => ['same-attempt']),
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

it('LAN-03-S4 hai biên nhận chỉ hiện mã rút gọn, gửi lại đúng lệnh chưa ghi', async () => {
  const { exitKeys } = await import('../../src/frontend/src/features/account/completion-exit')
  const keys = ['e9436320-b1a9-417d-9058-82c3ef3104ab', '4c351774-16ab-47a3-a372-dfbffa74172e']
  vi.mocked(exitKeys).mockReturnValueOnce(keys)
  vi.mocked(exitResult).mockResolvedValueOnce({ status: 'RECORDED' }).mockResolvedValueOnce({ status: 'PENDING' })
  vi.mocked(completeExit).mockResolvedValue(undefined)
  const user: Session = {
    id: 'original',
    position: 'TECHNICIAN',
    roles: ['TECHNICIAN'],
    csrfToken: 'proof',
    expires: 100,
    idleUntil: 100,
    requiresPasswordChange: false
  }
  const view = render(<CompletionExitStatus user={user} busy={false} />)
  await screen.findByText(/EF3104AB/)
  await screen.findByText(/FA74172E/)
  for (const key of keys) expect(view.container.textContent).not.toContain(key)
  fireEvent.click(screen.getByRole('button', { name: 'Gửi lại và đăng xuất' }))
  const dialog = within(screen.getByRole('alertdialog'))
  expect(dialog.getByText(/FA74172E/)).toBeTruthy()
  expect(dialog.queryByText(/EF3104AB/)).toBeNull()
  fireEvent.click(dialog.getByRole('button', { name: 'Gửi lại và đăng xuất' }))
  expect(completeExit).toHaveBeenCalledExactlyOnceWith(user, keys[1])
})
