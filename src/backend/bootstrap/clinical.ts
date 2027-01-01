import { composeServiceCapture } from './service-capture.js'
import type { InvalidateDaily } from '../application/ports/clinical/execution.js'
import type { TransactionContext } from '../domain/shared/transaction-context.js'
import type { ResourceActions } from '../application/contracts/resources.js'
import { composeScheduling } from './scheduling.js'
import { randomUUID } from 'node:crypto'
import { PgPatientScope } from '../infrastructure/repositories/clinical/patients.js'
import { CreatePatient, SearchPatient, UpdatePatient, ReadPatient } from '../application/use-cases/patients/patients.js'
import { ImportPatientsCsv } from '../application/use-cases/patients/import-patients.js'
import { patientRouter } from '../presentation/routers/patients.js'
import { CheckInPatientVisit, CancelWaitingVisit } from '../application/use-cases/patients/visits.js'
import { ToggleIntakeGate, ExtendIntake, RevokeIntake } from '../application/use-cases/patients/windows.js'
import { PgVisitScope } from '../infrastructure/repositories/clinical/visits.js'
import type { OrderDependencies } from '../application/ports/clinical/orders.js'
import { PgHistoryImport } from '../infrastructure/repositories/clinical/history-import.js'
import { PreviewTreatmentHistory, ConfirmTreatmentHistory } from '../application/use-cases/patients/history-import.js'
import { historyTemplate, readHistoryWorkbook } from '../infrastructure/excel/history-workbook.js'
import { PgOrders } from '../infrastructure/repositories/clinical/orders.js'
import { ReadPatientTimeline, ConfirmPatientDiagnosis } from '../application/use-cases/treatments/diagnoses.js'
import { GetMethodEligibility } from '../application/use-cases/treatments/eligibility.js'
import { ReadOrderReview, ReviewOrder } from '../application/use-cases/treatments/review-order.js'
import { ReadOrderOptions, ConfirmOrder } from '../application/use-cases/treatments/orders.js'
import { PgDeskScope } from '../infrastructure/repositories/clinical/desk.js'
import { ReadIntakeDesk } from '../application/use-cases/patients/read-desk.js'
import { ConfirmPresence, ReleaseWaitingBed } from '../application/use-cases/patients/desk-actions.js'
import {
  StartInitialExam,
  FinishExamPendingDetails,
  RequireInitialExam
} from '../application/use-cases/examinations/initial-exams.js'
import { AcknowledgeCourseOverrun, CloseCourse } from '../application/use-cases/treatments/courses.js'
import { RecordRetroactiveSession } from '../application/use-cases/patients/record-retroactive-session.js'
import type { ImportDependencies } from '../application/ports/clinical/history-import.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'

type ClinicalBindings = Pick<
  ImportDependencies,
  'security' | 'proof' | 'resources' | 'windows' | 'digest' | 'revisions' | 'publish' | 'notifyFailure'
> & { resources: ResourceActions<TransactionContext>; invalidateDaily: InvalidateDaily }

export function composeOrders(uow: PgUnitOfWork, deps: Omit<ClinicalBindings, 'proof' | 'invalidateDaily'>) {
  const patients: OrderDependencies = {
    ...deps,
    uow,
    uid: randomUUID,
    orders: new PgOrders(uow.resolve),
    desk: new PgDeskScope(uow.resolve, composeServiceCapture(uow.resolve)),
    visits: new PgVisitScope(uow.resolve),
    patients: new PgPatientScope(uow.resolve)
  }
  return patients
}

export function composeClinical(
  uow: PgUnitOfWork,
  bindings: ClinicalBindings,
  authenticate: (review?: boolean) => Promise<string | null>,
  denied: (requestId: string) => Promise<void>,
  verify?: () => Promise<void>
) {
  const { proof, invalidateDaily, ...deps } = bindings
  const { security, digest } = deps
  const patients = composeOrders(uow, deps)
  const history = { ...patients, invalidateDaily, history: new PgHistoryImport(uow.resolve), proof }
  const router = patientRouter(
    {
      history: {
        paper: new RecordRetroactiveSession(history),
        preview: new PreviewTreatmentHistory(history),
        confirm: new ConfirmTreatmentHistory(history),
        read: readHistoryWorkbook,
        digest,
        authorize: (actor, permission) => uow.run((tx) => security.require(tx, actor, permission)),
        async template(actor) {
          await uow.run((tx) => security.require(tx, actor, 'history:preview'))
          return historyTemplate()
        }
      },
      timeline: new ReadPatientTimeline(patients),
      diagnosis: new ConfirmPatientDiagnosis(patients),
      eligibility: new GetMethodEligibility({ ...patients, usage: patients.orders, configuration: patients.resources }),
      readReview: new ReadOrderReview(patients),
      review: new ReviewOrder(patients),
      options: new ReadOrderOptions(patients),
      confirm: new ConfirmOrder(patients),
      desk: new ReadIntakeDesk(patients),
      start: new StartInitialExam(patients),
      finish: new FinishExamPendingDetails(patients),
      requireExam: new RequireInitialExam(patients),
      release: new ReleaseWaitingBed(patients),
      presence: new ConfirmPresence(patients),
      acknowledge: new AcknowledgeCourseOverrun(patients),
      close: new CloseCourse(patients),
      checkIn: new CheckInPatientVisit(patients),
      leave: new CancelWaitingVisit(patients),
      gate: new ToggleIntakeGate(patients),
      extend: new ExtendIntake(patients),
      revoke: new RevokeIntake(patients),
      csv: new ImportPatientsCsv(patients, digest),
      create: new CreatePatient(patients),
      update: new UpdatePatient(patients),
      search: new SearchPatient(patients),
      read: new ReadPatient(patients)
    },
    authenticate,
    denied
  )
  const scheduling = composeScheduling(uow, patients, bindings.resources, invalidateDaily, authenticate, denied, verify)
  router.use(scheduling.router)
  return { router, auto: scheduling.auto }
}
