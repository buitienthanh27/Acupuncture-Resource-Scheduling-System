import { randomUUID } from 'node:crypto'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import type { Dependencies } from '../application/ports/resources.js'
import { PgCatalogScope } from '../infrastructure/repositories/resources/pg-catalog.js'
import {
  ApproveMonitorLimit,
  ApproveQualification,
  AssignMachine,
  ManageBed,
  ManageEmployee,
  ManageMachine,
  RequestEmployeeDutyChange
} from '../application/use-cases/resources/resources.js'
import {
  ManageDiagnosisCode,
  ManageOperatingCalendar,
  ManagePackage,
  PublishProcedureVersion,
  UpdateDispatchPolicy,
  UpdatePreferences
} from '../application/use-cases/resources/catalog.js'
import { ReadCatalog, ResourcePorts } from '../application/use-cases/resources/read-catalog.js'
import { PgConditions } from '../infrastructure/repositories/resources/pg-conditions.js'
import { ReadConditions, ChangeCondition } from '../application/use-cases/resources/conditions.js'

export function catalogUseCases(d: Dependencies) {
  return {
    beds: new ManageBed(d),
    machines: new ManageMachine(d),
    employees: new ManageEmployee(d),
    duty: new RequestEmployeeDutyChange(d),
    mount: new AssignMachine(d),
    limit: new ApproveMonitorLimit(d),
    qualifications: new ApproveQualification(d),
    procedures: new PublishProcedureVersion(d),
    packages: new ManagePackage(d),
    'diagnosis-codes': new ManageDiagnosisCode(d),
    policies: new UpdateDispatchPolicy(d),
    calendar: new ManageOperatingCalendar(d),
    preferences: new UpdatePreferences(d),
    read: new ReadCatalog(d)
  }
}

export type CatalogBindings = Omit<Dependencies, 'uow' | 'catalog' | 'uid'> & {
  loopbackDemo?: boolean
  managementWeb?: boolean
}

export function composeCatalog(
  uow: PgUnitOfWork,
  bindings: CatalogBindings,
  catalog = new PgCatalogScope(uow.resolve)
) {
  const deps = { ...bindings, uow, catalog, uid: randomUUID }
  const conditions = bindings.loopbackDemo || bindings.managementWeb ? new PgConditions(uow.resolve) : null
  const handlers = {
    ...catalogUseCases(deps),
    read: new ReadCatalog(deps, conditions),
    ...(conditions && {
      conditions: {
        read: new ReadConditions(deps, conditions),
        change: new ChangeCondition(deps, conditions)
      }
    })
  }
  return { handlers, ports: new ResourcePorts(deps, conditions) }
}
