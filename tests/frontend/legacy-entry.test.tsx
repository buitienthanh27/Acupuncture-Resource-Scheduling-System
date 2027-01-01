// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import CopyField from '../../src/frontend/src/components/CopyField'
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
