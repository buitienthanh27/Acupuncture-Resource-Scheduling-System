import { DomainError } from '../shared/domain-error.js'

// Adding a login role must never add it to existing desk permissions.
const desk = Object.freeze(['OWNER', 'ADMIN', 'TEAM_LEAD'] as const)
export const roles = [...desk] as const
export type Role = (typeof roles)[number]

const management: readonly Role[] = Object.freeze(['OWNER', 'ADMIN'] as const)
export const grants = {
  'board:read': desk,
  'events:board': desk,
  'patients:read': desk,
  'resources:read': desk,
  'catalog:read': desk,
  'intake:write': desk,
  'intake:gate': desk,
  'visits:cancel': desk,
  'intake:extend': desk,
  'operating-calendar:manage': management,
  'capacity:forecast': desk,
  'ops:recovery:review': desk,
  'exam:start': desk,
  'exam:complete': desk,
  'diagnosis:confirm': desk,
  'order:verify': desk,
  'diagnosis:review': desk,
  'history:verify': desk,
  'dispatch:evaluate': desk,
  'dispatch:commit': desk,
  'dispatch:mode': desk,
  'queue:presence': desk,
  'queue:wait': desk,
  'dispatch:approve-bypass': desk,
  'incident:transfer': desk,
  'employees:approve-monitor-limit': management,
  'incident:approve-transfer': desk,
  'execution:any': desk,
  'cleanup:confirm': desk,
  'course:ack-overrun': desk,
  'execution:correct': desk,
  'execution:ack-overdue': desk,
  'dispatch:preferences': management,
  'cleanup:reassign': desk,
  'execution:approve-resume': desk,
  'course:confirm-total': desk,
  'course:close': desk,
  'resources:manage': management,
  'users:manage': management,
  'employees:duty': desk,
  'clinical:draft': management,
  'clinical:approve': management,
  'qualifications:approve': management,
  'scenario-b:approve': management,
  'reports:read': desk,
  'reports:service-values:read': management,
  'simulations:run': desk,
  'reports:daily-execution:export': desk,
  'backfill:write': desk,
  'print:operational': desk,
  'history:preview': desk,
  'history:confirm': desk,
  'audit:read': management,
  'auth:password:change': desk,
  'ops:status:read': desk,
  'ops:backup-configure': management
} satisfies Record<string, readonly Role[]>

export type Permission = keyof typeof grants

export function allowed(current: readonly Role[], permission: Permission) {
  const permitted: readonly Role[] = grants[permission]
  return current.some((r) => permitted.includes(r))
}

export interface Principal {
  id: string
  roles: Role[]
  active: boolean
  limited: boolean
  temporaryUntil: number | null
  displayName?: string
  revoked: boolean
  expires: number
  lastActivity: number
  now: number
  sessionId: string
}
export const idleMs = 30 * 60000
export const absoluteMs = 10 * 3600000
export const temporaryMs = 24 * 3600000

export function validate(s: Principal | null, permission?: Permission, limited = false): Principal {
  if (
    !s ||
    s.revoked ||
    !s.active ||
    s.now >= s.expires ||
    s.now >= s.lastActivity + idleMs ||
    (s.limited && (!s.temporaryUntil || s.now >= s.temporaryUntil))
  )
    throw new DomainError('UNAUTHENTICATED')
  if (
    (s.limited && !limited && permission !== 'auth:password:change') ||
    (permission && !(s.limited && permission === 'auth:password:change') && !allowed(s.roles, permission))
  )
    throw new DomainError('FORBIDDEN')
  return s
}

export function protectOwner(current: readonly Role[], proposed: readonly Role[]) {
  if (current.includes('OWNER') || proposed.includes('OWNER')) throw new DomainError('FORBIDDEN')
}
