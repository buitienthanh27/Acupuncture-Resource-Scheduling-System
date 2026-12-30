import { session } from './session.api'
import type { Session } from '../types/session.type'
import { ApiError, request } from '../utils/http'
import { historyRights } from '../utils/historyRights'
import { checkWorkbookSession, readWorkbook } from './workbook.api'

export async function historyTemplate(user: Session, signal: AbortSignal) {
  const { file, current } = await readWorkbook(
    'intake/history/template',
    user,
    AbortSignal.any([signal, AbortSignal.timeout(30000)])
  )
  if (user.position && !historyRights(current).template) throw new ApiError(403, 'FORBIDDEN')
  return file
}

export async function requestHistory<T>(
  user: Session,
  operation: 'preview' | 'verify' | 'confirm' | 'errors',
  data: object,
  key: string,
  signal: AbortSignal
) {
  const active = await session(user, signal)
  checkWorkbookSession(user, active)
  const result = await request<T>('intake/history/' + operation, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': active.csrfToken,
      'X-ClinicFlow-Viewer': user.id,
      'Idempotency-Key': key
    },
    body: JSON.stringify(data),
    signal: AbortSignal.any([signal, AbortSignal.timeout(180000)])
  })
  const current = await session(undefined, signal)
  checkWorkbookSession(user, current)
  if (user.position && (operation === 'preview' || operation === 'errors')) {
    const rights = historyRights(current)
    if (!(operation === 'preview' ? rights.write : rights.errors)) throw new ApiError(403, 'FORBIDDEN')
  }
  return result
}
