// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, waitFor } from '@testing-library/react'
import { createElement } from 'react'
import { MemoryRouter } from 'react-router'
import HistoryImport from '../../src/frontend/src/pages/HistoryImport'
import useHistoryImport from '../../src/frontend/src/hooks/useHistoryImport'
import { requestHistory } from '../../src/frontend/src/apis/history.api'
import { errorsCsv } from '../../src/frontend/src/features/intake/history'
import { ApiError } from '../../src/frontend/src/utils/http'
import type { Group } from '../../src/frontend/src/types/history.type'

vi.mock('../../src/frontend/src/apis/history.api', () => ({ requestHistory: vi.fn() }))
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})
const user = {
  id: 'test',
  roles: ['TEAM_LEAD'],
  csrfToken: 'local',
  expires: Date.now() + 600000,
  idleUntil: Date.now() + 60000,
  requiresPasswordChange: false
}
const group: Group = {
  group: 'group',
  token: 'preview',
  code: 'XL-01',
  name: 'Tên riêng',
  source: 'Thử',
  existing: false,
  unresolved: false,
  rows: 1,
  problems: [],
  pending: 1,
  visits: [],
  courses: [],
  available: [],
  methods: [],
  consecutiveBefore: 0,
  consecutiveAfter: 0,
  verified: { employeeId: 'test', data: [], steps: [] }
}
const preview = { actorId: user.id, epoch: 'epoch', configVersion: 1, groups: [group] }
const file = new File(['test'], 'thu.xlsx')
const api = vi.mocked(requestHistory)

it('6.15 clears a selected file and aborts its preview if only the template grant remains', async () => {
  const full = ['HISTORY_TEMPLATE', 'HISTORY_UPLOAD', 'HISTORY_PREVIEW']
  const page = (workbook: string[]) =>
    createElement(
      MemoryRouter,
      {},
      createElement(HistoryImport, { user: { ...user, position: 'RECORDS', workbook }, title: 'Hồ sơ' })
    )
  const pending = Promise.withResolvers<typeof preview>()
  api.mockReturnValueOnce(pending.promise)
  const view = render(page(full))
  fireEvent.change(view.container.querySelector('input[type=file]')!, { target: { files: [file] } })
  view.rerender(page(full.slice().reverse()))
  expect(view.getByText(file.name)).toBeTruthy()
  fireEvent.click(view.getByRole('button', { name: 'Xem trước lịch sử' }))
  await waitFor(() => expect(api).toHaveBeenCalledOnce())
  const signal = api.mock.calls[0]![4]
  expect(signal.aborted).toBe(false)
  view.rerender(page(['HISTORY_TEMPLATE']))
  expect(signal.aborted).toBe(true)
  expect(view.getByRole('button', { name: 'Tải mẫu Excel v1' })).toBeTruthy()
  expect(view.container.querySelector('input[type=file]')).toBeNull()
  view.rerender(page(full))
  await act(async () => pending.resolve(preview))
  expect(view.queryByText(file.name)).toBeNull()
  expect(view.queryByText(group.name)).toBeNull()
  expect(view.queryByRole('button', { name: 'Xem trước lịch sử' })).toBeNull()
})

it('POS-18-S3 exports just failed groups including unknown server codes and escapes spreadsheet formulas', () => {
  const csv = errorsCsv(
    [
      group,
      { ...group, group: 'error', code: ' =1+1' },
      { ...group, group: 'bad', code: 'XL-02', problems: [{ line: 9, field: 'Nguồn', code: 'INVALID_CELL' }] }
    ],
    { group: 'IMPORTED', error: 'UNKNOWN_ERROR' }
  )
  expect(csv).not.toMatch(/XL-01|Tên riêng|UNKNOWN_ERROR/)
  expect(csv).toContain("' =1+1")
  expect(csv).toContain('Cần đối chiếu')
  expect(csv).toContain('"XL-02","9","Nguồn"')
  expect(errorsCsv([group], { group: 'VERIFIED' })).toBe('')
})

it('POS-18-S3 treats an incomplete receipt as unknown and reuses the exact request only on explicit retry', async () => {
  api
    .mockResolvedValueOnce(preview)
    .mockResolvedValueOnce({ results: [] })
    .mockResolvedValueOnce({ results: [{ group: group.group, status: 'IMPORTED' }] })
  const { result } = renderHook(() => useHistoryImport(user, vi.fn()))
  act(() => result.current.pick(file))
  await act(() => result.current.request())
  act(() => {
    result.current.choose([group.group])
    result.current.why('Đối chiếu')
    result.current.accept(true)
  })
  await act(() => result.current.request(true))
  expect(result.current.uncertain?.operation).toBe('confirm')
  expect(result.current.completed).toBe(0)
  await act(() => result.current.request())
  expect(api).toHaveBeenCalledTimes(2)
  await act(() => result.current.request(true))
  expect(api.mock.calls[1]?.slice(1, 4)).toEqual(api.mock.calls[2]?.slice(1, 4))
  expect(result.current.uncertain).toBeUndefined()
  expect(result.current.completed).toBe(1)
  expect(result.current.eligible).toEqual([])
})

it('POS-18 clears the desk on permission loss and never displays a preview bound to another actor', async () => {
  const expire = vi.fn()
  api.mockResolvedValueOnce({ ...preview, actorId: 'other' }).mockRejectedValueOnce(new ApiError(403, 'FORBIDDEN'))
  const { result } = renderHook(() => useHistoryImport(user, expire))
  act(() => result.current.pick(file))
  await act(() => result.current.request())
  expect(result.current.groups).toEqual([])
  await act(() => result.current.request())
  expect(expire).toHaveBeenCalledTimes(2)
  expect(result.current.uncertain).toBeUndefined()
})

it('POS-18 aborts the in-flight preview on unmount', async () => {
  let complete!: (value: unknown) => void
  api.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        complete = resolve
      })
  )
  const { result, unmount } = renderHook(() => useHistoryImport(user, vi.fn()))
  act(() => result.current.pick(file))
  let task!: Promise<void>
  await act(async () => {
    task = result.current.request()
    await vi.waitFor(() => expect(api).toHaveBeenCalledTimes(1))
  })
  const signal = api.mock.calls[0]![4]
  unmount()
  expect(signal.aborted).toBe(true)
  complete(preview)
  await task
})
