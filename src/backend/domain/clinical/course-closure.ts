import { clinicDate, dayNumber } from '../shared/clinic-date.js'
import { requireFact } from './intake.js'

export type ClosureOutcome = 'COMPLETE' | 'EARLY_STOP' | 'TRANSFER'
export type ClosureBlock = 'VISIT' | 'TREATMENT' | 'CLEANUP' | 'SESSION_COUNT' | 'RESOURCE' | 'RECORD_CHECK'
type DecisionInput = { decision: string; destination?: string | undefined } & (
  | { action: 'CLOSE_COURSE'; outcome?: ClosureOutcome | undefined }
  | {
      action: 'CLOSE_WITH_PAPER' | 'CORRECT_CLOSURE_PAPER'
      signedBy: string
      signedOn: string
      originalSeen: boolean
      outcome: ClosureOutcome
    }
)
type Progress = { completed: number; total: number | null; signerId: string | null }
type Recorder = { position: string; accountId: string; employeeId: string | null; mayCloseCourse: boolean }

// A paper's clinical signature and its entry at the desk are separate events.
export function closureDecision(course: Progress, actor: Recorder, input: DecisionInput, now: number) {
  const reached = course.total !== null && course.completed >= course.total
  // Older direct commands omit the outcome. The web form sends an explicit choice.
  const outcome = input.outcome ?? (reached ? 'COMPLETE' : 'EARLY_STOP')
  requireFact(input.decision.trim() && (outcome !== 'COMPLETE' || reached), 'INVALID_CLOSURE')
  requireFact(
    input.destination === undefined || (outcome === 'TRANSFER' && input.destination.trim()),
    'INVALID_CLOSURE'
  )
  const fields = { decision: input.decision, outcome, destination: input.destination }
  const today = clinicDate(now)
  if (input.action === 'CLOSE_COURSE') {
    requireFact(actor.position === 'DOCTOR' && actor.mayCloseCourse && actor.employeeId, 'FORBIDDEN')
    requireFact(course.signerId === actor.accountId, 'WORK_NOT_FOUND')
    return { ...fields, source: 'DOCTOR' as const, signedBy: actor.accountId, signedOn: today }
  }
  requireFact(actor.position === 'DISPATCH', 'FORBIDDEN')
  requireFact(input.originalSeen && input.signedBy && dayNumber(input.signedOn) <= dayNumber(today), 'INVALID_CLOSURE')
  return { ...fields, source: 'SIGNED_PAPER' as const, signedBy: input.signedBy, signedOn: input.signedOn }
}

export function assertCourseCanClose(status: string, block: ClosureBlock | null) {
  requireFact(status === 'ACTIVE', 'INACTIVE_COURSE')
  requireFact(!block, 'COURSE_WORK_OPEN')
}
