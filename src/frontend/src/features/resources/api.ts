import {clientHeaders} from '../account/client'
import type { Assignment, Session, Snapshot, command } from './resources'

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, readonly fields: string[] = []) { super(code) }
}

let renewal:Promise<boolean>|undefined
function renew(){
  async function rotate(){
    const options={headers:clientHeaders(),cache:'no-store' as const,credentials:'same-origin' as const,signal:AbortSignal.timeout(10000)}
    const proof=await fetch('/api/v1/auth/csrf',options)
    if(!proof.ok)return false
    const {csrfToken}=await proof.json()
    if(!csrfToken)return false
    return (await fetch('/api/v1/auth/refresh',{...options,method:'POST',headers:clientHeaders({'X-CSRF-Token':csrfToken})})).ok
  }
  // Serialize rotations across tabs as well as concurrent requests within one tab.
  return renewal??=(navigator.locks?navigator.locks.request('clinicflow-session',rotate):rotate())
    .finally(()=>{renewal=undefined})
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const send = () => fetch('/api/v1/' + path, {
    credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(12000), ...init,
    ...(import.meta.env.MODE==='web'?{headers:clientHeaders(init.headers)}:{}),
  })
  let response=await send()
  // This marker is only set before dispatch. Never retry an ambiguous command or replace its CSRF proof.
  if(import.meta.env.MODE==='web'&&response.status===401&&response.headers.get('X-ClinicFlow-Renew')==='1'&&await renew())
    response=await send()
  if (!response.ok) {
    if(response.status===401&&!['auth/login','auth/owner/recover','auth/change-password','auth/owner/recovery-code','auth/me'].includes(path))
      window.dispatchEvent(new Event('clinicflow-expired'))
    const payload = await response.json().catch(() => null)
    const code=payload?.error?.code
    if(import.meta.env.MODE==='web'&&['WRONG_CLINIC','STATION_NOT_AUTHORIZED','INCOMPATIBLE_PROTOCOL'].includes(code))
      window.dispatchEvent(new CustomEvent('clinicflow-endpoint',{detail:code}))
    const details = payload?.error?.details
    const fields = Array.isArray(details) ? details.flatMap(item => typeof item?.field === 'string' ? [item.field] : []) : []
    throw new ApiError(response.status, payload?.error?.code ?? 'UNAVAILABLE', fields)
  }
  if(response.status===204)return undefined as T
  return response.json()
}

export async function session(user?: Session) {
  const next = await request<Session>(user ? 'auth/activity' : 'auth/me', user ?
    { method: 'POST', headers: { 'X-CSRF-Token': user.csrfToken } } : {})
  if (next.requiresPasswordChange || !next.csrfToken || !(Math.min(next.expires, next.idleUntil) > Date.now()))
    throw new ApiError(401, 'UNAUTHENTICATED')
  return next
}

export type Version = Pick<Snapshot, 'actorId' | 'configVersion' | 'recoveryEpoch' | 'revision'>

export async function read<T>(path: string) {
  return (await request<{ value: T }>(path)).value
}

export async function readWorkspace<T extends Version>(path: string, user: Session) {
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
  return { method, path, actorId: snapshot.actorId, key: crypto.randomUUID(), body: JSON.stringify({
    data, reason: reason.trim(), expectedConfigVersion: snapshot.configVersion, expectedRecoveryEpoch: snapshot.recoveryEpoch,
  }) }
}

export function intent(action: ReturnType<typeof command>, snapshot: Snapshot) {
  return writeIntent(snapshot, action.method, 'resources/' + action.path, action.data, action.reason)
}

export async function save(action: ReturnType<typeof writeIntent>, user: Session) {
  if (action.actorId !== user.id) throw new ApiError(401, 'UNAUTHENTICATED')
  const { method, path, body, key } = action
  const result = await request<{ configVersion: number; pending: boolean; revision: string; value: unknown }>(path, {
    method, body, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': user.csrfToken, 'Idempotency-Key': key },
  })
  if (!result.configVersion) throw new Error('Missing acknowledgement')
  return result
}
