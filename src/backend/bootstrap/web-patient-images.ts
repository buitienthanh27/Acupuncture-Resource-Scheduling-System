import type { PatientImages, ImageAccess } from '../application/ports/clinical/patient-images.js'
import { patientImages } from '../application/use-cases/patients/patient-images.js'
import type { WebCredential, WithWebSession } from '../application/use-cases/identity/web-sessions.js'
import type { TransactionContext as Tx } from '../domain/shared/transaction-context.js'
import type { ActivePosition } from '../domain/identity/positions.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import { PgPatientImages } from '../infrastructure/repositories/clinical/patient-images.js'
import { patientImageRouter } from '../presentation/routers/patient-images.js'

// No default policy. The trusted host must verify the account, patient, station and recovery epoch
// within the transaction. The encoder returns sanitized, single-frame PNGs for both sizes.
export interface WebImagePolicy {
  authorize(
    tx: Tx,
    actor: ActivePosition,
    station: string,
    patientId: string,
    epoch: string
  ): Promise<Pick<ImageAccess, 'grants' | 'policy'> | null>
  sanitize: PatientImages['sanitize']
}

export function webPatientImages(pg: PgUnitOfWork, sessions: WithWebSession, policy: WebImagePolicy) {
  return patientImageRouter<WebCredential>((credential, activity) => {
    const current = new WeakMap<Tx, { actor: ActivePosition; stationId: string }>()
    const store = new PgPatientImages(
      pg.resolve,
      async (tx, subject, patientId, epoch) => {
        const ctx = current.get(tx)
        if (!ctx || subject !== ctx.actor.accountId || ctx.actor.position !== 'RECEPTION') return null
        if (ctx.actor.actions && !ctx.actor.actions.includes('LOOKUP')) return null
        const grant = await policy.authorize(tx, ctx.actor, ctx.stationId, patientId, epoch)
        if (!grant) return null
        return {
          ...grant,
          patientId,
          accountId: ctx.actor.accountId,
          position: ctx.actor.position,
          stationId: ctx.stationId
        }
      },
      policy.sanitize
    )
    return patientImages(
      {
        run: (work) =>
          sessions.execute({ ...credential, action: 'READ_DETAIL' }, activity, (tx, actor, { stationId }) => {
            current.set(tx, { actor, stationId })
            return work(tx)
          })
      },
      store
    )
  })
}
