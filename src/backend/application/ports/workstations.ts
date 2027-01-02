import type { TransactionContext } from '../../domain/shared/transaction-context.js'
import type { Station } from '../../domain/identity/station.js'
import type { EmployeeLink, Position, PositionGrant } from '../../domain/identity/positions.js'
import type { Principal } from '../../domain/identity/permissions.js'
import type { Dependencies } from './identity.js'
import type { RepositoryScope } from './repository-scope.js'

export interface WebPrincipal extends Principal {
  stationId: string
  position: Position
  employeeId: string | null
  version: number
  completionExitId: string | null
}

export interface WorkstationAccessPort {
  now(): Promise<number>
  station(fingerprint: string, exclusive: boolean): Promise<Station | null>
  register(station: Station): Promise<void>
  revoke(station: Station): Promise<void>
  current(digest: string, stationId: string, epoch: string): Promise<WebPrincipal | null>
  prepareExit(session: string, key: string): Promise<void>
  positions(accountId: string, employeeId: string | null): Promise<(PositionGrant & { medicalStaff: boolean })[]>
  endSessions(stationId: string): Promise<{ user: string; session: string }[]>
  issue(input: {
    user: string
    stationId: string
    position: Position | 'MANAGEMENT'
    epoch: string
    version: number
    digest: string
    expires: number
  }): Promise<void>
}

export interface WebDependencies extends Dependencies {
  stations: RepositoryScope<WorkstationAccessPort>
  employee(tx: TransactionContext, employeeId: string): Promise<Omit<EmployeeLink, 'accountId' | 'medicalStaff'> | null>
  uid(): string
}
