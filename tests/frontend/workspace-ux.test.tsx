// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { useConfirmation } from '../../src/frontend/src/hooks/useConfirmation'
import { patientFieldErrors } from '../../src/frontend/src/hooks/usePatientFieldErrors'
import { Feedback } from '../../src/frontend/src/shared/ui/Feedback'
import { useNotify } from '../../src/frontend/src/hooks/useNotify'
import { Sidebar } from '../../src/frontend/src/features/resources/Navigation'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('returns focus to the remounted menu button when the compact sidebar closes', ({ onTestFinished }) => {
  const dialog = HTMLDialogElement.prototype
  if (typeof dialog.showModal !== 'function') {
    dialog.showModal = function () {
      this.open = true
    }
    dialog.close = function () {
      this.open = false
    }
    onTestFinished(() => {
      Reflect.deleteProperty(dialog, 'showModal')
      Reflect.deleteProperty(dialog, 'close')
    })
  }
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  render(
    <MemoryRouter>
      <Sidebar user={undefined} readOnly={false} busy={false} refresh={vi.fn()} />
    </MemoryRouter>
  )
  const button = () => screen.getByRole('button', { name: 'Mở rộng menu' })
  const original = button()
  fireEvent.click(original)
  fireEvent.click(screen.getByRole('button', { name: 'Thu gọn menu' }))
  expect(original.isConnected).toBe(false)
  expect(document.activeElement).toBe(button())
})

it('POS-06-S1 · confirmation follows the target revision, not the list position', () => {
  const run = vi.fn()
  function Editor({ scope }: { scope: string }) {
    const { ask, modal } = useConfirmation(false, scope)
    return (
      <>
        <button onClick={() => ask({ title: 'Xác nhận?', message: scope, action: 'Ghi', run: () => run(scope) })}>
          Mở
        </button>
        {modal}
      </>
    )
  }
  const { rerender } = render(<Editor scope='one:1' />)
  const open = () => fireEvent.click(screen.getByText('Mở'))
  open()
  rerender(<Editor scope='one:1' />)
  expect(screen.getByRole('alertdialog').textContent).toContain('one:1')
  rerender(<Editor scope='one:2' />)
  expect(screen.queryByRole('alertdialog')).toBeNull()
  rerender(<Editor scope='one:1' />)
  expect(screen.queryByRole('alertdialog')).toBeNull()
  open()
  rerender(<Editor scope='two:1' />)
  expect(screen.queryByRole('alertdialog')).toBeNull()
  open()
  fireEvent.click(screen.getByText('Ghi'))
  expect(run).toHaveBeenCalledExactlyOnceWith('two:1')
})

it('ARC-09-S4 · uses clinic date and keeps unknown birth year and optional identity valid', () => {
  const draft = { displayName: 'Người mẫu', phone: '+84 (90) 000-0000', birthYear: '', birthDate: '', unknown: false }
  const fields = (change: Partial<typeof draft>, number = '') =>
    patientFieldErrors({ ...draft, ...change }, number, '2026-01-01')
  expect(fields({ unknown: true })).toEqual({ name: '', birth: '', phone: '', number: '' })
  expect(fields({ birthYear: '1900' }).birth).toBe('')
  expect(fields({ birthYear: '2027' }).birth).toContain('2026')
  expect(fields({ birthDate: '2026-01-02' }).birth).not.toBe('')
  expect(fields({ birthDate: '2026-01-01' }).birth).toBe('')
  expect(fields({ birthYear: '1899', unknown: true }).birth).toBe('')
  expect(fields({ displayName: '   ' }).name).not.toBe('')
  expect(fields({ phone: '123x' }).phone).not.toBe('')
  expect(fields({}, '012').number).toContain('12')
  expect(fields({}, '000000000001').number).toBe('')
})

it('ARC-09-S5 · compact notices keep the latest success and cannot replay across a session change', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  function Actions() {
    const notify = useNotify()
    return (
      <button
        onClick={() => {
          notify('Đã mở.')
          notify('Đã lưu.')
          notify('Đã lưu.')
        }}
      >
        Lưu
      </button>
    )
  }
  const app = (session: string) => (
    <MemoryRouter>
      <Feedback key={session}>
        <Actions />
      </Feedback>
    </MemoryRouter>
  )
  const { rerender } = render(app('before'))
  fireEvent.click(screen.getByText('Lưu'))
  expect(screen.getAllByRole('status').map((n) => n.textContent)).toEqual(['Đã lưu.'])
  act(() => rerender(app('after')))
  expect(screen.queryByRole('status')).toBeNull()
})
