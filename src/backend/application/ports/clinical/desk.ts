import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type {
  DispatchConfigurationPort,
  EmployeeDutyPort,
  IntakeDeskPort,
  ResourceCommitPort,
  ResourceMetricsPort
} from '../../contracts/resources.js'
import type { ClosureBlock } from '../../../domain/clinical/course-closure.js'
import type { Course, Visit } from '../../../domain/clinical/intake.js'
import type { RepositoryScope } from '../repository-scope.js'
import type { VisitDependencies } from './intake.js'

export interface Person {
  id: string
  displayName: string
  internalCode: string
  birthYear: number | null
  phoneTail: string | null
  active: boolean
  version: number
  historyReviewRequired: boolean
  course: (Course & { number: number }) | null
  lastAt: number | null
  deferred: { id: string; key: string } | null
}
export interface Waiting extends Visit {
  reservedSessionId: string | null
  bedId: string | null
  used: boolean
  bedCode?: string | null
  displayName: string
  internalCode: string
  birthYear: number | null
  phoneTail: string | null
  examId: string | null
  examinerId: string | null
  examDeskId: string | null
  started: number | null
  due: number | null
  courseVersion: number
  completed: number
  total: number | null
  acknowledged: boolean
}
export interface Hold {
  id: string
  start: number
  end: number | null
  kind: string
  plannedExamId: string | null
}
export interface ExamStart {
  examinerId: string
  examDeskId: string
  started: number
  due: number
  policyVersion: number
  staffBuffer: number
  deskBuffer: number
}
export interface Examination extends ExamStart {
  id: string
}
export interface DeskStore {
  people(term: string): Promise<Person[]>
  queue(): Promise<Waiting[]>
  holds(at: number): Promise<Hold[]>
  start(visit: Visit, exam: ExamStart, examId: string): Promise<void>
  running(visit: Visit): Promise<Examination>
  finish(visit: Visit, exam: Examination, at: number, actor: string, result: string): Promise<void>
  lockUnused(visitId: string, sessionId: string, bedId: string): Promise<void>
  releaseUnused(sessionId: string, actor: string, at: number): Promise<void>
  changePresence(visit: Visit): Promise<void>
  requireExam(visit: Visit, id: string, actor: string, now: number, reason: string): Promise<void>
  acknowledge(visit: Visit, course: Course, actor: string, at: number, reason: string): Promise<void>
  closureBlock(courseId: string, mode?: 'preview'): Promise<ClosureBlock | null>
  close(course: Course, actor: string, now: number): Promise<void>
}
export interface DeskDependencies extends VisitDependencies {
  desk: RepositoryScope<DeskStore>
  resources: IntakeDeskPort<Tx> &
    ResourceMetricsPort<Tx> &
    DispatchConfigurationPort<Tx> &
    ResourceCommitPort<Tx> &
    Pick<EmployeeDutyPort<Tx>, 'readDuty'>
}
