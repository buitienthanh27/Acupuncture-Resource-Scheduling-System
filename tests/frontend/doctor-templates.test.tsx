// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Doctor } from '../../src/frontend/src/features/clinical/Doctor'
import type { Detail, Job, Options } from '../../src/frontend/src/features/clinical/types'

afterEach(cleanup)
const item = { id: 'v1', name: 'Thủ thuật mẫu', code: 'TT', procedureId: 'method', steps: [], totalMinutes: 10 }
const template = {
  groupId: 'g',
  id: 't',
  version: 1,
  sessions: 6,
  available: true,
  diagnoses: ['a'],
  procedures: ['v1'],
  fields: []
}
const options: Options = {
  primaryGroups: [{ id: 'g', name: 'Cổ', code: 'N1' }],
  templates: [template],
  packages: [],
  methods: [item],
  diagnoses: [
    { id: 'a', name: 'Mã mẫu', code: 'A' },
    { id: 'b', name: 'Mã khác', code: 'B' }
  ],
  lastCode: null,
  historyRevision: 'r',
  reviewRequired: false,
  timeline: [],
  buffers: { transition: 1, between: 1, cleanup: 1 }
}
const job: Job = {
  id: 'exam',
  visitId: 'visit',
  visitVersion: 1,
  version: 1,
  status: 'IN_PROGRESS',
  kind: 'EXAM',
  patientName: 'Mẫu',
  patientCode: 'TEST',
  services: [],
  measured: true,
  reminder: false,
  next: 'Khám'
}
const data: Detail = {
  visitId: 'visit',
  visitVersion: 1,
  examVersion: 1,
  deskId: 'desk',
  state: 'IN_INITIAL_EXAM',
  measured: true,
  total: null,
  completed: 0,
  sessionVersion: 0,
  sessionStatus: '',
  cleanAfter: null,
  epoch: 'test',
  configVersion: 1,
  now: 500,
  position: 'DOCTOR',
  canMeasure: true,
  actions: ['SIGN_ORDER'],
  options
}
const send = vi.fn()
const form = (overrides: Partial<Detail> = {}) => (
  <Doctor
    data={{ ...data, ...overrides }}
    job={job}
    control={{ send, busy: false, refresh: vi.fn() }}
    draft={vi.fn()}
  />
)
const pick = () => screen.queryByRole('button', { name: /^Cổ · v1/ })
const code = () => screen.queryByRole('button', { name: /^Chọn mã A/ })
it('POS-25-S2 applies a real template without choosing a diagnosis, writing or inventing a package', () => {
  const { rerender } = render(form())
  fireEvent.click(pick()!)
  expect(screen.getByLabelText(/Nhóm bệnh chính/)).toHaveProperty('value', 'g')
  expect(screen.getByLabelText(/^Mã bệnh/)).toHaveProperty('value', '')
  expect(screen.getByLabelText(/Tổng số buổi/)).toHaveProperty('value', '6')
  expect(screen.getByLabelText(/Căn cứ chỉ định/)).toHaveProperty('value', '')
  expect(code()).toBeTruthy()
  rerender(form({ actions: [] }))
  expect(code()).toBeNull()
  expect(send).not.toHaveBeenCalled()
})
it('POS-25-S1 does not suggest a disabled template, missing method, locked total, stale visit or pending changes', () => {
  const { rerender } = render(form())
  for (const overrides of [
    { total: 10 },
    { actions: [] },
    { visitVersion: 2 },
    { configVersion: 2 },
    { options: { ...options, templates: [{ ...template, available: false }] } },
    { options: { ...options, methods: [] } }
  ]) {
    rerender(form(overrides))
    expect(pick()).toBeNull()
  }
  rerender(form())
  fireEvent.change(screen.getByLabelText(/Tổng số buổi/), { target: { value: '3' } })
  expect(pick()).toBeNull()
})
it('POS-25-S2 leaves multiple candidate codes for explicit selection and drops quick choice after revision', () => {
  const { rerender } = render(form({ options: { ...options, templates: [{ ...template, diagnoses: ['a', 'b'] }] } }))
  fireEvent.click(pick()!)
  expect(code()).toBeNull()
  expect(screen.getByLabelText(/^Mã bệnh/)).toHaveProperty('value', '')
  rerender(form({ configVersion: 2, options: { ...options, templates: [{ ...template, id: 'new', version: 2 }] } }))
  expect(code()).toBeNull()
  expect(screen.getByText(/Mẫu đã đổi/)).toBeTruthy()
  expect(send).not.toHaveBeenCalled()
})

it('POS-03-S4 moves from session count to evidence without signing or replacing clinical input', () => {
  const { rerender } = render(form())
  fireEvent.click(pick()!)
  fireEvent.click(code()!)
  const count = screen.getByLabelText(/Tổng số buổi/)
  const source = screen.getByLabelText(/Căn cứ chỉ định/)
  fireEvent.change(source, { target: { value: 'Đã xem sổ thử' } })
  count.focus()
  fireEvent.change(count, { target: { value: '0' } })
  fireEvent.keyDown(count, { key: 'Enter' })
  expect(document.activeElement).toBe(count)
  fireEvent.change(count, { target: { value: '4' } })
  fireEvent.keyDown(count, { key: 'Enter', isComposing: true })
  expect(document.activeElement).toBe(count)
  fireEvent.keyDown(count, { key: 'Enter' })
  expect(document.activeElement).toBe(source)
  rerender(form())
  expect(document.activeElement).toBe(source)
  expect(source).toHaveProperty('value', 'Đã xem sổ thử')
  expect(send).not.toHaveBeenCalled()
})

it('POS-03-S4 does not override a later manual focus change or auto-focus on a touch device', () => {
  let frame: FrameRequestCallback | undefined
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frame = callback
    return 1
  })
  try {
    for (const fine of [true, false]) {
      vi.stubGlobal('matchMedia', () => ({ matches: fine }))
      const { unmount } = render(form())
      fireEvent.click(pick()!)
      frame = undefined
      fireEvent.click(code()!)
      expect(Boolean(frame)).toBe(fine)
      const result = screen.getByLabelText(/Nhận định của bác sĩ/)
      result.focus()
      const pending = frame as FrameRequestCallback | undefined
      pending?.(0)
      expect(document.activeElement).toBe(result)
      unmount()
    }
  } finally {
    vi.unstubAllGlobals()
  }
})
