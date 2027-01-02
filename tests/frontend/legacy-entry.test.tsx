// @vitest-environment jsdom
import './native-dialog'
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import CopyField from '../../src/frontend/src/components/CopyField'
import DayEntries from '../../src/frontend/src/pages/MedicalRecords/components/DayEntries'
import useLegacyEntry from '../../src/frontend/src/hooks/useLegacyEntry'
import api from '../../src/frontend/src/apis/medical-record.api'
import type { EntryItem, EntryView } from '../../src/frontend/src/types/medical-record.type'

const viewer = { viewer: 'records', csrfToken: 'test' }
const target = { patientId: 'p', courseId: 'c', visitId: 'v', day: '2026-12-20' }
const item: EntryItem = {
  sourceId: 's',
  revision: 'one',
  field: 'method',
  value: 'Mục A',
  status: 'PENDING',
  canConfirm: true
}
const response: EntryView = { ...target, epoch: 'epoch', configVersion: 2, items: [item] }

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('W9 hiển thị ngày thực tế qua nửa đêm theo giờ phòng khám, không thay chuỗi chép', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const job = {
    ...target,
    id: 'r',
    visitVersion: 1,
    version: 1,
    status: 'ACTIVE',
    kind: 'RECORD',
    patientCode: 'MA-02',
    patientName: 'Người thử',
    services: [],
    measured: true,
    reminder: false,
    next: 'Chuyển dữ liệu'
  }
  const value = '23:40:00 – 00:01:00'
  vi.spyOn(api, 'entryDays').mockResolvedValue([{ ...target, recordId: job.id }])
  vi.spyOn(api, 'entryFields').mockResolvedValue({
    ...response,
    items: [
      {
        ...item,
        field: 'time',
        value
      }
    ],
    intervals: { s: [{ start: Date.parse('2026-12-19T16:40Z'), end: Date.parse('2026-12-19T17:01Z') }] }
  })
  render(<DayEntries {...viewer} busy={false} jobs={[job]} refresh={1} />)
  fireEvent.click(screen.getByRole('button', { name: 'Đối chiếu theo ngày' }))
  fireEvent.click(await screen.findByText('Người thử'))
  await screen.findByText('19/12/2026 · 23:40:00')
  expect(screen.getByText('– 20/12/2026 · 00:01:00')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Chép và kiểm Thời gian' }))
  await waitFor(() => expect(writeText).toHaveBeenCalledExactlyOnceWith(value))
})

it('W9 theo ngày chỉ mở đúng lượt được giao, chép không tạo biên nhận, xác nhận riêng không mở thêm hộp thoại', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } })
  const job = {
    id: 'r',
    visitId: 'v',
    visitVersion: 1,
    version: 1,
    status: 'ACTIVE',
    kind: 'RECORD',
    patientCode: 'MA-01',
    patientName: 'Nguyễn Hà',
    services: [],
    measured: true,
    reminder: false,
    next: 'Chuyển dữ liệu'
  }
  const day = { ...target, recordId: job.id }
  vi.spyOn(api, 'entryDays').mockResolvedValue([
    day,
    { ...day, visitId: 'earlier', day: '2026-12-19' },
    { ...day, recordId: 'not-current', visitId: 'other' }
  ])
  const read = vi.spyOn(api, 'entryFields').mockResolvedValue(response)
  const write = vi.spyOn(api, 'confirmEntry').mockResolvedValue({
    ...target,
    ...item,
    epoch: response.epoch,
    actorId: 'a',
    position: 'records',
    recordedAt: 100
  })
  const props = { ...viewer, busy: false, jobs: [job], refresh: 1 }
  const { rerender } = render(<DayEntries {...props} />)
  expect(read).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Đối chiếu theo ngày' }))
  await screen.findByText('1 lượt được giao')
  const search = screen.getByPlaceholderText('Tên hoặc mã')
  fireEvent.change(search, { target: { value: 'khong co' } })
  expect(screen.queryByText('Nguyễn Hà')).toBeNull()
  fireEvent.change(search, { target: { value: 'nguyen ha' } })
  fireEvent.click(screen.getByText('Nguyễn Hà'))
  fireEvent.click(await screen.findByRole('button', { name: 'Chép và kiểm Thủ thuật' }))
  const confirm = await screen.findByRole('button', { name: 'Xác nhận đã nhập' })
  expect(read.mock.calls[0]![1]).toEqual(target)
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(write).not.toHaveBeenCalled()
  fireEvent.click(confirm)
  await screen.findByText('1/1 đã đối chiếu')
  expect(write).toHaveBeenCalledExactlyOnceWith(viewer, response, item, expect.anything())
  rerender(<DayEntries {...props} jobs={[]} refresh={2} />)
  expect(screen.queryByText('Mục A')).toBeNull()
  expect(screen.queryByText('Nguyễn Hà')).toBeNull()
})

it('W9 phân biệt hai lượt cùng ngày, chặn chuyển lúc đang kiểm, hủy không ghi và không mang lý do sang lượt sau', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('Chép thủ công')) } })
  const job = {
    id: 'r',
    visitId: 'v',
    visitVersion: 1,
    version: 1,
    status: 'ACTIVE',
    kind: 'RECORD',
    patientCode: 'MA-01',
    patientName: 'Nguyễn Hà',
    services: [],
    measured: true,
    reminder: false,
    next: 'Chuyển dữ liệu'
  }
  const second = { ...target, visitId: 'v2' }
  vi.spyOn(api, 'entryDays').mockResolvedValue([
    { ...target, recordId: 'r' },
    { ...second, recordId: 'r' }
  ])
  const read = vi
    .spyOn(api, 'entryFields')
    .mockResolvedValueOnce(response)
    .mockResolvedValueOnce({ ...response, ...second, items: [{ ...item, value: 'Mục B', canConfirm: false }] })
  const write = vi.spyOn(api, 'confirmEntry')
  render(<DayEntries {...viewer} jobs={[job]} refresh={1} busy={false} />)
  fireEvent.click(screen.getByRole('button', { name: 'Đối chiếu theo ngày' }))
  fireEvent.click(await screen.findByText('MA-01 · Lượt 1'))
  fireEvent.click(await screen.findByRole('button', { name: 'Chép và kiểm Thủ thuật' }))
  expect(await screen.findByLabelText('Chép thủ công Thủ thuật')).toBeTruthy()
  const next = screen.getByRole('button', { name: /Lượt sau/ }) as HTMLButtonElement
  expect(next.disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Hủy' }))
  fireEvent.click(next)
  await screen.findByText('Mục B')
  expect(read.mock.calls[1]![1]).toEqual(second)
  expect(screen.getByText('20/12/2026 · Lượt 2')).toBeTruthy()
  expect(screen.queryByText('Mục A')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Xác nhận đã nhập' })).toBeNull()
  expect(write).not.toHaveBeenCalled()
})

it('Sao chép một trường chỉ thay đổi trạng thái nút và không tự xác nhận', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const confirm = vi.spyOn(api, 'confirmEntry')
  const { rerender } = render(<CopyField label='Mã' value='A' />)
  fireEvent.click(screen.getByRole('button', { name: 'Sao chép Mã' }))
  expect(await screen.findByRole('button', { name: 'Đã chép Mã' })).toBeTruthy()
  expect(writeText).toHaveBeenCalledExactlyOnceWith('A')
  rerender(<CopyField label='Mã' value='B' disabled />)
  fireEvent.click(screen.getByRole('button', { name: 'Sao chép Mã' }))
  expect(writeText).toHaveBeenCalledTimes(1)
  expect(confirm).not.toHaveBeenCalled()
})

it('Chưa rõ kết quả thì giữ trạng thái qua SSE, chỉ đọc lại và bỏ bản sai lượt', async () => {
  const read = vi
    .spyOn(api, 'entryFields')
    .mockResolvedValueOnce(response)
    .mockResolvedValueOnce({ ...response, visitId: 'other' })
  const write = vi.spyOn(api, 'confirmEntry').mockRejectedValue(new Error('timeout'))
  const { result, rerender } = renderHook((tick: number) => useLegacyEntry(viewer, target, tick), { initialProps: 1 })
  await waitFor(() => expect(result.current.view).toBeDefined())
  await act(async () => {
    await Promise.all([result.current.confirm(item), result.current.confirm(item)])
  })
  rerender(2)
  expect(result.current.error).toContain('Chưa rõ kết quả')
  expect(result.current.view).toBeUndefined()
  expect(read).toHaveBeenCalledTimes(1)
  await act(() => result.current.load())
  expect(result.current.denied).toBe(true)
  expect(result.current.view).toBeUndefined()
  expect(write).toHaveBeenCalledTimes(1)
})

it('Hủy lần đọc cũ và không đưa trường vừa bị thu hồi trở lại giao diện', async () => {
  let release!: (v: EntryView) => void
  const first = new Promise<EntryView>((resolve) => {
    release = resolve
  })
  const read = vi
    .spyOn(api, 'entryFields')
    .mockReturnValueOnce(first)
    .mockResolvedValue({ ...response, items: [] })
  const { result, rerender } = renderHook((tick: number) => useLegacyEntry(viewer, target, tick), { initialProps: 1 })
  rerender(2)
  await waitFor(() => expect(result.current.view?.items).toHaveLength(0))
  expect(read.mock.calls[0]![2].aborted).toBe(true)
  await act(async () => {
    release(response)
    await first
  })
  expect(result.current.view?.items).toHaveLength(0)
})

it('Ẩn trường ngay khi kiểm lại quyền và không dùng mục trước lần cập nhật để ghi', async () => {
  const pending = Promise.withResolvers<EntryView>()
  vi.spyOn(api, 'entryFields').mockResolvedValueOnce(response).mockReturnValueOnce(pending.promise)
  const write = vi.spyOn(api, 'confirmEntry')
  const { result, rerender } = renderHook((tick: number) => useLegacyEntry(viewer, target, tick), { initialProps: 1 })
  await waitFor(() => expect(result.current.view?.items).toHaveLength(1))
  rerender(2)
  expect(result.current.view).toBeUndefined()
  await act(() => result.current.confirm(item))
  await act(async () => {
    pending.resolve({ ...response, items: [{ ...item, canConfirm: false }] })
    await pending.promise
  })
  await act(() => result.current.confirm(item))
  expect(write).not.toHaveBeenCalled()
  expect(result.current.view?.items[0]?.canConfirm).toBe(false)
})

it('Đọc lại quyền nếu trạm khác thay đổi trong lúc ghi biên nhận, không gửi lại lệnh', async () => {
  const read = vi
    .spyOn(api, 'entryFields')
    .mockResolvedValueOnce(response)
    .mockResolvedValue({ ...response, items: [] })
  const receipt = { ...target, ...item, epoch: response.epoch, actorId: 'a', position: 'records', recordedAt: 100 }
  let release!: (v: typeof receipt) => void
  const write = vi.spyOn(api, 'confirmEntry').mockReturnValue(
    new Promise<typeof receipt>((resolve) => {
      release = resolve
    })
  )
  const { result, rerender } = renderHook((tick: number) => useLegacyEntry(viewer, target, tick), { initialProps: 1 })
  await waitFor(() => expect(result.current.view?.items).toHaveLength(1))
  let pending!: Promise<void>
  act(() => {
    pending = result.current.confirm(item)
  })
  rerender(2)
  rerender(3)
  expect(result.current.view).toBeUndefined()
  await act(async () => {
    release(receipt)
    await pending
  })
  expect(write).toHaveBeenCalledTimes(1)
  expect(read).toHaveBeenCalledTimes(2)
  expect(result.current.view?.items).toEqual([])
})

it.each([false, true])('Mất mạng khi ghi W9 phải ẩn dữ liệu và kiểm lại dù biên nhận về muộn, SSE %s', async (sse) => {
  const read = vi
    .spyOn(api, 'entryFields')
    .mockResolvedValueOnce(response)
    .mockResolvedValue({ ...response, items: [] })
  const pending = Promise.withResolvers<Awaited<ReturnType<typeof api.confirmEntry>>>()
  const write = vi.spyOn(api, 'confirmEntry').mockReturnValue(pending.promise)
  const { result, rerender } = renderHook((tick: number) => useLegacyEntry(viewer, target, tick), { initialProps: 1 })
  await waitFor(() => expect(result.current.view).toBeDefined())
  let saving!: Promise<void>
  act(() => {
    saving = result.current.confirm(item)
  })
  if (sse) rerender(2)
  fireEvent(window, new Event('offline'))
  expect(result.current.view).toBeUndefined()
  expect(result.current.error).toContain('Chưa rõ kết quả')
  expect(result.current.saving).toBe(false)
  fireEvent(window, new Event('online'))
  rerender(3)
  expect(read).toHaveBeenCalledTimes(1)
  await act(() => result.current.load())
  expect(result.current.view?.items).toEqual([])
  await act(async () => {
    pending.resolve({ ...target, ...item, epoch: response.epoch, actorId: 'a', position: 'records', recordedAt: 100 })
    await saving
  })
  expect(result.current.view?.items).toEqual([])
  expect(result.current.notice).toBeUndefined()
  expect(read).toHaveBeenCalledTimes(2)
  expect(write).toHaveBeenCalledOnce()
})

it('Không đọc hoặc ghi lại khi đã nhận cập nhật cấu hình nhưng mất phản hồi ghi', async () => {
  const read = vi.spyOn(api, 'entryFields').mockResolvedValue(response)
  let reject!: (reason: Error) => void
  const write = vi.spyOn(api, 'confirmEntry').mockReturnValue(
    new Promise<never>((_, fail) => {
      reject = fail
    })
  )
  const { result, rerender } = renderHook((tick: number) => useLegacyEntry(viewer, target, tick), { initialProps: 1 })
  await waitFor(() => expect(result.current.view?.items).toHaveLength(1))
  let pending!: Promise<void>
  act(() => {
    pending = result.current.confirm(item)
  })
  rerender(2)
  await act(async () => {
    reject(new Error('timeout'))
    await pending
  })
  rerender(3)
  expect(result.current.error).toContain('Chưa rõ kết quả')
  expect(result.current.view).toBeUndefined()
  expect(read).toHaveBeenCalledTimes(1)
  await act(() => result.current.load())
  expect(read).toHaveBeenCalledTimes(2)
  expect(write).toHaveBeenCalledTimes(1)
})
