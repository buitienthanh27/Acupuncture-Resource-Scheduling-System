// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { historyTemplate, requestHistory } from '../../src/frontend/src/apis/history.api'
import { readWorkbook } from '../../src/frontend/src/apis/workbook.api'
import useHistoryImport from '../../src/frontend/src/hooks/useHistoryImport'
import { downloadBlob } from '../../src/frontend/src/utils/download'

vi.mock('../../src/frontend/src/utils/download', () => ({ downloadBlob: vi.fn() }))
const user = {
  id: 'records',
  csrfToken: 'local',
  roles: ['RECORDS'],
  position: 'RECORDS',
  workbook: ['HISTORY_TEMPLATE'],
  expires: Date.now() + 600000,
  idleUntil: Date.now() + 600000,
  requiresPasswordChange: false
}
const xlsx = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const file = () => new Response(new Uint8Array([80, 75, 3, 4, 1]), { headers: { 'Content-Type': xlsx } })
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it.each(['preview', 'errors'] as const)(
  '6.15 denies late %s data even before a rights event reaches the page',
  async (operation) => {
    const active = { ...user, workbook: ['HISTORY_UPLOAD', 'HISTORY_PREVIEW', 'HISTORY_ERRORS'] }
    const revoked = operation === 'preview' ? user : { ...user, workbook: ['HISTORY_UPLOAD', 'HISTORY_PREVIEW'] }
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json(active))
      .mockResolvedValueOnce(Response.json({ groups: [{ code: 'XL-01' }] }))
      .mockResolvedValueOnce(Response.json(revoked))
    vi.stubGlobal('fetch', fetch)
    await expect(requestHistory(active, operation, {}, 'test', new AbortController().signal)).rejects.toMatchObject({
      status: 403
    })
    expect(fetch).toHaveBeenCalledTimes(3)
  }
)

it('6.15 serves a single template to a template-only operator and checks the session before handoff', async () => {
  const release = Promise.withResolvers<Response>()
  const fetch = vi.fn().mockResolvedValueOnce(file()).mockReturnValueOnce(release.promise)
  vi.stubGlobal('fetch', fetch)
  const { result } = renderHook(() => useHistoryImport(user, vi.fn()))
  expect(result.current.role.write).toBe(false)
  let first!: Promise<void>
  await act(async () => {
    first = result.current.download('template')
    await result.current.download('template')
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
  })
  expect(result.current.loadingTemplate).toBe(true)
  expect(fetch).toHaveBeenNthCalledWith(
    1,
    '/api/v1/intake/history/template',
    expect.objectContaining({ cache: 'no-store' })
  )
  expect(new Headers(fetch.mock.calls[0]?.[1].headers).get('X-ClinicFlow-Viewer')).toBe(user.id)
  expect(fetch).toHaveBeenNthCalledWith(2, '/api/v1/auth/me', expect.any(Object))
  expect(downloadBlob).not.toHaveBeenCalled()
  await act(async () => {
    release.resolve(Response.json(user))
    await first
  })
  expect(downloadBlob).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ size: 5 }),
    'ClinicFlow-History-v1.xlsx'
  )
  expect(result.current.busy).toBe(false)
})

it.each([
  ['user', { id: 'someone-else' }],
  ['position', { position: 'RECEPTION' }],
  ['session', { csrfToken: 'replacement' }],
  ['grant', { workbook: [] }]
])('6.15 withholds bytes after the %s changes while the template is in flight', async (_, change) => {
  const expire = vi.fn()
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(file())
      .mockResolvedValueOnce(Response.json({ ...user, ...change }))
  )
  const { result } = renderHook(() => useHistoryImport(user, expire))
  await act(() => result.current.download('template'))
  expect(expire).toHaveBeenCalledOnce()
  expect(downloadBlob).not.toHaveBeenCalled()
})

it('6.15 prevents a late response from starting a download after leaving the page', async () => {
  const release = Promise.withResolvers<Response>()
  const fetch = vi.fn().mockReturnValueOnce(release.promise)
  vi.stubGlobal('fetch', fetch)
  const { result, unmount } = renderHook(() => useHistoryImport(user, vi.fn()))
  let first!: Promise<void>
  act(() => {
    first = result.current.download('template')
  })
  unmount()
  expect(fetch.mock.calls[0]?.[1].signal.aborted).toBe(true)
  release.resolve(file())
  await first
  expect(fetch).toHaveBeenCalledOnce()
  expect(downloadBlob).not.toHaveBeenCalled()
})

it('6.15 refuses a denied response, an HTML page and a misleading Excel MIME type', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({}, { status: 403 }))
    .mockResolvedValueOnce(new Response('<html>', { headers: { 'Content-Type': 'text/html' } }))
    .mockResolvedValueOnce(new Response('{}', { headers: { 'Content-Type': xlsx } }))
  vi.stubGlobal('fetch', fetch)
  const read = () => historyTemplate(user, new AbortController().signal)
  await expect(read()).rejects.toMatchObject({ status: 403 })
  await expect(read()).rejects.toThrow('Unexpected workbook response')
  await expect(read()).rejects.toThrow('Invalid workbook header')
  expect(fetch).toHaveBeenCalledTimes(3)
})

it('8.17 withholds a report if the session has changed even with the same operator', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(file())
      .mockResolvedValueOnce(Response.json({ ...user, csrfToken: 'new' }))
  )
  const query = 'reports/daily-executions.xlsx?date=2026-12-22'
  await expect(readWorkbook(query, user, new AbortController().signal)).rejects.toMatchObject({ status: 401 })
})
