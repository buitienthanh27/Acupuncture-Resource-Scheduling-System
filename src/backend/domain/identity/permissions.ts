import { DomainError } from '../shared/domain-error.js'

export const roles = ['OWNER','ADMIN','TEAM_LEAD'] as const
export type Role = typeof roles[number]

const management: readonly Role[] = ['OWNER','ADMIN']
export const grants = {
  'board:read': roles,
  'events:board': roles,
  'patients:read': roles,
  'resources:read': roles,
  'catalog:read': roles,
  'intake:write': roles,
  'intake:gate': roles,
  'visits:cancel': roles,
  'intake:extend': roles,
  'operating-calendar:manage': management,
  'capacity:forecast': roles,
  'ops:recovery:review': roles,
  'exam:start': roles,
  'exam:complete': roles,
  'diagnosis:confirm': roles,
  'order:verify': roles,
  'diagnosis:review': roles,
  'history:verify': roles,
  'dispatch:evaluate': roles,
  'dispatch:commit': roles,
  'dispatch:mode': roles,
  'queue:presence': roles,
  'queue:wait': roles,
  'dispatch:approve-bypass': roles,
  'incident:transfer': roles,
  'employees:approve-monitor-limit': management,
  'incident:approve-transfer': roles,
  'execution:any': roles,
  'cleanup:confirm': roles,
  'course:ack-overrun': roles,
  'execution:correct': roles,
  'execution:ack-overdue': roles,
  'dispatch:preferences': management,
  'cleanup:reassign': roles,
  'execution:approve-resume': roles,
  'course:confirm-total': roles,
  'course:close': roles,
  'resources:manage': management,
  'users:manage': management,
  'employees:duty': roles,
  'clinical:draft': management,
  'clinical:approve': management,
  'qualifications:approve': management,
  'scenario-b:approve': management,
  'reports:read': roles,
  'simulations:run': roles,
  'reports:daily-execution:export': roles,
  'backfill:write': roles,
  'print:operational': roles,
  'history:preview': roles,
  'history:confirm': roles,
  'audit:read': management,
  'auth:password:change': roles,
  'ops:status:read': roles,
  'ops:backup-configure': management,
} satisfies Record<string, readonly Role[]>

export type Permission = keyof typeof grants

export function allowed(current: readonly Role[], permission: Permission) {
  const permitted: readonly Role[] = grants[permission]
  return current.some(r => permitted.includes(r))
}

export interface Principal {
  id: string; roles: Role[]; active: boolean; limited: boolean; temporaryUntil: number | null
  displayName?:string; revoked: boolean; expires: number; lastActivity: number; now: number; sessionId: string
}
export const idleMs = 30 * 60000
export const absoluteMs = 10 * 3600000
export const temporaryMs = 24 * 3600000

export function validate(s: Principal | null, permission?: Permission, limited = false): Principal {
  if (!s || s.revoked || !s.active || s.now >= s.expires || s.now >= s.lastActivity + idleMs ||
    (s.limited && (!s.temporaryUntil || s.now >= s.temporaryUntil))) throw new DomainError('UNAUTHENTICATED')
  if ((s.limited && !limited && permission !== 'auth:password:change')
    || (permission && !allowed(s.roles, permission))) throw new DomainError('FORBIDDEN')
  return s
}

export function protectOwner(current: readonly Role[], proposed: readonly Role[]) {
  if (current.includes('OWNER') || proposed.includes('OWNER')) throw new DomainError('FORBIDDEN')
}
