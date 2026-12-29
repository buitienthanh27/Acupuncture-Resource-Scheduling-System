import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import { check } from '../../../domain/resources/resources.js'
import type { CatalogStore, Dependencies, Identity, Operations, Permission } from '../../ports/resources.js'

export function verifyBinding(actual: string, expected: string) {
  check(!!actual && actual === expected, 'DATASET_MISMATCH')
}

export function version(actual: number, expected: number) {
  check(actual === expected, 'STALE_REVISION')
}

export function first<T>(rows: T[]) {
  check(rows[0], 'NOT_FOUND')
  return rows[0]
}

export interface Change {
  before: unknown
  after: unknown
  pending?: boolean
  config?: boolean
  event?: string
}
type Save = (state: Operations) => Promise<Change>
type Prepare = (repo: CatalogStore, tx: Tx) => Promise<Save>

// Acquire aggregate locks first. Only the returned save function may write, after the singleton check.
export async function command(
  deps: Dependencies,
  identity: Identity,
  permission: Permission,
  operation: string,
  payload: unknown,
  prepare: Prepare
) {
  const action = { ...identity, operation, payload }
  check(identity.actor && identity.reason.trim() && identity.key, 'INVALID_COMMAND')
  const { security } = deps
  for (let attempt = 0; ; attempt++) {
    try {
      const committed = await deps.uow.run(async (tx) => {
        const repo = deps.catalog.forTransaction(tx)
        const initial = await repo.operations(false)
        verifyBinding(initial.datasetId, deps.datasetId)
        check(initial.epoch === identity.epoch && !initial.recovery, 'RECOVERY_REQUIRED')
        await security.require(tx, identity.actor, permission)
        const replay = await security.claim(tx, action)
        if (replay) return { result: replay, changed: false }
        const save = await prepare(repo, tx)
        const state = await repo.operations(true)
        verifyBinding(state.datasetId, deps.datasetId)
        check(!state.recovery && identity.epoch === state.epoch, 'RECOVERY_REQUIRED')
        version(state.configVersion, identity.expectedConfigVersion)
        await security.require(tx, identity.actor, permission)
        const change = await save(state)
        const next = await repo.advance(identity.actor, change.config ?? true)
        await security.record(tx, {
          actor: identity.actor,
          reason: identity.reason,
          at: state.now,
          event: change.event ?? operation,
          before: change.before,
          after: change.after
        })
        const result = { ...next, pending: change.pending ?? false, value: change.after }
        await security.remember(tx, action, result)
        return { result, changed: true }
      })
      if (committed.changed) {
        try {
          deps.publish({ operation, revision: committed.result.revision, value: committed.result.value })
        } catch {
          deps.notifyFailure()
        }
      }
      return committed.result
    } catch (error) {
      if (!(error instanceof DomainError) || error.code !== 'RETRY_REQUIRED' || attempt === 2) throw error
    }
  }
}
