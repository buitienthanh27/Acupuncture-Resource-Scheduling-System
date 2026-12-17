import { AsyncLocalStorage } from 'node:async_hooks'
import { randomUUID } from 'node:crypto'
import { PgPatientScope } from '../modules/clinical-operations/infrastructure/repositories/patients.js'
import { CreatePatient, SearchPatient, UpdatePatient, ReadPatient } from '../modules/clinical-operations/application/use-cases/patients.js'
import { ImportPatientsCsv } from '../modules/clinical-operations/application/use-cases/import-patients.js'
import { patientRouter } from '../modules/clinical-operations/presentation/routers/patients.js'
import { CheckInPatientVisit, CancelWaitingVisit } from '../modules/clinical-operations/application/use-cases/visits.js'
import { ToggleIntakeGate, ExtendIntake, RevokeIntake } from '../modules/clinical-operations/application/use-cases/windows.js'
import { PgVisitScope } from '../modules/clinical-operations/infrastructure/repositories/visits.js'
import type { OrderDependencies } from '../modules/clinical-operations/application/ports/orders.js'
import { PgHistoryImport } from '../modules/clinical-operations/infrastructure/repositories/history-import.js'
import { PreviewTreatmentHistory,ConfirmTreatmentHistory } from '../modules/clinical-operations/application/use-cases/history-import.js'
import { historyTemplate,readHistoryWorkbook } from '../modules/clinical-operations/infrastructure/history-workbook.js'
import { PgOrders } from '../modules/clinical-operations/infrastructure/repositories/orders.js'
import { ReadPatientTimeline,ConfirmPatientDiagnosis } from '../modules/clinical-operations/application/use-cases/diagnoses.js'
import { GetMethodEligibility } from '../modules/clinical-operations/application/use-cases/eligibility.js'
import { ReadOrderReview,ReviewOrder } from '../modules/clinical-operations/application/use-cases/review-order.js'
import { ReadOrderOptions,ConfirmOrder } from '../modules/clinical-operations/application/use-cases/orders.js'
import { PgDeskScope } from '../modules/clinical-operations/infrastructure/repositories/desk.js'
import { ReadIntakeDesk } from '../modules/clinical-operations/application/use-cases/read-desk.js'
import { StartInitialExam,FinishExamPendingDetails,RequireInitialExam,ConfirmPresence,AcknowledgeCourseOverrun,
  CloseCourse,ReleaseWaitingBed } from '../modules/clinical-operations/application/use-cases/desk-actions.js'
import type { PgUnitOfWork } from '../shared/infrastructure/pg-unit-of-work.js'
import type { StartupPorts } from '../shared/application/startup.js'
import type { Dependencies } from '../modules/identity-audit-reporting/application/ports/identity.js'
import { DomainError } from '../shared/domain/exceptions/domain-error.js'
import { Login, Logout, ValidateSession, ManageUser, ResetTemporaryPassword, IssueTemporaryPassword, InitializeOwner,
  RecoverOwner, ReplaceOwnerCode, ChangeOwnPassword } from '../modules/identity-audit-reporting/application/use-cases/accounts.js'
import { TransactionSecurity } from '../modules/identity-audit-reporting/application/use-cases/security.js'
import { secrets } from '../modules/identity-audit-reporting/infrastructure/argon.js'
import { PgIdentityScope } from '../modules/identity-audit-reporting/infrastructure/repositories/identity.js'
import { identityRouter, type IdentityOptions } from '../modules/identity-audit-reporting/presentation/routers/identity.js'
import { PgCatalogScope } from '../modules/resources-catalog/infrastructure/repositories/pg-catalog.js'
import { catalogRouter } from '../modules/resources-catalog/presentation/routers/catalog.js'
import { composeCatalog, type CatalogBindings } from './catalog.js'

export type LocalBindings = Omit<CatalogBindings,'security'> & Omit<IdentityOptions,'verified'> &
  Pick<Dependencies, 'failureLimit' | 'cooldownMs' | 'revokeStreams'>

export function protectedApi(uow: PgUnitOfWork, installation: StartupPorts, local: LocalBindings) {
  const catalog = new PgCatalogScope(uow.resolve)
  const scope = new PgIdentityScope(uow.resolve, async (tx,lock) => {
    const state = await catalog.forTransaction(tx).operations(lock)
    return { id: state.datasetId, recovery: state.recovery, epoch: state.epoch }
  })
  for (const limit of [local.failureLimit,local.cooldownMs,local.attemptsPerMinute]) {
    if (!Number.isSafeInteger(limit) || limit <= 0) throw new Error('Invalid authentication limits')
  }
  const deps = { ...local, uow, secrets, scope }
  // Only the request's session digest is ambient. Database contexts are always explicit.
  const hashes = new AsyncLocalStorage<string>()
  const current = () => hashes.getStore() ?? ''
  const security = new TransactionSecurity(deps,current)
  const validate = new ValidateSession(deps)
  const inspect = () => installation.inspect(AbortSignal.timeout(3000))
  const router = identityRouter({
    validate, login: new Login(deps), logout: new Logout(deps), users: new ManageUser(deps),
    issue: new IssueTemporaryPassword(deps), reset: new ResetTemporaryPassword(deps),
    change: new ChangeOwnPassword(deps), init: new InitializeOwner(deps),
    recover: new RecoverOwner(deps), replace: new ReplaceOwnerCode(deps),
  }, {
    ...local,
    async verified() {
      const status = await inspect()
      return status.binding !== 'invalid' && !status.recovery
    },
    async handover(req) {
      return (await inspect()).binding === 'handover' ? local.handover(req) : null
    },
  }, { digest: secrets.digest, denied: security.denied.bind(security), enter: (hash,next) => hashes.run(hash,next) })
  const resources = composeCatalog(uow,{ ...local, security })
  const authenticate = async () => {
    if (!current()) return null
    if ((await inspect()).binding !== 'established') throw new DomainError('CATALOG_UNAVAILABLE')
    const principal = await validate.execute(current())
    if (principal.limited) throw new DomainError('FORBIDDEN')
    return principal.id
  }
  const denied = (requestId:string) => security.denied(current(),requestId)
  router.use(catalogRouter(resources.handlers,authenticate,denied))
  const patients:OrderDependencies = {
    orders:new PgOrders(uow.resolve),digest:secrets.digest,
    desk:new PgDeskScope(uow.resolve),resources:resources.ports,
    visits:new PgVisitScope(uow.resolve),
    uow, security, patients:new PgPatientScope(uow.resolve), windows:resources.ports, uid:randomUUID,
    revisions:{advance:(tx,actor,config=false)=>catalog.forTransaction(tx).advance(actor,config)},
    publish:event=>local.publish({operation:event.operation,revision:event.revision,value:{epoch:event.epoch}}),
    notifyFailure:local.notifyFailure
  }
  const history={...patients,history:new PgHistoryImport(uow.resolve),proof:security.historyProof.bind(security)}
  router.use(patientRouter({
    history:{preview:new PreviewTreatmentHistory(history),confirm:new ConfirmTreatmentHistory(history),
      read:readHistoryWorkbook,digest:secrets.digest,
      authorize:(actor,permission)=>uow.run(tx=>security.require(tx,actor,permission)),
      async template(actor){
        await uow.run(tx=>security.require(tx,actor,'history:preview'))
        return historyTemplate()
      }},
    timeline:new ReadPatientTimeline(patients),diagnosis:new ConfirmPatientDiagnosis(patients),
    eligibility:new GetMethodEligibility({...patients,usage:patients.orders,configuration:patients.resources}),
    readReview:new ReadOrderReview(patients),review:new ReviewOrder(patients),
    options:new ReadOrderOptions(patients),confirm:new ConfirmOrder(patients),
    desk:new ReadIntakeDesk(patients),start:new StartInitialExam(patients),finish:new FinishExamPendingDetails(patients),
    requireExam:new RequireInitialExam(patients),release:new ReleaseWaitingBed(patients),presence:new ConfirmPresence(patients),
    acknowledge:new AcknowledgeCourseOverrun(patients),close:new CloseCourse(patients),
    checkIn:new CheckInPatientVisit(patients),leave:new CancelWaitingVisit(patients),
    gate:new ToggleIntakeGate(patients),extend:new ExtendIntake(patients),revoke:new RevokeIntake(patients),
    csv:new ImportPatientsCsv(patients,secrets.digest),create:new CreatePatient(patients),update:new UpdatePatient(patients),
    search:new SearchPatient(patients),read:new ReadPatient(patients)},authenticate,denied))
  return { router, ports: resources.ports }
}
