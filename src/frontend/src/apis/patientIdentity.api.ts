import type { Session } from '../types/session.type'
import type { Review } from '../types/patientIdentity.type'
import type { ImageState, IdentityTarget, ImageEvent, ImageCommand, ScanFields } from '../types/patientIdentity.type'
import { deskPost } from './clinical.api'
import { requestResponse } from '../utils/http'

export const reviewScan = (user: Session, fields: ScanFields, qrVersion: number, signal: AbortSignal) =>
  deskPost<Review>(user, 'patients/duplicate-review', { ...fields, qrVersion }, undefined, signal)
export const imageAccess = (user: Session, target: IdentityTarget, signal: AbortSignal) =>
  deskPost<ImageState>(user, 'patient-images/access', target, undefined, signal)
export const imageHistory = (user: Session, target: IdentityTarget, signal: AbortSignal) =>
  deskPost<ImageEvent[]>(user, 'patient-images/history', target, undefined, signal)
export const imageChange = (
  user: Session,
  target: IdentityTarget,
  imageVersion: number,
  command: ImageCommand,
  signal: AbortSignal
) =>
  deskPost<{ version: number }>(
    user,
    'patient-images/change',
    { ...target, imageVersion, ...command },
    undefined,
    signal
  )
export async function imageRead(
  user: Session,
  target: IdentityTarget,
  imageVersion: number,
  size: 'VIEW' | 'THUMBNAIL',
  signal: AbortSignal
) {
  const response = await requestResponse('patient-images/read', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': user.csrfToken, 'X-ClinicFlow-Viewer': user.id },
    body: JSON.stringify({ ...target, imageVersion, size }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)])
  })
  if (response.headers.get('content-type') !== 'image/png') throw Error('INVALID_DATA')
  return response.blob()
}
