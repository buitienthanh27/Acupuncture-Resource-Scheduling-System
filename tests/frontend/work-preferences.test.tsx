// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, render, renderHook, screen } from '@testing-library/react'
import StaffingReason from '../../src/frontend/src/components/StaffingReason'
import { useWorkPreferences } from '../../src/frontend/src/hooks/useWorkPreferences'
import type { Board, Plan, Placement } from '../../src/frontend/src/features/clinical/types'
import type { WorkMember } from '../../src/frontend/src/types/work-preferences.type'

afterEach(cleanup)
const member: WorkMember = {
  id: 'one',
  code: 'KT01',
  name: 'Đỗ An',
  duty: 'ON_DUTY',
  pending: null,
  version: 2,
  exam: true,
  treat: true,
  canExamine: true,
  canTreat: true,
  doctor: true,
  technician: true
}
const board: Board = {
  position: 'DISPATCH',
  epoch: 'e',
  configVersion: 3,
  windowKey: 'morning',
  actions: null,
  canMeasure: false,
  mayChangeMode: false,
  mayResumeAuto: false,
  mayInterrupt: false,
  now: 2,
  start: 1,
  end: 10,
  cutoff: 8,
  accepting: true,
  visits: [],
  plan: null,
  staff: [],
  tasks: [member],
  outstanding: [],
  beds: [],
  desks: [],
  machines: [],
  programs: [],
  doctors: [],
  technicians: []
}

it('POS-07-S3 · chỉ một lệnh cho hai lần nhấn, giữ giá trị máy chủ khi chưa có phản hồi', async () => {
  const request = Promise.withResolvers<boolean>()
  const send = vi.fn(() => request.promise)
  const control = { busy: false, send, refresh: vi.fn() }
  const { result, rerender } = renderHook((data: Board) => useWorkPreferences(data, control), { initialProps: board })
  act(() => result.current.search('do an'))
  expect(result.current.rows).toEqual([member])
  await act(async () => {
    const first = result.current.toggle(member, 'exam')
    await result.current.toggle(member, 'treat')
    request.resolve(false)
    await first
  })
  expect(send).toHaveBeenCalledExactlyOnceWith(
    board,
    {
      action: 'WORK_PREFERENCES',
      windowKey: 'morning',
      employeeId: 'one',
      employeeVersion: 2,
      exam: false,
      treat: true
    },
    expect.any(String)
  )
  expect(result.current.feedback?.failed).toBe(true)
  expect(result.current.rows[0]?.exam).toBe(true)
  rerender({ ...board, tasks: [{ ...member, exam: false, version: 3 }] })
  expect(result.current.rows[0]?.exam).toBe(false)
  rerender({ ...board, tasks: [] })
  expect(result.current.rows).toHaveLength(0)
})

it('POS-19-S2 · không đánh đồng số lần đổi giữa thủ thuật bằng 0 với một người làm trọn', () => {
  const placement: Placement = { visit: 'x', start: 1, release: 100, bed: 'b', parts: [] }
  const plan: Plan = {
    mode: 'RECOMMEND_ONLY',
    preference: 'BALANCE_LOAD',
    options: [],
    autoPaused: false,
    proposal: 'p',
    revision: '2',
    asOf: 1,
    immediate: [placement],
    future: [],
    skipped: [],
    shortfalls: [],
    gap: null,
    termination: 'BEST_FOUND',
    assignments: [{ visit: 'x', whole: false, changes: 0, nested: false, shared: false }]
  }
  const { rerender } = render(<StaffingReason placement={placement} plan={plan} />)
  expect(screen.getByText('Đổi người trong cùng thủ thuật.')).toBeTruthy()
  expect(screen.getByText(/cân bằng tải/)).toBeTruthy()
  expect(screen.queryByText(/Một người phụ trách trọn lượt/)).toBeNull()
  rerender(<StaffingReason placement={{ ...placement, visit: 'another' }} plan={plan} />)
  expect(screen.queryByText('Chia việc theo công đoạn')).toBeNull()
})
