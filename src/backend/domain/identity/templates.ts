import { DomainError } from '../shared/domain-error.js'
import { deliveryGrants, paperGrants, workbookGrants as history, type Position } from './positions.js'

// A template is a ceiling. Explicit grants, qualifications and visit ownership still apply.
export const templateActions: Record<Position, readonly string[]> = {
  RECEPTION: [
    'READ_DETAIL',
    'READ_SHIFT',
    'LOOKUP',
    'CREATE_PATIENT',
    'SUPPLEMENT_IDENTITY',
    'CHECK_IN',
    'DEFER',
    'MEASURE',
    'REUSE_ORDER',
    'MY_HOURS'
  ],
  DISPATCH: [
    'READ_DETAIL',
    'ACK_ISSUE',
    'READ_SHIFT',
    'REFERRAL_TARGETS',
    'INTAKE_GATE',
    'ASSIGN_EXAM',
    'ASSIGN_GUIDE',
    'ALLOCATE',
    'DISPATCH_MODE',
    'RESUME_AUTO',
    'DEFER',
    'ACK_OVERRUN',
    'INTERRUPT',
    'HANDOFF',
    'PROXY_COMPLETE',
    'OVERTIME',
    'MY_HOURS',
    'WORK_PREFERENCES'
  ],
  DOCTOR: [
    'READ_DETAIL',
    'READ_SHIFT',
    'START_EXAM',
    'REQUEST_DRAFT',
    'SIGN_ORDER',
    'FINISH_PENDING',
    'MEASURE',
    'APPROVE_DAY',
    'REVIEW_CATEGORY',
    'APPROVE_RESUME',
    'CLOSE_COURSE',
    'COMPLETE_RECORD',
    'DISCHARGE',
    'SUBMIT_DETAIL',
    'MY_HOURS'
  ],
  GUIDE: ['READ_DETAIL', 'READ_SHIFT', 'START_GUIDE', 'FINISH_GUIDE', 'MEASURE', 'PROXY_COMPLETE', 'MY_HOURS'],
  TECHNICIAN: [
    'READ_DETAIL',
    'REPORT_ISSUE',
    'READ_SHIFT',
    'START_STEP',
    'COMPLETE_STEP',
    'PAUSE_STEP',
    'RESUME_STEP',
    'BED_CONTACT',
    'VACATE',
    'CLEAN',
    'MY_HOURS'
  ],
  RECORDS: [
    'READ_DETAIL',
    'SUBMIT_DRAFT',
    'READ_SHIFT',
    'REFERRAL_TARGETS',
    'TRANSFER_RECORD',
    'REQUEST_DETAIL',
    'COMPLETE_RECORD',
    'DISCHARGE',
    'MY_HOURS'
  ]
}

export interface Template {
  id: string
  position: Position
  name: string
  version: number
  active: boolean
  actions: string[]
}

// Extra actions are selectable only. Adding one here never modifies default
// actions, existing templates, position grants or sessions.
export function selectableActions(position: Position): readonly string[] {
  if (position === 'RECEPTION')
    return [
      ...templateActions.RECEPTION,
      'CORRECT_OWN_RECEPTION',
      'CORRECT_PATIENT_NUMBER',
      'REQUEST_ORDER_VERIFICATION',
      'TRACK_OPEN_COURSES',
      ...history,
      ...paperGrants
    ]
  if (position === 'RECORDS') return [...templateActions.RECORDS, ...history, ...paperGrants, ...deliveryGrants]
  if (position === 'DOCTOR')
    return [
      ...templateActions.DOCTOR,
      'REVIEW_DIAGNOSIS',
      'VERIFY_EXTERNAL_ORDER',
      'REQUEST_DETAIL',
      ...history,
      ...paperGrants,
      'HISTORY_VERIFY',
      'PAPER_VERIFY'
    ]
  if (position === 'DISPATCH')
    return [...templateActions.DISPATCH, 'CLOSE_WITH_PAPER', 'CORRECT_CLOSURE_PAPER', 'ASSIGN_RECORD_CHECK']
  return templateActions[position]
}

export function checkActions(position: Position, actions: string[]) {
  if (!actions.every((a) => selectableActions(position).includes(a))) throw new DomainError('FORBIDDEN')
  if (new Set(actions).size !== actions.length) throw new DomainError('INVALID_DATA')
}
