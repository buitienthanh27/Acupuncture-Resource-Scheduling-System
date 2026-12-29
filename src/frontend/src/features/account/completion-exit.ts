import { request } from '../resources/api'
import type { Session } from '../resources/resources'

const endpoint = 'flow/completion-exit'
const keysName = 'clinicflow-completion-exits'
export const exitLock = 'clinicflow-shared-exit'
type Reference = { key: string; expires: number }

// Opaque references only. A password-authenticated session is required to resolve them.
function references(): Reference[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(keysName) ?? '[]')
    return Array.isArray(value)
      ? value.filter(
          (x) =>
            x &&
            typeof x.key === 'string' &&
            /^[\da-f-]{36}$/i.test(x.key) &&
            Number.isFinite(x.expires) &&
            x.expires > Date.now()
        )
      : []
  } catch {
    return []
  }
}
export const exitKeys = () => references().map((ref) => ref.key)
export function dismissExit(key: string) {
  localStorage.setItem(keysName, JSON.stringify(references().filter((ref) => ref.key !== key)))
}
export function exitLocked() {
  try {
    return import.meta.env.MODE === 'web' && localStorage.getItem(exitLock) === '1'
  } catch {
    return false
  }
}
export function unlockAfterLogin() {
  try {
    if (import.meta.env.MODE === 'web') localStorage.removeItem(exitLock)
  } catch {
    /* Storage blocked. No exit lock could be set. */
  }
}
export function exitResult(key: string, user: Session) {
  return request<{ status: 'PENDING' | 'RECORDED' | 'CHANGED' }>(endpoint + '/' + key, {
    headers: { 'X-ClinicFlow-Viewer': user.id }
  })
}
export async function completeExit(user: Session, key: string, prepare?: object) {
  if (prepare)
    localStorage.setItem(
      keysName,
      JSON.stringify([{ key, expires: Date.now() + 24 * 60 * 60 * 1000 }, ...references()])
    )
  localStorage.setItem(exitLock, '1')
  window.dispatchEvent(new Event(exitLock))
  const headers = { 'Content-Type': 'application/json', 'X-CSRF-Token': user.csrfToken, 'X-ClinicFlow-Viewer': user.id }
  try {
    if (prepare)
      await request(endpoint, {
        method: 'POST',
        headers: { ...headers, 'Idempotency-Key': key },
        body: JSON.stringify(prepare)
      })
    await request(endpoint + '/' + key + '/confirm', { method: 'POST', headers, body: '{}' })
    dismissExit(key)
  } catch {
    // An uncertain response is never retried here. End the original session if still online.
    // The original CSRF proof cannot sign out a later occupant of the browser.
    await request('auth/logout', { method: 'POST', headers, body: '{}', signal: AbortSignal.timeout(3000) }).catch(
      () => undefined
    )
  } finally {
    window.location.replace('/login')
  }
}
