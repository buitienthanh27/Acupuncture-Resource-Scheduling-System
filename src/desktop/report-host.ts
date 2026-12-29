import type { WebContents } from 'electron'
import { z } from 'zod'
import type { Host } from './host.js'
import { isolatedSession } from './isolated.js'
import { persistDailyFile } from './daily-save.js'

const instant = z.iso.datetime({ offset: true })
export const reportFilter = z.union([
  z.strictObject({ date: z.iso.date(), employeeId: z.uuid().optional(), procedureId: z.uuid().optional() }),
  z
    .strictObject({ kind: z.literal('kpi'), from: instant, to: instant })
    .refine((p) => Date.parse(p.from) < Date.parse(p.to))
])
const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

// The host owns the save destination. This separate, pinned session has no
// renderer. Never give web contents a general request, path or signing API.
export function reportHost(host: Pick<Host, 'origin' | 'fingerprint' | 'key'>, web: WebContents) {
  const client = isolatedSession(host)
  const cookieName = '__Host-clinicflow'
  const root = host.origin + '/api/v1/'
  async function current() {
    if (web.isDestroyed() || URL.parse(web.getURL())?.origin !== host.origin) throw Error('Unavailable desk')
    const [cookie] = await web.session.cookies.get({ url: host.origin, name: cookieName })
    if (!cookie?.secure || !cookie.httpOnly) throw Error('Session ended')
    return cookie.value
  }
  client.webRequest.onBeforeSendHeaders((details, done) => {
    if (details.webContentsId || URL.parse(details.url)?.origin !== host.origin) {
      done({ cancel: true })
      return
    }
    done({ requestHeaders: { ...details.requestHeaders, Origin: host.origin } })
  })
  async function save(input: z.input<typeof reportFilter>, destination: string, signal: AbortSignal) {
    const query = reportFilter.parse(input)
    const aggregate = 'kind' in query
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) if (value && key !== 'kind') params.set(key, value)
    const cookie = await current()
    async function request(path: string, init: RequestInit = {}) {
      if ((await current()) !== cookie) throw Error('Desk changed')
      const response = await client.fetch(root + path, {
        ...init,
        redirect: 'error',
        cache: 'no-store',
        signal,
        headers: { ...init.headers, Cookie: cookieName + '=' + cookie }
      })
      if (!response.ok) {
        const limit =
          response.status === 422 &&
          z
            .object({ error: z.object({ code: z.literal('EXPORT_LIMIT_EXCEEDED') }) })
            .safeParse(await response.json().catch(() => null)).success
        throw Error('Report export failed (' + response.status + ')' + (limit ? ' EXPORT_LIMIT_EXCEEDED' : ''))
      }
      return response
    }
    const me = await request('auth/me')
    const { csrfToken } = z.object({ csrfToken: z.string().min(1) }).parse(await me.json())
    const response = await request((aggregate ? 'reports/kpis.xlsx?' : 'reports/daily-executions.xlsx?') + params)
    if (response.headers.get('content-type') !== mime) throw Error('Unexpected report format')
    const exportId = z.uuid().parse(response.headers.get('x-export-id'))
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (!bytes.length || bytes.length !== Number(response.headers.get('content-length')))
      throw Error('Incomplete daily report')
    if ((await current()) !== cookie) throw Error('Desk changed')
    signal.throwIfAborted()
    const full = !aggregate && !query.employeeId && !query.procedureId
    await persistDailyFile(destination, host.key, { exportId, bytes }, async (id, sha256, proof) => {
      if (!full) return
      await request('reports/daily-executions/' + id + '/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken, 'X-ClinicFlow-Save': proof },
        body: JSON.stringify({ sha256 })
      })
    })
    return { full }
  }
  return { save }
}
