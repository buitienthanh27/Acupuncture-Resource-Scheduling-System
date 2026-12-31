import { session } from './session.api'
import type { Session } from '../types/session.type'
import { ApiError, requestResponse } from '../utils/http'

const xlsx = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export function checkWorkbookSession(user: Session, active: Session) {
  if (active.id !== user.id || active.position !== user.position || active.csrfToken !== user.csrfToken) {
    window.dispatchEvent(new Event('clinicflow-expired'))
    throw new ApiError(401, 'UNAUTHENTICATED')
  }
}

export async function readWorkbook(
  path: string,
  user: Session,
  signal: AbortSignal,
  post?: { body: string; csrf: string }
) {
  const response = await requestResponse(path, {
    ...(post && { method: 'POST', body: post.body }),
    headers: {
      'X-ClinicFlow-Viewer': user.id,
      ...(post && { 'Content-Type': 'application/json', 'X-CSRF-Token': post.csrf })
    },
    signal
  })
  if (response.redirected || response.status !== 200 || response.headers.get('Content-Type')?.split(';')[0] !== xlsx)
    throw new Error('Unexpected workbook response')
  const file = await response.blob()
  // Reject redirects to error pages and JSON mislabeled as Excel before creating a download.
  const prefix = await file.slice(0, 4).arrayBuffer()
  if (prefix.byteLength !== 4 || new DataView(prefix).getUint32(0) !== 0x504b0304)
    throw new Error('Invalid workbook header')
  signal.throwIfAborted()
  // A different operator may now own the cookies of this browser profile.
  const current = await session(undefined, signal)
  signal.throwIfAborted()
  checkWorkbookSession(user, current)
  return { file, current }
}
