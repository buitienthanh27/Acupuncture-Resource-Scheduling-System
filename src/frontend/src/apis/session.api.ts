import { ApiError, request } from '../utils/http'
import type { Session } from '../types/session.type'

// A pointer/key event can reach both the shell and its mounted workspace.
let active: { id: string; token: string; request: Promise<Session> } | undefined
export function reportActivity(user: Session) {
  if (active && active.id === user.id && active.token === user.csrfToken) return active.request
  const pending = write<Session>('auth/activity', {}, user).finally(() => {
    if (active?.request === pending) active = undefined
  })
  active = { id: user.id, token: user.csrfToken, request: pending }
  return pending
}

export async function session(user?: Session, signal?: AbortSignal) {
  const next = await request<Session>(user ? 'auth/activity' : 'auth/me', {
    ...(user && { method: 'POST', headers: { 'X-CSRF-Token': user.csrfToken } }),
    ...(signal && { signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]) })
  })
  return authenticated(next)
}

function authenticated(next: Session) {
  if (next.requiresPasswordChange || !next.csrfToken || !(Math.min(next.expires, next.idleUntil) > Date.now()))
    throw new ApiError(401, 'UNAUTHENTICATED')
  return next
}
export function workspaceActivity(user: Session) {
  return reportActivity(user).then(authenticated)
}

export function write<T>(path: string, body: object, user?: Session, method = 'POST') {
  return request<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(user ? { 'X-CSRF-Token': user.csrfToken } : {}) },
    body: JSON.stringify(body)
  })
}
