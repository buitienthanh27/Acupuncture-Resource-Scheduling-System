import { ApiError, request } from '../utils/http'
import type { Session } from '../types/session.type'

export async function session(user?: Session, signal?: AbortSignal) {
  const next = await request<Session>(user ? 'auth/activity' : 'auth/me', {
    ...(user && { method: 'POST', headers: { 'X-CSRF-Token': user.csrfToken } }),
    ...(signal && { signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]) })
  })
  if (next.requiresPasswordChange || !next.csrfToken || !(Math.min(next.expires, next.idleUntil) > Date.now()))
    throw new ApiError(401, 'UNAUTHENTICATED')
  return next
}

export function write<T>(path: string, body: object, user?: Session, method = 'POST') {
  return request<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(user ? { 'X-CSRF-Token': user.csrfToken } : {}) },
    body: JSON.stringify(body)
  })
}
