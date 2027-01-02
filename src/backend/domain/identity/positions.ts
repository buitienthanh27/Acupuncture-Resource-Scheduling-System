import { DomainError } from '../shared/domain-error.js'

// Work positions are independent of legacy login roles. The calling use case
// supplies current server-side grants for one account, never client claims.
export const positions = ['RECEPTION', 'DISPATCH', 'DOCTOR', 'GUIDE', 'TECHNICIAN', 'RECORDS'] as const
export type Position = (typeof positions)[number]
export const deliveryGrants = [
  'ENTRY_METHOD_READ',
  'ENTRY_METHOD_CONFIRM',
  'ENTRY_EMPLOYEE_READ',
  'ENTRY_EMPLOYEE_CONFIRM',
  'ENTRY_TIME_READ',
  'ENTRY_TIME_CONFIRM',
  'PERIOD_LIST',
  'PERIOD_ISSUE',
  'PERIOD_DOWNLOAD'
] as const
export const paperGrants = ['PAPER_PRINT', 'PAPER_PREVIEW', 'PAPER_CONFIRM'] as const
export const workbookGrants = [
  'HISTORY_TEMPLATE',
  'HISTORY_UPLOAD',
  'HISTORY_PREVIEW',
  'HISTORY_CONFIRM',
  'HISTORY_ERRORS'
] as const
export type SpecialGrant =
  | (typeof deliveryGrants)[number]
  | (typeof paperGrants)[number]
  | 'PAPER_VERIFY'
  | (typeof workbookGrants)[number]
  | 'HISTORY_VERIFY'
  | 'MEASURE'
  | 'REVIEW_CATEGORY'
  | 'COMPLETE_RECORD'
  | 'CONFIRM_FOR_OTHER'
  | 'RECORD_DISCHARGE'
  | 'CLOSE_COURSE'
  | 'APPROVE_RESUME'
  | 'INTERRUPT'
  | 'ACK_OVERRUN'
  | 'DISPATCH_MODE'
  | 'RESUME_AUTO'

export const personalGrants: Record<Position, readonly SpecialGrant[]> = {
  RECEPTION: ['MEASURE', ...workbookGrants, ...paperGrants],
  GUIDE: ['MEASURE', 'CONFIRM_FOR_OTHER'],
  TECHNICIAN: [],
  DISPATCH: ['DISPATCH_MODE', 'RESUME_AUTO', 'INTERRUPT', 'ACK_OVERRUN', 'CONFIRM_FOR_OTHER'],
  DOCTOR: [
    ...workbookGrants,
    ...paperGrants,
    'HISTORY_VERIFY',
    'PAPER_VERIFY',
    'MEASURE',
    'REVIEW_CATEGORY',
    'APPROVE_RESUME',
    'CLOSE_COURSE',
    'COMPLETE_RECORD',
    'RECORD_DISCHARGE'
  ],
  RECORDS: [...workbookGrants, ...paperGrants, ...deliveryGrants, 'COMPLETE_RECORD', 'RECORD_DISCHARGE']
}

export interface PositionGrant {
  position: Position
  permissions: readonly SpecialGrant[]
  actions?: readonly string[] | null
}

export interface EmployeeLink {
  accountId: string
  employeeId: string
  active: boolean
  canExamine: boolean
  canTreat: boolean
  medicalStaff: boolean
}

export function selectPosition(
  accountId: string,
  grants: readonly PositionGrant[],
  position: Position,
  link: EmployeeLink | null
) {
  const matching = grants.filter((g) => g.position === position)
  const selected = matching[0]
  if (!accountId.trim() || !selected || matching.length !== 1) throw new DomainError('FORBIDDEN')
  if (link && (link.accountId !== accountId || !link.employeeId.trim() || !link.active)) {
    throw new DomainError('INVALID_EMPLOYEE_LINK')
  }
  if (
    (position === 'GUIDE' && !link) ||
    (position === 'DOCTOR' && !link?.canExamine) ||
    (position === 'TECHNICIAN' && !link?.canTreat)
  ) {
    throw new DomainError('INVALID_EMPLOYEE_LINK')
  }
  const has = (action: SpecialGrant) =>
    selected.permissions.includes(action) &&
    (!selected.actions ||
      selected.actions.includes(
        action === 'CONFIRM_FOR_OTHER' ? 'PROXY_COMPLETE' : action === 'RECORD_DISCHARGE' ? 'DISCHARGE' : action
      ))
  const delivery = position === 'RECORDS' ? deliveryGrants.filter(has) : []
  const paper = personalGrants[position].filter((key) => key.startsWith('PAPER_') && has(key))
  const workbook = personalGrants[position].filter((key) => key.startsWith('HISTORY_') && has(key))
  return {
    ...(delivery.length ? { delivery } : {}),
    ...(paper.length ? { paper } : {}),
    ...(workbook.length ? { workbook } : {}),
    ...(selected.actions
      ? {
          actions: selected.actions.filter((key) =>
            key.startsWith('ENTRY_') || key.startsWith('PERIOD_')
              ? delivery.some((g) => g === key)
              : key.startsWith('PAPER_')
                ? paper.some((p) => p === key)
                : !key.startsWith('HISTORY_') || workbook.some((w) => w === key)
          )
        }
      : {}),
    accountId,
    position,
    employeeId: link?.employeeId ?? null,
    canMeasure: ['DOCTOR', 'GUIDE', 'RECEPTION'].includes(position) && !!link?.medicalStaff && has('MEASURE'),
    mayCloseCourse: position === 'DOCTOR' && has('CLOSE_COURSE'),
    mayApproveResume: position === 'DOCTOR' && has('APPROVE_RESUME'),
    mayChangeMode: position === 'DISPATCH' && has('DISPATCH_MODE'),
    mayResumeAuto: position === 'DISPATCH' && has('RESUME_AUTO'),
    mayInterrupt: position === 'DISPATCH' && has('INTERRUPT'),
    mayAckOverrun: position === 'DISPATCH' && has('ACK_OVERRUN'),
    mayRecordDischarge: (position === 'DOCTOR' || position === 'RECORDS') && has('RECORD_DISCHARGE'),
    mayReviewCategory: position === 'DOCTOR' && has('REVIEW_CATEGORY'),
    mayCompleteRecord: (position === 'DOCTOR' || position === 'RECORDS') && has('COMPLETE_RECORD'),
    mayConfirmForOther: (position === 'DISPATCH' || position === 'GUIDE') && has('CONFIRM_FOR_OTHER')
  } as const
}

export type ActivePosition = ReturnType<typeof selectPosition>

// A position alone cannot authorize work assigned to a different person.
// Qualification and the assignment version are rechecked separately on commit.
export function requireAssignedPosition(
  actor: ActivePosition,
  required: 'GUIDE' | 'DOCTOR' | 'TECHNICIAN',
  assignedEmployeeId: string
) {
  if (actor.position !== required || actor.employeeId !== assignedEmployeeId || !assignedEmployeeId.trim()) {
    throw new DomainError('FORBIDDEN')
  }
}

export function requireRecordRecipient(dedicatedDesk: boolean, recipient: ActivePosition | null) {
  const required = dedicatedDesk ? 'RECORDS' : 'DOCTOR'
  if (recipient?.position !== required || !recipient.mayCompleteRecord) {
    throw new DomainError('RECORD_RECIPIENT_REQUIRED')
  }
  return recipient.accountId
}
