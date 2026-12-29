// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { deskPost } from '../../src/frontend/src/apis/clinical.api'
import usePatientActivity from '../../src/frontend/src/hooks/usePatientActivity'
import { ApiError } from '../../src/frontend/src/utils/http'

vi.mock('../../src/frontend/src/apis/clinical.api', () => ({ deskPost: vi.fn() }))
const post = vi.mocked(deskPost)
const user = {
  id: 'desk',
  roles: [],
  position: 'RECEPTION',
  csrfToken: 'test',
  idleUntil: 1,
  expires: 1,
  requiresPasswordChange: false
}
const initial = { from: '2025-01-22', to: '2025-01-22' }
const page = { items: [], hasMore: true }

afterEach(() => {
  cleanup()
  post.mockReset()
})

it('ignores late results after changing the range, visit, patient or active account', async () => {
  let resolve!: (data: unknown) => void
  post
    .mockReturnValueOnce(
      new Promise((done) => {
        resolve = done
      })
    )
    .mockResolvedValueOnce(page)
    .mockReturnValue(new Promise(() => {}))
  const props = { user, patient: 'one', visit: 'first' }
  const { result, rerender, unmount } = renderHook((p) => usePatientActivity(p.user, p.patient, p.visit, initial), {
    initialProps: props
  })
  const signal = () => post.mock.calls.at(-1)![4]!
  const original = signal()
  act(() => result.current.load({ ...initial, from: '2025-01-10' }))
  expect(original.aborted).toBe(true)
  await waitFor(() => expect(result.current.result).toBe(page))
  await act(async () => resolve({ items: [{ visitId: 'old' }] }))
  expect(result.current.result).toBe(page)
  rerender({ ...props, visit: 'second' })
  expect(result.current.result).toBeUndefined()
  const other = signal()
  rerender({ ...props, patient: 'two' })
  expect(other.aborted).toBe(true)
  const current = signal()
  rerender({ ...props, patient: 'two', user: { ...user, id: 'other' } })
  expect(current.aborted).toBe(true)
  unmount()
  expect(signal().aborted).toBe(true)
})

it('hides stale rows while editing dates and reads again after restoring the original dates', async () => {
  post.mockResolvedValueOnce(page).mockReturnValue(new Promise(() => {}))
  const { result } = renderHook(() => usePatientActivity(user, 'one', undefined, initial))
  await waitFor(() => expect(result.current.result).toBe(page))
  act(() => result.current.setRange({ ...initial, from: '' }))
  expect(result.current.changed).toBe(true)
  expect(result.current.result).toBeUndefined()
  expect(post).toHaveBeenCalledTimes(1)
  act(() => result.current.setRange(initial))
  expect(result.current.result).toBeUndefined()
  expect(post).toHaveBeenCalledTimes(2)
})

it('retries the selected page after a timeout but drops the retry action on permission loss', async () => {
  post
    .mockResolvedValueOnce(page)
    .mockRejectedValueOnce(new Error('timeout'))
    .mockRejectedValueOnce(new ApiError(403, 'FORBIDDEN'))
  const { result } = renderHook(() => usePatientActivity(user, 'one', undefined, initial))
  await waitFor(() => expect(result.current.result).toBe(page))
  act(() => result.current.load(initial, 25))
  await waitFor(() => expect(result.current.retry).toBeTypeOf('function'))
  act(() => result.current.retry?.())
  await waitFor(() => expect(result.current.note).toContain('thiếu quyền'))
  expect(result.current.retry).toBeUndefined()
  expect(result.current.result).toBeUndefined()
  expect(post.mock.calls[2]![2]).toEqual({ ...initial, patientId: 'one', offset: 25 })
})
