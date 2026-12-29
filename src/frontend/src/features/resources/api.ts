import { ApiError, request } from '../../utils/http'
import type { Assignment, Session, Snapshot, command } from './resources'

export { ApiError, request }

export async function session(user?: Session) {
  const next = await request<Session>(
    user ? 'auth/activity' : 'auth/me',
    user ? { method: 'POST', headers: { 'X-CSRF-Token': user.csrfToken } } : {}
  )
  if (next.requiresPasswordChange || !next.csrfToken || !(Math.min(next.expires, next.idleUntil) > Date.now()))
    throw new ApiError(401, 'UNAUTHENTICATED')
  return next
}

export type Version = Pick<Snapshot, 'actorId' | 'configVersion' | 'recoveryEpoch' | 'revision'>

export async function read<T>(path: string) {
  return (await request<{ value: T }>(path)).value
}

export async function readWorkspace<T extends Version>(path: string, user: Pick<Session, 'id'>) {
  const value = await read<T>(path)
  if (!value || value.actorId !== user.id) throw new ApiError(401, 'UNAUTHENTICATED')
  return value
}

export function snapshot(user: Session) {
  return readWorkspace<Snapshot>('resources/stations', user)
}

export function history(bedId: string) {
  return read<Assignment[]>('resources/beds/' + bedId + '/assignments')
}

export function writeIntent(snapshot: Version, method: string, path: string, data: object, reason: string) {
  return {
    method,
    path,
    actorId: snapshot.actorId,
    key: crypto.randomUUID(),
    body: JSON.stringify({
      data,
      reason: reason.trim(),
      expectedConfigVersion: snapshot.configVersion,
      expectedRecoveryEpoch: snapshot.recoveryEpoch
    })
  }
}

export function intent(action: ReturnType<typeof command>, snapshot: Snapshot) {
  return writeIntent(snapshot, action.method, 'resources/' + action.path, action.data, action.reason)
}

export async function save(action: ReturnType<typeof writeIntent>, user: Session) {
  if (action.actorId !== user.id) throw new ApiError(401, 'UNAUTHENTICATED')
  const { method, path, body, key } = action
  const result = await request<{ configVersion: number; pending: boolean; revision: string; value: unknown }>(path, {
    method,
    body,
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': user.csrfToken, 'Idempotency-Key': key }
  })
  if (!result.configVersion) throw new Error('Missing acknowledgement')
  return result
}
