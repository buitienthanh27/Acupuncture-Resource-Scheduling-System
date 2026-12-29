import { DomainError } from '../../../domain/shared/domain-error.js'
import { approveStation, revokeStation, verifyStation } from '../../../domain/identity/station.js'
import type { TransactionContext } from '../../../domain/shared/transaction-context.js'
import type { WebDependencies } from '../../ports/workstations.js'
import type { Store } from '../../ports/identity.js'
import { authenticated, binding } from './accounts.js'

async function requireOwner(d: WebDependencies, store: Store, adminDigest: string) {
  const actor = await authenticated(d, store, adminDigest)
  if (!actor.roles.includes('OWNER')) throw new DomainError('FORBIDDEN')
  return actor
}

// Only the separate server administration channel receives these handlers.
// The digest must identify a local Owner session, never a web session.
export class RegisterWorkstation {
  constructor(private readonly d: WebDependencies) {}
  execute(adminDigest: string, fingerprint: string, expires: number) {
    const d = this.d
    return d.uow.run(async (tx) => {
      const store = d.scope.forTransaction(tx)
      const admin = await requireOwner(d, store, adminDigest)
      const { epoch } = await binding(d, store)
      const devices = d.stations.forTransaction(tx)
      const station = approveStation(d.uid(), fingerprint, expires, admin.id, epoch, await devices.now())
      await devices.register(station)
      await store.audit(
        {
          actor: admin.id,
          event: 'STATION_APPROVED',
          at: station.approvedAt,
          entity: station.id,
          reason: 'STATION_APPROVED',
          before: null,
          after: { id: station.id, approvedBy: admin.id, until: expires }
        },
        admin.roles
      )
      return station.id
    })
  }
}

export class RevokeWorkstation {
  constructor(private readonly d: WebDependencies) {}
  async execute(adminDigest: string, fingerprint: string) {
    const d = this.d
    const ended = await d.uow.run(async (tx) => {
      const store = d.scope.forTransaction(tx)
      const devices = d.stations.forTransaction(tx)
      const admin = await requireOwner(d, store, adminDigest)
      const current = await devices.station(fingerprint, true)
      if (!current) throw new DomainError('INVALID_STATION')
      if (current.revokedAt !== null) return []
      const next = revokeStation(current, admin.id, await devices.now())
      await devices.revoke(next)
      const sessions = await devices.endSessions(current.id)
      await store.audit(
        {
          actor: admin.id,
          event: 'STATION_REVOKED',
          at: next.revokedAt!,
          entity: current.id,
          reason: 'STATION_REVOKED',
          before: { active: true },
          after: { active: false }
        },
        admin.roles
      )
      return sessions
    })
    for (const row of ended) d.revokeStreams(row.user, row.session)
  }
}

// Recheck the current binding after waiting for a concurrent approval/revocation.
// The caller holds the station lock until the protected transaction commits.
export async function trustedStation(
  d: WebDependencies,
  tx: TransactionContext,
  fingerprint: string,
  exclusive: boolean
) {
  const devices = d.stations.forTransaction(tx)
  const station = await devices.station(fingerprint, exclusive)
  const store = d.scope.forTransaction(tx)
  const { epoch } = await binding(d, store)
  return { store, devices, station: verifyStation(station, fingerprint, epoch, await devices.now()) }
}

export class CheckWorkstation {
  constructor(private readonly d: WebDependencies) {}
  async execute(fingerprint: string) {
    await this.d.uow.run(async (tx) => {
      await trustedStation(this.d, tx, fingerprint, false)
    })
  }
}
