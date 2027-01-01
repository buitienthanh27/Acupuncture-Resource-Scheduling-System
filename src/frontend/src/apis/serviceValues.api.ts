import type { Session } from '../types/session.type'
import type { Values, Period, Adjustment, Preview, Config } from '../types/serviceValues.type'
import { request } from '../utils/http'
import { readWorkbook } from './workbook.api'
export function serviceValues(user: Session, signal: AbortSignal) {
  const headers = { 'X-ClinicFlow-Viewer': user.id }
  const post = <T>(route: string, body: unknown) =>
    request<T>('prices/' + route, {
      signal,
      method: 'POST',
      headers: { ...headers, 'X-CSRF-Token': user.csrfToken, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
  return {
    get: ({ from, to }: Period) =>
      request<Values>('reports/services?' + new URLSearchParams({ from, to }), { headers, signal }),
    export: ({ from, to }: Period, snapshotId: string) =>
      readWorkbook('reports/services/export', user, signal, {
        body: JSON.stringify({ from, to, snapshotId }),
        csrf: user.csrfToken
      }),
    config: (c: Config) => post<void>('configure', c),
    preview: (target: Adjustment) => post<Preview>('preview', target),
    confirm: (target: Adjustment, token: string, reason: string) => post<Preview>('confirm', { target, token, reason })
  }
}
