import { DomainError } from '../../../../shared/domain/exceptions/domain-error.js'

export const roles = ['OWNER','ADMIN','TEAM_LEAD','MEDICAL_LEAD','EXAMINER','FRONT_DESK'] as const
export type Role = typeof roles[number]

const grants = {
  'board:read': ['OWNER', 'ADMIN', 'TEAM_LEAD', 'FRONT_DESK', 'EXAMINER', 'MEDICAL_LEAD'],
  'events:board': ['OWNER', 'ADMIN', 'TEAM_LEAD', 'FRONT_DESK', 'EXAMINER', 'MEDICAL_LEAD'],
  'patients:read': ['OWNER', 'ADMIN', 'TEAM_LEAD', 'FRONT_DESK', 'EXAMINER', 'MEDICAL_LEAD'],
  'resources:read': ['OWNER', 'ADMIN', 'TEAM_LEAD', 'FRONT_DESK', 'EXAMINER', 'MEDICAL_LEAD'],
  'catalog:read': ['OWNER', 'ADMIN', 'TEAM_LEAD', 'FRONT_DESK', 'EXAMINER', 'MEDICAL_LEAD'],
  'intake:write': ['OWNER', 'ADMIN', 'TEAM_LEAD', 'FRONT_DESK'],
  'intake:gate': ['OWNER', 'ADMIN', 'TEAM_LEAD', 'FRONT_DESK'],
  'visits:cancel': ['OWNER', 'ADMIN', 'TEAM_LEAD', 'FRONT_DESK'],
  'intake:extend': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'operating-calendar:manage': ['OWNER', 'ADMIN'],
  'capacity:forecast': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'ops:recovery:review': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'exam:start': ['EXAMINER', 'MEDICAL_LEAD'],
  'exam:complete': ['EXAMINER', 'MEDICAL_LEAD'],
  'diagnosis:confirm': ['EXAMINER', 'MEDICAL_LEAD'],
  'order:verify': ['EXAMINER', 'MEDICAL_LEAD'],
  'diagnosis:review': ['EXAMINER', 'MEDICAL_LEAD'],
  'history:verify': ['EXAMINER', 'MEDICAL_LEAD'],
  'dispatch:evaluate': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'dispatch:commit': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'dispatch:mode': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'queue:presence': ['TEAM_LEAD'],
  'queue:wait': ['TEAM_LEAD'],
  'dispatch:approve-bypass': ['TEAM_LEAD'],
  'incident:transfer': ['TEAM_LEAD'],
  'employees:approve-monitor-limit': ['MEDICAL_LEAD'],
  'incident:approve-transfer': ['MEDICAL_LEAD'],
  'execution:any': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'cleanup:confirm': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'course:ack-overrun': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'execution:correct': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'execution:ack-overdue': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'dispatch:preferences': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'cleanup:reassign': ['TEAM_LEAD'],
  'execution:approve-resume': ['MEDICAL_LEAD'],
  'course:confirm-total': ['EXAMINER', 'MEDICAL_LEAD'],
  'course:close': ['EXAMINER', 'MEDICAL_LEAD'],
  'resources:manage': ['OWNER', 'ADMIN'],
  'users:manage': ['OWNER', 'ADMIN'],
  'employees:duty': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'clinical:draft': ['OWNER', 'ADMIN', 'MEDICAL_LEAD'],
  'clinical:approve': ['MEDICAL_LEAD'],
  'qualifications:approve': ['MEDICAL_LEAD'],
  'scenario-b:approve': ['MEDICAL_LEAD'],
  'reports:read': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'simulations:run': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'reports:daily-execution:export': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'backfill:write': ['OWNER', 'ADMIN', 'TEAM_LEAD', 'FRONT_DESK'],
  'print:operational': ['OWNER', 'ADMIN', 'TEAM_LEAD', 'FRONT_DESK'],
  'history:preview': ['OWNER', 'ADMIN', 'TEAM_LEAD', 'FRONT_DESK'],
  'history:confirm': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'audit:read': ['OWNER', 'ADMIN'],
  'auth:password:change': ['OWNER', 'ADMIN', 'TEAM_LEAD', 'FRONT_DESK', 'EXAMINER', 'MEDICAL_LEAD'],
  'ops:status:read': ['OWNER', 'ADMIN', 'TEAM_LEAD'],
  'ops:backup-configure': ['OWNER', 'ADMIN'],
} satisfies Record<string, Role[]>

export type Permission = keyof typeof grants

export function allowed(current: readonly Role[], permission: Permission) {
  const permitted: readonly Role[] = grants[permission]
  return current.some(r => permitted.includes(r))
}

export interface Principal {
  id: string; roles: Role[]; active: boolean; limited: boolean; temporaryUntil: number | null
  revoked: boolean; expires: number; lastActivity: number; now: number; sessionId: string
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
