import type { Action, Stamp } from '../features/clinical/types'
import type { Session } from '../features/resources/resources'
import { request } from '../utils/http'
import { coursePath } from './medical-record.api'

export function readClinical<T>(url: string, viewer: string, signal: AbortSignal) {
  return request<T>(url, { headers: { 'X-ClinicFlow-Viewer': viewer }, signal })
}

export function deskPost<T>(user: Session, path: string, body: unknown, key?: string, signal?: AbortSignal) {
  return request<T>(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': user.csrfToken,
      'X-ClinicFlow-Viewer': user.id,
      ...(key && { 'Idempotency-Key': key })
    },
    body: JSON.stringify(body),
    ...(signal && { signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]) })
  })
}

function destination(command: Action) {
  const visit = 'visits/' + command.visitId
  switch (command.action) {
    case 'ASSIGN_EXAM':
      return visit + '/assign-examiner'
    case 'SIGN_ORDER':
    case 'REUSE_ORDER':
      return visit + '/confirm-order'
    case 'REQUEST_DRAFT':
    case 'RECALL_DRAFT':
    case 'SUBMIT_DRAFT':
    case 'CLARIFY_DRAFT':
      return visit + '/drafts'
    default:
      return coursePath(command) ?? 'flow'
  }
}

export function sendClinical(user: Session, source: Stamp, command: Action) {
  const { action, visitId, ...params } = command
  const stamp = { expectedRecoveryEpoch: source.epoch, expectedConfigVersion: source.configVersion }
  const post = (path: string, body: object) =>
    request(path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': crypto.randomUUID(),
        'X-CSRF-Token': user.csrfToken,
        'X-ClinicFlow-Viewer': user.id
      },
      body: JSON.stringify(body)
    })
  switch (action) {
    case 'OVERTIME':
    case 'MY_HOURS':
    case 'WORK_PREFERENCES':
      return post('shift/current', { ...stamp, ...command })
    case 'MEASURE':
      return post('visits/' + visitId + '/measurement', { ...stamp, ...params })
    case 'ASSIGN_GUIDE':
    case 'START_GUIDE':
    case 'FINISH_GUIDE':
    case 'TRANSFER_RECORD':
      return post('visits/' + visitId + '/referrals', { ...stamp, action, ...params })
    default:
      return post(destination(command), { ...stamp, command })
  }
}
