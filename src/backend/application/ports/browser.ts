import type { SpecialGrant } from '../../domain/identity/positions.js'
import type { Template } from '../../domain/identity/templates.js'
import type { TransactionContext } from '../../domain/shared/transaction-context.js'

export type BrowserSession = {
  digest: string
  id: string
  user: string
  fingerprint: string | null
  position: string | null
  expires: number
  idleUntil: number
  used: boolean
  valid: boolean
}
export interface TokenStore {
  find(tx: TransactionContext, key: 'session' | 'refresh', digest: string): Promise<BrowserSession | null>
  replace(tx: TransactionContext, id: string, old: string | null, next: string): Promise<void>
  revoke(tx: TransactionContext, id: string): Promise<void>
}
export type AccessClaims = { sub: string; sid: string; station: string | null; exp: number; management?: true }
export interface TokenCodec {
  verify(value: string): AccessClaims | null
  issue(session: BrowserSession): { token: string; expires: number }
  csrf(hash: string): string
}

export type Member = {
  userId: string
  version: number
  position: Template['position']
  templateId: string | null
  employeeId: string | null
}
export interface Templates {
  list(tx: TransactionContext): Promise<{ templates: Template[]; members: Member[] }>
  lock(tx: TransactionContext, id: string): Promise<Template | undefined>
  create(tx: TransactionContext, t: Template): Promise<Template>
  save(tx: TransactionContext, t: Template): Promise<Template>
  member(tx: TransactionContext, id: string, position: Template['position']): Promise<Member | undefined>
  assign(tx: TransactionContext, userId: string, t: Template, actor: string): Promise<void>
  affected(tx: TransactionContext, id: string): Promise<string[]>
}

export interface AssignmentInput {
  position: Template['position']
  permissions: SpecialGrant[]
  medicalStaff: boolean
  templateId: string | null
  templateVersion: number | null
}
export interface WebAdmin {
  suspend(tx: TransactionContext, id: string): Promise<void>
  directory(tx: TransactionContext): Promise<unknown[]>
  grants(tx: TransactionContext, id: string): Promise<AssignmentInput[]>
  replace(tx: TransactionContext, id: string, grants: AssignmentInput[], actor: string): Promise<void>
  sessions(tx: TransactionContext, epoch: string, current: string): Promise<unknown[]>
  revoke(tx: TransactionContext, epoch: string, id: string): Promise<{ user: string } | undefined>
}
