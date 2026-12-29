// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import AssignedQueue from '../../src/frontend/src/components/AssignedQueue'
import type { Job, Station } from '../../src/frontend/src/features/clinical/types'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
const one: Job = {
  id: 'a',
  visitId: 'v1',
  visitVersion: 1,
  version: 1,
  status: 'IN_PROGRESS',
  kind: 'PHASE',
  patientCode: 'BN-01',
  patientName: 'An',
  services: [],
  measured: true,
  reminder: false,
  next: 'Đang làm'
}
const two: Job = { ...one, id: 'b', visitId: 'v2', patientCode: 'BN-02', patientName: 'Bình' }
const live: Station = {
  now: 1000,
  position: 'TECHNICIAN',
  epoch: 'epoch',
  configVersion: 1,
  actions: null,
  canMeasure: false,
  timers: [{ visitId: 'v1', stepId: 'a', method: 'A', end: 3000, bed: 'G01', paused: false }]
}

it('POS-30-S2 updates pending at a server deadline without SSE and never clicks or completes a step', () => {
  vi.useFakeTimers()
  const pick = vi.fn()
  const props = { target: undefined, busy: false, doctor: false, pick }
  const view = render(<AssignedQueue {...props} jobs={[one, two]} station={live} />)
  act(() => vi.advanceTimersByTime(1999))
  expect(screen.queryByText(/Tồn cuối ngày/)).toBeNull()
  act(() => vi.advanceTimersByTime(1))
  fireEvent.click(screen.getByText(/Tồn cuối ngày/))
  expect(screen.queryByText('Chưa xác nhận')).toBeNull()
  expect(screen.getByText('G01 · Đến hạn kiểm tra')).toBeTruthy()
  expect(screen.getByText('Kiểm tra thủ thuật')).toBeTruthy()
  expect(screen.queryByText('BN-02')).toBeNull()
  view.rerender(<AssignedQueue {...props} jobs={[two]} station={{ ...live, now: 4000, timers: [] }} />)
  expect(screen.queryByText('BN-01')).toBeNull()
  expect(pick).not.toHaveBeenCalled()
})

it('shows due beds before other work, excludes paused timers and opens only the selected visit', () => {
  const pick = vi.fn()
  const timer = live.timers![0]!
  const station = {
    ...live,
    now: 4000,
    timers: [
      timer,
      { ...timer, method: 'B', stepId: 'b' },
      { ...timer, stepId: 'c', visitId: 'v2', bed: 'G02', paused: true }
    ]
  }
  render(
    <AssignedQueue target={undefined} busy={false} doctor={false} station={station} pick={pick} jobs={[two, one]} />
  )
  const urgent = screen.getByRole('button', { name: /G01 · Đến hạn kiểm tra.*A · B/ })
  expect(document.querySelector('[data-open-result]')).toBe(urgent)
  expect(screen.queryByText(/G02/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Đến hạn · 1' }))
  expect(screen.queryByText('BN-02')).toBeNull()
  expect(pick).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('Kiểm tra thủ thuật'))
  expect(pick).toHaveBeenCalledExactlyOnceWith('v1')
})

it('POS-30-S2 filters closed records and excludes open visits even for the same physician', () => {
  const pick = vi.fn()
  render(
    <AssignedQueue
      target={undefined}
      busy={false}
      doctor
      pick={pick}
      jobs={[
        { ...one, kind: 'RECORD', pending: 'RECORD' },
        { ...two, kind: 'RECORD' }
      ]}
    />
  )
  fireEvent.click(screen.getByText(/Tồn cuối ngày/))
  expect(screen.queryByText('BN-02')).toBeNull()
  const input = screen.getByRole('searchbox')
  fireEvent.change(input, { target: { value: 'bn-01' } })
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(pick).toHaveBeenCalledWith('v1')
  expect(screen.queryByText('BN-02')).toBeNull()
})
