import type { UnitOfWork } from '../../domain/shared/unit-of-work.js'
import type { Permission, Principal, Role } from '../../domain/identity/permissions.js'
import type { RepositoryScope } from './repository-scope.js'

export interface UserData {
  username: string
  displayName: string
  employeeId: string | null
  roles: Role[]
}
export interface Account extends UserData {
  id: string
  active: boolean
  limited: boolean
  hash: string
  until: number | null
  recoveryHash: string | null
  recoveryEpoch: string | null
  now: number
  locked: boolean
  version: number
}
export interface Command {
  actor: string
  key: string
  epoch: string
  operation: string
  payload: unknown
  reason: string
  expectedConfigVersion: number
}
export interface Receipt {
  value: unknown
  revision: string
  configVersion: number
  pending: boolean
}
export interface Audit {
  actor: string
  event: string
  reason: string
  at: number
  before: unknown
  after: unknown
  entity?: string
  entityType?:
    | 'DISCHARGE_EXPORT'
    | 'KPI_EXPORT'
    | 'SERVICE_VALUE'
    | 'DAILY_EXPORT'
    | 'session'
    | 'dispatch'
    | 'patient'
    | 'intake'
    | 'visit'
    | 'course'
    | 'shift'
    | 'position_template'
  requestId?: string
}
export interface PasswordHasher {
  hash(password: string): Promise<string>
  verify(password: string, encoded: string): Promise<boolean>
  random(): string
  digest(value: string): string
}
export type SessionLock = 'none' | 'share' | 'update-account'
export interface SessionAuthenticator {
  session(digest: string, lock: SessionLock): Promise<Principal | null>
}
export interface AuditWriter {
  audit(event: Audit, roles: Role[]): Promise<void>
  hasDailyExport(days: string[]): Promise<boolean>
  historyProof(key: string): Promise<{ actor: string; at: number; after: unknown } | null>
}
export interface IdempotencyStore {
  findReceipt(command: Command): Promise<Receipt | null>
  claim(command: Command): Promise<Receipt | null>
  remember(command: Command, result: Receipt): Promise<void>
}

export interface Store extends SessionAuthenticator, AuditWriter, IdempotencyStore {
  approvedReviewer(epoch: string, id: string): Promise<boolean>
  account(by: 'id' | 'username', value: string): Promise<Account | null>
  list(): Promise<(UserData & { id: string; active: boolean; version: number })[]>
  binding(lock: boolean): Promise<{ id: string; epoch: string; recovery: boolean }>
  create(
    data: UserData,
    hash: string,
    actor: string | null,
    recovery?: { digest: string; epoch: string }
  ): Promise<string>
  update(id: string, data: UserData, active: boolean, actor: string): Promise<void>
  password(id: string, hash: string, temporary: boolean): Promise<void>
  recoveryCode(id: string, digest: string, epoch: string): Promise<void>
  issue(id: string, hash: string, expires: number, epoch: string): Promise<void>
  revoke(id: string, sessionId?: string): Promise<void>
  touch(sessionId: string): Promise<void>
  loginAttempt(id: string, success: boolean, threshold: number, durationMs: number): Promise<void>
}

export interface Dependencies {
  uow: UnitOfWork
  scope: RepositoryScope<Store>
  secrets: PasswordHasher
  datasetId: string
  failureLimit: number
  cooldownMs: number
  revokeStreams(userId: string, sessionId?: string): void
}
export interface Authorization {
  permission?: Permission
  limited?: boolean
  updateAccount?: boolean
}
