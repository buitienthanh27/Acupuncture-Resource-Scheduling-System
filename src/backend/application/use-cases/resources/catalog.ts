import { check } from '../../../domain/resources/resources.js'
import {
  publish,
  retire,
  validateContent,
  type Content,
  type Kind,
  type Revision
} from '../../../domain/resources/versions.js'
import { reviseCalendar, type Calendar } from '../../../domain/resources/calendar.js'
import type { Dependencies, Identity, Preference } from '../../ports/resources.js'
import { command, first, version } from './command.js'

export type Draft<K extends Kind> = {
  code: string
  data: Content[K]
  id?: string
  rowVersion?: number
  apply?: { replaces: string | null; approver: string; affected: string[] }
}
export type Transition = { code: string; id: string; rowVersion: number; replaces: string | null } & (
  { action: 'publish'; approver: string; affected: string[] } | { action: 'retire' }
)

function verifyApproval(approval: { approver: string; affected: string[] }, affected: string[]) {
  check(approval.approver.trim(), 'INVALID_APPROVER')
  check(
    affected.length === approval.affected.length && affected.every((id, i) => id === approval.affected[i]),
    'STALE_REVISION'
  )
}

function edit<K extends Kind>(d: Dependencies, user: Identity, kind: K, input: Draft<K> | Transition) {
  const applying = !('action' in input) && input.apply
  const publishing = !!applying || ('action' in input && input.action === 'publish')
  const event = 'action' in input ? input.action : applying ? 'apply' : 'draft'
  const requiresApproval = publishing || (kind === 'policies' && event === 'retire')
  return command(
    d,
    user,
    requiresApproval ? 'clinical:approve' : 'clinical:draft',
    kind + '.' + event,
    input,
    async (repo, tx) => {
      const code = kind === 'policies' ? 'DEFAULT' : input.code
      const rows = await repo.revisions(kind, code, true)
      const item = input.id ? first(rows.filter((r) => r.id === input.id)) : null
      if (item) version(item.rowVersion, input.rowVersion ?? 0)
      const active = rows.find((r) => r.status === 'ACTIVE') ?? null
      async function checkDependencies(row: Revision) {
        if (row.kind !== 'packages' && row.kind !== 'policies') return
        const procedures = await repo.revisions('procedures')
        const ids = row.kind === 'packages' ? row.data.procedureIds : row.data.concurrentPairs.flat()
        check(
          ids.every((id) => procedures.some((r) => r.procedureId === id && r.status === 'ACTIVE')),
          'INACTIVE_PROCEDURE'
        )
      }
      if (!('action' in input)) {
        check(!item || item.status === 'DRAFT', 'IMMUTABLE_VERSION')
        check(kind === 'policies' || !rows.some((r) => r.status === 'RETIRED' && r.approvedAt !== null), 'RETIRED')
        const data =
          'concurrentPairs' in input.data ? { ...input.data, sequence: input.data.sequence ?? 'FIXED' } : input.data
        const draft = {
          id: item?.id ?? d.uid(),
          code,
          kind,
          data,
          status: 'DRAFT',
          rowVersion: item?.rowVersion ?? 1,
          approvedAt: null,
          endedAt: null,
          procedureId: kind === 'procedures' ? (rows[0]?.procedureId ?? d.uid()) : null,
          version: item?.version ?? rows.reduce((n, r) => Math.max(n, r.version), 0) + 1
        } as Revision
        validateContent(draft)
        if (applying) {
          check((active?.id ?? null) === applying.replaces, 'STALE_REVISION')
          return async (state) => {
            const affected = await d.clinical.affectedOrders(tx, kind, code)
            verifyApproval(applying, affected)
            const saved = await repo.saveRevision(draft, item ? 'edit' : 'create', user.actor)
            await checkDependencies(saved)
            const { current, previous } = publish(saved, active, applying.replaces, state.now)
            if (previous) await repo.saveRevision(previous, 'transition', user.actor)
            const row = await repo.saveRevision(current, 'transition', user.actor)
            return { before: active, after: { row, affected, approvedBy: applying.approver } }
          }
        }
        return async () => ({
          before: item,
          config: false,
          after: await repo.saveRevision(draft, item ? 'edit' : 'create', user.actor)
        })
      }
      check(item, 'NOT_FOUND')
      if (publishing) await checkDependencies(item)
      const affected = await d.clinical.affectedOrders(tx, kind, code)
      return async (state) => {
        if (input.action === 'retire') {
          const row = await repo.saveRevision(retire(item, state.now), 'transition', user.actor)
          return { before: item, after: { row, affected }, config: item.status === 'ACTIVE' }
        }
        check(kind === 'policies' || !rows.some((r) => r.status === 'RETIRED' && r.approvedAt !== null), 'RETIRED')
        verifyApproval(input, affected)
        const { current, previous } = publish(item, active, input.replaces, state.now)
        if (previous) await repo.saveRevision(previous, 'transition', user.actor)
        const row = await repo.saveRevision(current, 'transition', user.actor)
        return { before: active, after: { row, affected, approvedBy: input.approver } }
      }
    }
  )
}

export class PublishProcedureVersion {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Draft<'procedures'> | Transition) {
    return edit(this.d, user, 'procedures', input)
  }
}

export class ManagePackage {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Draft<'packages'> | Transition) {
    return edit(this.d, user, 'packages', input)
  }
}

export class ManageDiagnosisCode {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Draft<'diagnosis-codes'> | Transition) {
    return edit(this.d, user, 'diagnosis-codes', input)
  }
}

export class UpdateDispatchPolicy {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Draft<'policies'> | Transition) {
    return edit(this.d, user, 'policies', input)
  }
}

export class ManageOperatingCalendar {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: { expectedVersion: number; calendar: Calendar }) {
    return command(
      this.d,
      user,
      'operating-calendar:manage',
      'CALENDAR_CHANGED',
      input,
      async (repo) => async (state) => {
        version(state.calendarVersion, input.expectedVersion)
        // A legacy desk only sends regular hours. Clear weekly or dated rules only with an explicit [].
        const next = reviseCalendar(state.calendar, { ...state.calendar, ...input.calendar }, state.snapshot, state.now)
        await repo.calendar(next)
        return { before: state.calendar, after: { calendar: next, version: state.calendarVersion + 1 } }
      }
    )
  }
}

export class UpdatePreferences {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Preference) {
    return command(
      this.d,
      user,
      'dispatch:preferences',
      'PREFERENCES_CHANGED',
      input,
      async (repo) => async (state) => {
        check(
          [input.waitAlertBypasses, input.waitAlertMinutes, input.overdueReminderMinutes].every(
            (n) => Number.isSafeInteger(n) && n > 0
          ),
          'INVALID_THRESHOLD'
        )
        await repo.preferences(input)
        return { before: state.preferences, after: input }
      }
    )
  }
}
