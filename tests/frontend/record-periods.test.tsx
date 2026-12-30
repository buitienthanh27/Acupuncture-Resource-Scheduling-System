// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import api from '../../src/frontend/src/apis/medical-record.api'
import useRecordPeriods from '../../src/frontend/src/hooks/useRecordPeriods'
import type { RecordPeriod } from '../../src/frontend/src/types/medical-record.type'

const viewer = { viewer: 'records', csrfToken: 'test' }
const target = { patientId: 'patient', courseId: 'course' }
const row: RecordPeriod = {
  ...target,
  epoch: 'epoch',
  start: '2026-12-01',
  end: '2026-12-07',
  policy: { version: 1, days: 7, basis: 'CALENDAR' },
  status: 'DUE',
  delivery: 'AWAITING_CONFIRMATION',
  services: [],
  presentDays: [],
  missing: [],
  contentId: 'current',
  file: { id: 'issued', current: true }
}
const read = (tick: number) => useRecordPeriods(viewer, target, 'epoch', tick)

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('Trong lúc đọc lại quyền, ẩn kỳ cũ và chặn tải cho đến khi máy chủ trả kết quả', async () => {
  const next = Promise.withResolvers<RecordPeriod[]>()
  vi.spyOn(api, 'periods').mockResolvedValueOnce([row]).mockReturnValueOnce(next.promise)
  const save = vi.spyOn(api, 'periodFile')
  const { result, rerender } = renderHook(read, { initialProps: 1 })
  await waitFor(() => expect(result.current.rows).toEqual([row]))
  rerender(2)
  expect(result.current.rows).toBeUndefined()
  await act(() => result.current.save(row, 'download'))
  await act(async () => {
    const readOnly = { ...row }
    delete readOnly.file
    next.resolve([readOnly])
    await next.promise
  })
  await act(() => result.current.save(row, 'download'))
  expect(save).not.toHaveBeenCalled()
  expect(result.current.rows?.[0]?.file).toBeUndefined()
})

it('Đổi quyền khi tệp cũ đang về thì hủy tải và bỏ phản hồi trễ', async () => {
  const previous = { ...row, file: { ...row.file!, previousId: 'older' } }
  vi.spyOn(api, 'periods').mockResolvedValueOnce([previous]).mockResolvedValue([])
  const pending = Promise.withResolvers<Blob>()
  const file = vi.spyOn(api, 'periodFile').mockReturnValue(pending.promise)
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const { result, rerender } = renderHook(read, { initialProps: 1 })
  await waitFor(() => expect(result.current.rows?.[0]).toBe(previous))
  let download!: Promise<void>
  act(() => {
    download = result.current.save(previous, 'previous')
  })
  expect(file.mock.calls[0]![1].file).toEqual({ id: 'older', current: false })
  rerender(2)
  expect(file.mock.calls[0]![2].aborted).toBe(true)
  await act(async () => {
    pending.resolve(new Blob(['sample']))
    await download
  })
  expect(click).not.toHaveBeenCalled()
  expect(result.current.notice).toBeUndefined()
  expect(result.current.rows).toEqual([])
})
