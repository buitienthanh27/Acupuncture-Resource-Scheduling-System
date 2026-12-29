// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import DispatchGaps, { TimeBudget } from '../../src/frontend/src/components/DispatchGaps'
import { groupOpenings } from '../../src/frontend/src/hooks/useDispatchGaps'
import type { Board, Plan, Slot } from '../../src/frontend/src/features/clinical/types'

afterEach(cleanup)
const start = Date.parse('2026-12-01T10:00:00+07:00')
const offer: Slot = {
  start,
  end: start + 22 * 60000,
  bed: 'a',
  employee: 'e1',
  machine: null,
  packageId: 'p',
  packageVersion: 1,
  requiredMinutes: 17
}
const beds: Board['beds'] = ['a', 'b', 'c'].map((id, i) => ({
  id,
  code: 'G0' + (i + 1),
  zone: i === 2 ? 'P02' : 'P01',
  admin: 'ACTIVE',
  state: 'READY'
}))
const plan: Plan = {
  mode: 'RECOMMEND_ONLY',
  preference: 'CONTINUITY',
  options: [],
  autoPaused: false,
  proposal: 'p',
  revision: '2',
  asOf: start,
  immediate: [],
  future: [],
  skipped: [],
  shortfalls: [],
  termination: 'BEST_FOUND',
  assignments: [],
  gap: { targetMinutes: 30, durationMinutes: 22, intakeOpen: true, slot: offer, slots: [offer], targetReached: false }
}
const data: Board = {
  position: 'DISPATCH',
  epoch: 'e',
  configVersion: 3,
  windowKey: 'morning',
  actions: [],
  canMeasure: false,
  mayChangeMode: false,
  mayResumeAuto: false,
  mayInterrupt: false,
  now: start,
  start,
  end: null,
  cutoff: null,
  accepting: true,
  visits: [],
  plan,
  staff: [
    { id: 'e1', name: 'NV 1' },
    { id: 'e2', name: 'NV 2' }
  ],
  outstanding: [],
  beds,
  desks: [],
  machines: [],
  programs: [
    { id: 'p', name: 'Gói A' },
    { id: 'q', name: 'Gói B' }
  ],
  doctors: [],
  technicians: []
}

it('keeps distinct resource tuples without summing durations, merging rooms, packages, versions or adjacent times', () => {
  const other = { ...offer, bed: 'b', machine: 'm1', employee: 'e2' }
  const slots = [
    other,
    offer,
    offer,
    { ...offer, employee: 'e2' },
    { ...offer, bed: 'c', end: start + 55 * 60000 },
    { ...offer, packageVersion: 2 },
    { ...offer, packageId: 'q' },
    { ...offer, start: offer.end, end: offer.end + 22 * 60000 }
  ]
  const { openings, longest } = groupOpenings(slots, beds, 'P01')
  expect(longest).toBe(22)
  expect(openings).toHaveLength(4)
  expect(openings[0]?.options).toEqual([offer, { ...offer, employee: 'e2' }, other])
  expect(groupOpenings(slots, beds, '').longest).toBe(55)
  expect(groupOpenings(slots, beds, 'P03')).toEqual({ openings: [], longest: 0 })
})

it('keeps the selected package on a live update and requires an explicit reset before showing alternatives', () => {
  const other = { ...offer, packageId: 'q', end: start + 36 * 60000 }
  const view = (slots: Slot[]) => (
    <DispatchGaps data={data} room='' openings={groupOpenings(slots, beds, '').openings} />
  )
  const { rerender } = render(view([offer, other]))
  expect(screen.getByText('Đạt mục tiêu 30 phút')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Lọc theo gói'), { target: { value: 'p' } })
  expect(screen.getByText('Đủ gói · Chưa đạt 30 phút')).toBeTruthy()
  rerender(view([other]))
  expect(screen.getByText(/Lịch đã thay đổi/)).toBeTruthy()
  expect(screen.queryByText(/Gói B · Cần/)).toBeNull()
  rerender(view([offer, other]))
  expect(screen.getByText('Dư 5 phút')).toBeTruthy()
  expect(screen.queryByText(/Gói B · Cần/)).toBeNull()
  rerender(view([other]))
  fireEvent.click(screen.getByRole('button', { name: 'Xem tất cả gói' }))
  expect(screen.getByText('Gói B · Cần 17 phút')).toBeTruthy()
})

it('distinguishes an incomplete plan from no opening and does not retain stale resource details', () => {
  const { rerender } = render(<DispatchGaps data={data} room='' openings={groupOpenings([offer], beds, '').openings} />)
  expect(screen.getByText('NV 1')).toBeTruthy()
  rerender(<DispatchGaps data={{ ...data, plan: { ...plan, gap: null } }} room='' openings={[]} />)
  expect(screen.getByText(/Chưa có kết quả tính/)).toBeTruthy()
  expect(screen.queryByText('NV 1')).toBeNull()
  rerender(<DispatchGaps data={data} room='' openings={[]} />)
  expect(screen.getByText('Chưa xác định được khoảng đủ nguồn lực.')).toBeTruthy()
})

it('only displays the server estimate for the selected visit and removes it when the plan changes', () => {
  const late = {
    ...plan,
    shortfalls: [
      {
        visit: 'a',
        minimumMissingMinutes: 2,
        remainingMinutes: 45,
        treatmentMinutes: 45,
        bufferMinutes: 2,
        requiredMinutes: 47
      }
    ]
  }
  const { rerender } = render(<TimeBudget plan={late} visit='a' />)
  expect(screen.getByText('Điều trị 45 phút + đệm 2 phút')).toBeTruthy()
  rerender(<TimeBudget plan={late} visit='b' />)
  expect(screen.queryByText('Cần 47 phút')).toBeNull()
  rerender(<TimeBudget plan={plan} visit='a' />)
  expect(screen.queryByText('Cần 47 phút')).toBeNull()
})
