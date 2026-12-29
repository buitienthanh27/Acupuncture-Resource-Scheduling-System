import { session } from '../features/resources/api'
import type { Session } from '../features/resources/resources'
import { ApiError, request } from '../utils/http'

export async function requestHistory<T>(
  user: Session,
  operation: 'preview' | 'verify' | 'confirm' | 'errors',
  data: object,
  key: string,
  signal: AbortSignal
) {
  const active = await session(user)
  if (active.position !== user.position || active.id !== user.id || active.csrfToken !== user.csrfToken)
    throw new ApiError(401, 'UNAUTHENTICATED')
  const result = await request<T>('intake/history/' + operation, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': active.csrfToken, 'Idempotency-Key': key },
    body: JSON.stringify(data),
    signal: AbortSignal.any([signal, AbortSignal.timeout(180000)])
  })
  const latest = await session()
  if (latest.position !== user.position || latest.id !== user.id || latest.csrfToken !== user.csrfToken)
    throw new ApiError(401, 'UNAUTHENTICATED')
  return result
}
