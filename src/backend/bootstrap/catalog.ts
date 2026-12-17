import { randomUUID } from 'node:crypto'
import type { PgUnitOfWork } from '../shared/infrastructure/pg-unit-of-work.js'
import type { Dependencies } from '../modules/resources-catalog/application/ports/catalog.js'
import { PgCatalogScope } from '../modules/resources-catalog/infrastructure/repositories/pg-catalog.js'
import { ApproveMonitorLimit, ApproveQualification, AssignMachine, ManageBed, ManageEmployee, ManageMachine,
  RequestEmployeeDutyChange } from '../modules/resources-catalog/application/use-cases/resources.js'
import { ManageDiagnosisCode, ManageOperatingCalendar, ManagePackage, PublishProcedureVersion, UpdateDispatchPolicy,
  UpdatePreferences } from '../modules/resources-catalog/application/use-cases/catalog.js'
import { ReadCatalog, ResourcePorts } from '../modules/resources-catalog/application/use-cases/read-catalog.js'

export function catalogUseCases(d: Dependencies) {
  return {
    beds: new ManageBed(d), machines: new ManageMachine(d), employees: new ManageEmployee(d),
    duty: new RequestEmployeeDutyChange(d), mount: new AssignMachine(d), limit: new ApproveMonitorLimit(d),
    qualifications: new ApproveQualification(d), procedures: new PublishProcedureVersion(d),
    packages: new ManagePackage(d), 'diagnosis-codes': new ManageDiagnosisCode(d), policies: new UpdateDispatchPolicy(d),
    calendar: new ManageOperatingCalendar(d), preferences: new UpdatePreferences(d), read: new ReadCatalog(d),
  }
}

export type CatalogBindings = Omit<Dependencies, 'uow' | 'catalog' | 'uid'>

export function composeCatalog(uow: PgUnitOfWork, bindings: CatalogBindings) {
  const deps = { ...bindings, uow, catalog: new PgCatalogScope(uow.resolve), uid: randomUUID }
  return { handlers: catalogUseCases(deps), ports: new ResourcePorts(deps) }
}
