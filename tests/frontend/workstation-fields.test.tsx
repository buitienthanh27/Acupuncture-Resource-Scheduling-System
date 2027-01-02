// @vitest-environment jsdom
import './native-dialog'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { VisitPanel } from '../../src/frontend/src/features/intake/WebDeskDetails'
import { deskRead, deskPost, type Visit } from '../../src/frontend/src/features/intake/web-desk'
import { Preferences } from '../../src/frontend/src/features/resources/Calendar'
import type { Schedule } from '../../src/frontend/src/features/resources/administration'
import { currentTemplate } from '../../src/frontend/src/features/account/system'

vi.mock(import('../../src/frontend/src/features/intake/web-desk'), async (original) => ({
  ...(await original()),
  deskRead: vi.fn(),
  deskPost: vi.fn()
}))

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

const row: Visit = {
  visitId: 'a',
  visitVersion: 4,
  measured: false,
  canMeasure: true,
  state: 'PENDING_ORDER_DETAILS',
  prior: { sourceOrderId: 'old', sourceVersion: 2, services: ['Thủ thuật thử'], total: 3, completed: 1 },
  mayRequestOrderVerification: true,
  position: 'RECEPTION',
  epoch: 'e',
  configVersion: 1,
  actions: null,
  now: 1
}

async function reception() {
  const run = vi.fn()
  const can = vi.fn((action: string) => action !== 'READ_DETAIL')
  const panel = () => (
    <VisitPanel
      user={{ id: 'r', roles: [], csrfToken: '', expires: 4, idleUntil: 2, requiresPasswordChange: false }}
      visit={{ visitId: 'a', internalCode: 'TEST-A', displayName: 'Người thử' }}
      busy={false}
      can={can}
      close={vi.fn()}
      next={vi.fn()}
      refresh={vi.fn()}
      reload={[]}
      run={run}
    />
  )
  vi.mocked(deskRead).mockResolvedValueOnce(row)
  const { rerender } = render(panel())
  await screen.findByLabelText('Tâm thu')
  async function update(patch: Partial<Visit>) {
    vi.mocked(deskRead).mockResolvedValueOnce({ ...row, ...patch })
    await act(async () => rerender(panel()))
  }
  return { update, run, can }
}

it('keeps a decision across unrelated updates but revokes it when the prior order changes', async () => {
  const { update, run } = await reception()
  fireEvent.click(screen.getByText('Dùng chỉ định theo sổ'))
  await update({ now: 2 })
  expect(screen.getByRole('alertdialog')).toBeTruthy()
  await update({ prior: { ...row.prior!, sourceVersion: 3 } })
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(run).not.toHaveBeenCalled()
})

it('never posts a draft correction against a later measurement by another station', async () => {
  const { update } = await reception()
  fireEvent.click(screen.getByText('Đánh dấu nhận nhầm'))
  fireEvent.change(screen.getByLabelText('Lý do'), { target: { value: 'Nhầm lượt thử' } })
  await update({ measured: true, visitVersion: 5 })
  expect(screen.queryByText('Xác nhận nhận nhầm')).toBeNull()
  expect(screen.queryByLabelText('Tâm thu')).toBeNull()
  expect(deskPost).not.toHaveBeenCalled()
})

it('does not keep an order verification form after another station has submitted', async () => {
  const { update, run } = await reception()
  fireEvent.click(screen.getByText('Gửi bác sĩ xác minh'))
  await update({ mayRequestOrderVerification: false, visitVersion: 5 })
  expect(screen.queryByText('Gửi xác minh')).toBeNull()
  expect(run).not.toHaveBeenCalled()
})

it.each([{ visitId: 'b' }, { position: 'DOCTOR' }])('hides a mismatched visit response %o', async (patch) => {
  const { update } = await reception()
  await update(patch)
  expect(screen.queryByLabelText('Tâm thu')).toBeNull()
  expect(screen.queryByText('Dùng chỉ định theo sổ')).toBeNull()
})

it('keeps measured values but requires comparison before submitting against a changed visit', async () => {
  const { update } = await reception()
  fireEvent.change(screen.getByLabelText('Tâm thu'), { target: { value: '112' } })
  await update({ now: 22 })
  expect(screen.queryByText('Đã đối chiếu')).toBeNull()
  await update({ visitVersion: 5 })
  const confirm = screen.getByText('Xác nhận đã đo')
  expect(confirm.hasAttribute('disabled')).toBe(true)
  fireEvent.submit(confirm.closest('form')!)
  expect(deskPost).not.toHaveBeenCalled()
  expect(screen.getByDisplayValue('112')).toBeTruthy()
  fireEvent.click(screen.getByText('Đã đối chiếu'))
  await act(async () => {
    fireEvent.click(confirm)
  })
  expect(deskPost).toHaveBeenCalledTimes(1)
  expect(vi.mocked(deskPost).mock.calls[0]![2]).toMatchObject({ version: 5, systolic: 112 })
})

it('binds a role template to its actual active position and reviewed version', () => {
  const grant = { position: 'DOCTOR', templateId: 't', templateVersion: 2, medicalStaff: false, permissions: [] }
  const template = { position: 'DOCTOR', id: 't', version: 2, active: true, name: 'Mẫu', actions: [] }
  expect(currentTemplate(grant, template)).toBe(true)
  for (const change of [{ id: 'other' }, { position: 'RECORDS' }, { version: 3 }, { active: false }])
    expect(currentTemplate(grant, { ...template, ...change })).toBe(false)
  expect(currentTemplate(grant, undefined)).toBe(false)
  expect(currentTemplate({ ...grant, templateId: null, templateVersion: null }, undefined)).toBe(true)
})

it('invalidates schedule acknowledgement after a second workstation change even if configVersion stays the same', () => {
  const submit = vi.fn()
  const view = (revision: string, recoveryEpoch = 'e') => {
    const data: Schedule = {
      actorId: 'a',
      revision,
      recoveryEpoch,
      configVersion: 1,
      version: 1,
      now: 1,
      gate: 'OPEN',
      accepting: true,
      snapshot: null,
      calendar: { timezone: 'Asia/Ho_Chi_Minh', cutoffBeforeEndMinutes: 20, windows: [] },
      preferences: {
        waitAlertBypasses: 2,
        waitAlertMinutes: 30,
        overdueReminderMinutes: 10,
        tieBreakMode: 'CONTINUITY'
      }
    }
    return (
      <Preferences
        data={data}
        ui={{
          user: { id: 'a', roles: ['OWNER'], csrfToken: '', expires: 4, idleUntil: 2, requiresPasswordChange: false },
          busy: false,
          submit,
          revision,
          issue: undefined,
          reload: vi.fn(),
          expire: vi.fn()
        }}
      />
    )
  }
  const { rerender } = render(view('a'))
  fireEvent.change(screen.getByLabelText('Số lượt bị vượt'), { target: { value: '4' } })
  fireEvent.change(screen.getByLabelText('Lý do'), { target: { value: 'Kiểm thử' } })
  const save = screen.getByText('Lưu thay đổi')
  const acknowledge = () => fireEvent.click(screen.getByLabelText('Đã đối chiếu cấu hình mới'))
  rerender(view('b'))
  acknowledge()
  expect(save.hasAttribute('disabled')).toBe(false)
  rerender(view('c'))
  expect(save.hasAttribute('disabled')).toBe(true)
  acknowledge()
  rerender(view('c', 'recovered'))
  fireEvent.submit(save.closest('form')!)
  expect(submit).not.toHaveBeenCalled()
  acknowledge()
  fireEvent.click(save)
  expect(submit).toHaveBeenCalledTimes(1)
})
