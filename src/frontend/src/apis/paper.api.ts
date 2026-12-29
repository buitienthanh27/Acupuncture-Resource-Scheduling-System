import type { Session } from '../types/session.type'
import { request } from '../utils/http'

function paperRequest<T>(user: Session, path: string, legacy: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers)
  if (user.position) headers.set('X-ClinicFlow-Viewer', user.id)
  return request<T>(user.position ? 'intake/paper/' + path : legacy, { ...init, headers })
}

export function paperSheet<T>(user: Session) {
  return paperRequest<T>(user, 'print', 'ops/print-sheet')
}
export function paperPatients<T>(user: Session, query: string, signal: AbortSignal) {
  const path = 'patients?q=' + encodeURIComponent(query)
  return paperRequest<T>(user, path, path, { signal })
}
export function paperOptions<T>(user: Session, id: string, signal: AbortSignal) {
  const path = 'options?patientId=' + encodeURIComponent(id)
  return paperRequest<T>(user, path, 'ops/retroactive-sessions/' + path, { signal })
}
export function submitPaper<T>(user: Session, body: { op: 'preview' | 'verify' | 'confirm'; visit: object }) {
  return paperRequest<T>(user, body.op, 'ops/retroactive-sessions', {
    method: 'POST',
    headers: {
      'X-CSRF-Token': user.csrfToken,
      'Content-Type': 'application/json',
      'Idempotency-Key': crypto.randomUUID()
    },
    body: JSON.stringify(body)
  })
}
