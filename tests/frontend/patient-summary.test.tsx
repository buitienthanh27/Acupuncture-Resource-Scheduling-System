// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import PatientSummaryPanel from '../../src/frontend/src/components/PatientSummaryPanel'
import { SummaryScope } from '../../src/frontend/src/hooks/usePatientSummary'
import { readSummary } from '../../src/frontend/src/apis/patient-summary.api'
import { currentStatus, visitProgress } from '../../src/frontend/src/utils/visitProgress'
import type { PatientSummary, VisitSummary } from '../../src/frontend/src/types/patient-summary.type'

vi.mock('../../src/frontend/src/apis/patient-summary.api', () => ({ readSummary: vi.fn() }))
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})
const measuredAt = '2026-06-03T01:04:00Z'
const base: VisitSummary = {
  state: 'WAITING_INITIAL_EXAM',
  arrivedAt: '2026-06-03T01:02:00Z',
  measuredAt: null,
  screeningPending: false,
  examination: { startedAt: null, finishedAt: null },
  guidance: null,
  allocation: null,
  record: null,
  identity: { birthDate: null, birthYear: 1984, gender: 'FEMALE' },
  course: { completed: 2, total: 10 }
}
const item = {
  patientCode: 'TEST-A',
  patientName: 'Người thử',
  visitVersion: 1,
  version: 1,
  kind: 'VISIT',
  measured: false,
  status: base.state,
  services: [],
  reminder: false,
  next: 'Chờ khám'
}
const response = (id: string): PatientSummary => ({
  visitVersion: item.visitVersion,
  version: item.version,
  id,
  visitId: id,
  patientName: item.patientName,
  patientCode: item.patientCode,
  position: 'RECEPTION',
  summary: base
})
function view(id: string, assigned = true, code = item.patientCode) {
  const job = { ...item, id, visitId: id }
  return (
    <SummaryScope.Provider
      value={{ viewer: 'operator', position: 'RECEPTION', jobs: new Map(assigned ? [[id, job]] : []) }}
    >
      <PatientSummaryPanel mode='profile' visitId={id} code={code} />
    </SummaryScope.Provider>
  )
}
it('POS-27-S9 shows local visit times, a partial birth date and no fabricated guidance', async () => {
  vi.mocked(readSummary).mockResolvedValue(response('visit-1'))
  render(view('visit-1'))
  expect(await screen.findByText('08:02')).toBeTruthy()
  expect(screen.getByText('1984 · Nữ')).toBeTruthy()
  expect(screen.getByText('2/10 buổi')).toBeTruthy()
  expect(screen.queryByText('Hướng dẫn')).toBeNull()
  expect(screen.getAllByRole('listitem')).toHaveLength(5)
  fireEvent.click(screen.getByRole('button', { name: 'Tiến trình lượt' }))
  expect(screen.queryByRole('list')).toBeNull()
})
it('POS-27-S9 ignores late responses for another visit and removes data on reassignment', async () => {
  let finish!: (result: PatientSummary) => void
  vi.mocked(readSummary)
    .mockReturnValueOnce(
      new Promise((ok) => {
        finish = ok
      })
    )
    .mockResolvedValue(response('visit-2'))
  const el = render(view('visit-1'))
  el.rerender(view('visit-2'))
  expect(vi.mocked(readSummary).mock.calls[0]![2].aborted).toBe(true)
  await screen.findByText(/VISIT-2/)
  await act(async () => finish(response('visit-1')))
  expect(screen.queryByText(/VISIT-1/)).toBeNull()
  el.rerender(view('visit-2', false))
  expect(screen.queryByRole('list')).toBeNull()
  el.rerender(view('visit-2', true, 'OTHER'))
  expect(readSummary).toHaveBeenCalledTimes(2)
})
it.each(['version', 'visitVersion'] as const)(
  'hides mismatched %s even for the same patient and visit',
  async (field) => {
    vi.mocked(readSummary).mockResolvedValue({ ...response('visit-1'), [field]: 2 })
    render(view('visit-1'))
    await screen.findByRole('alert')
    expect(screen.queryByRole('list')).toBeNull()
  }
)
it.each(['position', 'patientCode', 'visitId', 'id', 'patientName'] as const)(
  'rejects mismatched %s',
  async (field) => {
    vi.mocked(readSummary).mockResolvedValue({ ...response('visit-1'), [field]: 'other' })
    render(view('visit-1'))
    await screen.findByRole('alert')
    expect(screen.queryByText('08:02')).toBeNull()
  }
)
it('book skips desk, assignment alone cannot start treatment and guidance has no invented start', () => {
  const book = {
    ...base,
    state: 'QUEUED_FOR_BED',
    examination: null,
    measuredAt,
    guidance: { status: 'IN_PROGRESS', finishedAt: null }
  }
  expect(visitProgress(book).map((x) => x.label)).not.toContain('Bàn khám')
  expect(visitProgress(book).find((x) => x.label === 'Hướng dẫn')).toMatchObject({ state: 'current', at: null })
  expect(visitProgress(book).find((x) => x.label === 'Phân giường')?.state).toBe('waiting')
  const reserved = {
    ...book,
    state: 'ALLOCATED',
    guidance: null,
    allocation: { status: 'RESERVED', bed: 'G01', allocatedAt: measuredAt, startedAt: null, finishedAt: null }
  }
  expect(visitProgress(reserved).at(-1)).toMatchObject({ state: 'current', at: null })
  expect(visitProgress({ ...reserved, state: 'INTERRUPTED' }).at(-1)?.state).toBe('stopped')
})
it('no automatic discharge for completion or a verified record', () => {
  const record = { status: 'ASSIGNED', completedAt: measuredAt, dischargedAt: null }
  expect(currentStatus({ ...base, record }, '')).toBe('Chờ ghi ra viện')
  expect(visitProgress({ ...base, record }).at(-1)).toMatchObject({ state: 'current', at: null })
  expect(visitProgress({ ...base, record: { ...record, dischargedAt: measuredAt } }).at(-1)?.state).toBe('done')
})
