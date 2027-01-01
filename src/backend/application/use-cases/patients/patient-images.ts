import type { PatientImages, ImageAction, ImageAccess } from '../../ports/clinical/patient-images.js'
import type { UnitOfWork } from '../../../domain/shared/unit-of-work.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { requireFact } from '../../../domain/clinical/intake.js'

type Target = { patientId: string; patientVersion: number }
type Command = Target & { imageVersion: number } & (
    { action: 'ADD' | 'REPLACE'; bytes: Uint8Array } | { action: 'DELETE'; reason: string }
  )
type Authorized = ImageAccess & { policy: NonNullable<ImageAccess['policy']> }

export function patientImages(uow: UnitOfWork, store: PatientImages) {
  async function authorize(
    tx: Tx,
    session: string,
    target: Target,
    action: ImageAction | 'ACCESS'
  ): Promise<Authorized> {
    const a = await store.authorize(tx, session, target.patientId)
    requireFact(
      a && a.accountId && a.stationId && a.position === 'RECEPTION' && a.patientId === target.patientId,
      'FORBIDDEN'
    )
    const viewing = action === 'VIEW' || action === 'THUMBNAIL'
    requireFact(
      action === 'ACCESS'
        ? a.grants.some((g) => ['ADD', 'DELETE', 'REPLACE', 'HISTORY'].includes(g)) ||
            (a.grants.includes('VIEW') && a.grants.includes('FULL_NUMBER'))
        : viewing
          ? a.grants.includes('VIEW') && a.grants.includes('FULL_NUMBER')
          : a.grants.includes(action),
      'FORBIDDEN'
    )
    const policy = a.policy
    requireFact(
      policy &&
        Number.isSafeInteger(policy.maxBytes) &&
        policy.maxBytes > 0 &&
        Number.isSafeInteger(policy.retainUntil),
      'FORBIDDEN'
    )
    if (action !== 'ACCESS' && action !== 'DELETE' && action !== 'HISTORY')
      requireFact(policy.retainUntil > a.now, 'FORBIDDEN')
    requireFact(a.patientVersion === target.patientVersion, 'STALE_REVISION')
    return { ...a, policy: { ...policy } }
  }
  async function audit(
    tx: Tx,
    session: string,
    a: Authorized,
    action: ImageAction,
    version: number,
    reason: string | null = null
  ) {
    // Revalidate before returning bytes or committing a change, including after a slow conversion.
    const current = await authorize(tx, session, a, action)
    requireFact(
      current.stationId === a.stationId &&
        current.accountId === a.accountId &&
        current.policy.maxBytes === a.policy.maxBytes &&
        current.policy.retainUntil === a.policy.retainUntil,
      'FORBIDDEN'
    )
    return store.log(tx, {
      actor: a.accountId,
      stationId: a.stationId,
      patientId: a.patientId,
      action,
      version,
      at: current.now,
      reason
    })
  }
  return {
    access(session: string, target: Target) {
      return uow.run(async (tx) => {
        const a = await authorize(tx, session, target, 'ACCESS')
        const { version, expiresAt } = await store.lock(tx, target.patientId)
        const exists = expiresAt !== null
        const valid = a.policy.retainUntil > a.now && (!exists || expiresAt > a.now)
        const has = (grant: ImageAccess['grants'][number]) => a.grants.includes(grant)
        return {
          imageVersion: version,
          view: exists && valid && has('VIEW') && has('FULL_NUMBER'),
          add: valid && !exists && has('ADD'),
          replace: valid && exists && has('REPLACE'),
          remove: exists && has('DELETE'),
          history: has('HISTORY'),
          maxBytes: Math.min(a.policy.maxBytes, 1_500_000),
          validForMs: valid && exists ? Math.min(expiresAt, a.policy.retainUntil) - a.now : null
        }
      })
    },
    change(session: string, input: Command) {
      return uow.run(async (tx) => {
        const { patientId, action } = input
        requireFact(action === 'ADD' || action === 'REPLACE' || action === 'DELETE', 'INVALID_DATA')
        const a = await authorize(tx, session, input, action)
        const state = await store.lock(tx, patientId)
        requireFact(
          state.version === input.imageVersion && (action === 'ADD') === (state.expiresAt === null),
          'STALE_REVISION'
        )
        let reason: string | null = null
        let value = null
        if (action === 'DELETE') {
          reason = input.reason.trim()
          requireFact(reason, 'REASON_REQUIRED')
          requireFact(
            reason.length <= 256 && !/(?:\d[\s.-]*){12}|data:|[A-Za-z0-9+/]{48}/i.test(reason),
            'INVALID_DATA'
          )
        } else {
          requireFact(state.expiresAt === null || state.expiresAt > a.now, 'STALE_REVISION')
          const limit = a.policy.maxBytes
          requireFact(
            input.bytes instanceof Uint8Array && input.bytes.length > 0 && input.bytes.length <= limit,
            'INVALID_DATA'
          )
          const clean = await store.sanitize(input.bytes, limit)
          requireFact(
            clean &&
              clean.original.length > 0 &&
              clean.original.length <= limit &&
              clean.thumbnail.length > 0 &&
              clean.thumbnail.length <= limit,
            'INVALID_DATA'
          )
          value = { original: clean.original, thumbnail: clean.thumbnail, expiresAt: a.policy.retainUntil }
        }
        requireFact(await store.write(tx, patientId, state.version, value), 'STALE_REVISION')
        const version = state.version + 1
        await audit(tx, session, a, action, version, reason)
        return { version }
      })
    },
    read(session: string, target: Target & { imageVersion: number }, size: 'VIEW' | 'THUMBNAIL') {
      return uow.run(async (tx) => {
        requireFact(size === 'VIEW' || size === 'THUMBNAIL', 'INVALID_DATA')
        const a = await authorize(tx, session, target, size)
        const { patientId } = target
        const state = await store.lock(tx, patientId)
        requireFact(
          state.expiresAt !== null && state.expiresAt > a.now && state.version === target.imageVersion,
          'STALE_REVISION'
        )
        const image = await store.load(tx, patientId, state.version, size)
        requireFact(
          image &&
            image.patientId === patientId &&
            image.version === state.version &&
            image.size === size &&
            image.bytes.length > 0 &&
            image.bytes.length <= a.policy.maxBytes,
          'STALE_REVISION'
        )
        await audit(tx, session, a, size, state.version)
        return Uint8Array.from(image.bytes)
      })
    },
    history(session: string, target: Target) {
      return uow.run(async (tx) => {
        const a = await authorize(tx, session, target, 'HISTORY')
        const { version } = await store.lock(tx, a.patientId)
        const rows = await store.history(tx, a.patientId)
        const result = rows.map(({ patientId, version: v, action, actor, at, reason }) => {
          requireFact(patientId === a.patientId && v > 0 && v <= version, 'STALE_REVISION')
          return { version: v, action, actor, at, reason }
        })
        await audit(tx, session, a, 'HISTORY', version)
        return result
      })
    }
  }
}
