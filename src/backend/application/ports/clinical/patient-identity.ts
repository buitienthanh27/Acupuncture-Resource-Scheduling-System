import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { IdentityInput, IdentityMatch } from '../../../domain/clinical/patient-identity.js'
import type { Course } from '../../../domain/clinical/intake.js'
import type { CourseTrackingQuery, PatientActivityQuery } from '../../contracts/clinical-flow.js'
import type { ExecutionParticipant } from '../../contracts/reporting.js'

export type ActivityVisit = {
  visitId: string
  day: string
  status: string
  arrivedAt: number
  examiner: string | null
  examStarted: number | null
  examFinished: number | null
  courseNo: number
  dischargedAt: number | null
  dischargedBy: string | null
}
export type TrackedCourse = {
  courseId: string
  patientCode: string
  patientName: string
  kind: 'STARTED' | 'NOT_STARTED'
  day: string
}

export interface DirectoryRow {
  id: string
  internalCode: string
  displayName: string
  version: number
  birthYear: number | null
  birthDate: string | null
  phoneTail: string | null
  active: boolean
  historyReviewRequired: boolean
  course: Course | null
  hasNumber: boolean
  currentVisit: { id: string; status: string } | null
  days: string[]
}
export interface PatientIdentities {
  matches(
    tx: Tx,
    name: string,
    phone?: string,
    nationalId?: string,
    page?: { after: string | null; limit: number }
  ): Promise<(IdentityMatch & { internalCode: string })[]>
  attach(tx: Tx, id: string, data: IdentityInput): Promise<void>
  supplement(tx: Tx, id: string, version: number, data: IdentityInput): Promise<number>
  correctNumber(tx: Tx, actor: string, id: string, version: number, number: string): Promise<number>
  directory(
    tx: Tx,
    key: string,
    offset: number,
    limit: number,
    showDays: boolean,
    afterCode?: string
  ): Promise<DirectoryRow[]>
  activity(tx: Tx, query: PatientActivityQuery): Promise<{ visits: ActivityVisit[]; people: ExecutionParticipant[] }>
  trackCourses(tx: Tx, query: CourseTrackingQuery, now: number): Promise<TrackedCourse[]>
}
