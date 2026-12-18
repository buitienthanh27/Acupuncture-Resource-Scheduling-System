import { check } from '../../../domain/resources/resources.js'
import { publish, retire, validateContent, type Content, type Kind, type Revision } from '../../../domain/resources/versions.js'
import { reviseCalendar, type Calendar } from '../../../domain/resources/calendar.js'
import type { Dependencies, Identity, Preference } from '../../ports/resources.js'
import { command, first, version } from './command.js'

export type Draft<K extends Kind> = { code: string; data: Content[K]; id?: string; rowVersion?: number }
export interface Transition {
  code: string; id: string; rowVersion: number
  action: 'publish' | 'retire'; replaces: string | null
}

function edit<K extends Kind>(d: Dependencies, user: Identity, kind: K, input: Draft<K> | Transition) {
  const publishing = 'action' in input && input.action === 'publish'
  const event = 'action' in input ? input.action : 'draft'
  const requiresApproval = publishing || (kind === 'policies' && event === 'retire')
  return command(d, user, requiresApproval ? 'clinical:approve' : 'clinical:draft',
    kind + '.' + event, input, async (repo, tx) => {
      const code = kind === 'policies' ? 'DEFAULT' : input.code
      const rows = await repo.revisions(kind, code, true)
      const item = input.id ? first(rows.filter(r => r.id === input.id)) : null
      if (item) version(item.rowVersion, input.rowVersion ?? 0)
      const active = rows.find(r => r.status === 'ACTIVE') ?? null
      if (!('action' in input)) {
        check(!item || item.status === 'DRAFT', 'IMMUTABLE_VERSION')
        check(kind === 'policies' || !rows.some(r => r.status === 'RETIRED' && r.approvedAt !== null), 'RETIRED')
        const data = 'concurrentPairs' in input.data ? { ...input.data, sequence: input.data.sequence ?? 'FIXED' } : input.data
        const draft = { id: item?.id ?? d.uid(), code, kind, data, status: 'DRAFT',
          rowVersion: item?.rowVersion ?? 1, approvedAt: null, endedAt: null,
          procedureId: kind === 'procedures' ? rows[0]?.procedureId ?? d.uid() : null,
          version: item?.version ?? rows.reduce((n, r) => Math.max(n, r.version), 0) + 1 } as Revision
        validateContent(draft)
        return async () => ({ before: item, config: false,
          after: await repo.saveRevision(draft, item ? 'edit' : 'create', user.actor) })
      }
      check(item, 'NOT_FOUND')
      if (publishing && (item.kind === 'packages' || item.kind === 'policies')) {
        const procedures = await repo.revisions('procedures')
        const ids = item.kind === 'packages' ? item.data.procedureIds : item.data.concurrentPairs.flat()
        check(ids.every(id => procedures.some(r => r.procedureId === id && r.status === 'ACTIVE')),
          'INACTIVE_PROCEDURE')
      }
      const affected = await d.clinical.affectedOrders(tx, kind, code)
      return async state => {
        if (input.action === 'retire') {
          const row = await repo.saveRevision(retire(item, state.now), 'transition', user.actor)
          return { before: item, after: { row, affected }, config: item.status === 'ACTIVE' }
        }
        check(kind === 'policies' || !rows.some(r => r.status === 'RETIRED' && r.approvedAt !== null), 'RETIRED')
        const { current, previous } = publish(item, active, input.replaces, state.now)
        if (previous) await repo.saveRevision(previous, 'transition', user.actor)
        const row = await repo.saveRevision(current, 'transition', user.actor)
        return { before: active, after: { row, affected } }
      }
    })
}

export class PublishProcedureVersion {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Draft<'procedures'> | Transition) { return edit(this.d, user, 'procedures', input) }
}

export class ManagePackage {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Draft<'packages'> | Transition) { return edit(this.d, user, 'packages', input) }
}

export class ManageDiagnosisCode {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Draft<'diagnosis-codes'> | Transition) { return edit(this.d, user, 'diagnosis-codes', input) }
}

export class UpdateDispatchPolicy {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Draft<'policies'> | Transition) { return edit(this.d, user, 'policies', input) }
}

export class ManageOperatingCalendar {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: { expectedVersion: number; calendar: Calendar }) {
    return command(this.d, user, 'operating-calendar:manage', 'CALENDAR_CHANGED', input, async repo => async state => {
      version(state.calendarVersion, input.expectedVersion)
      const next = reviseCalendar(state.calendar, input.calendar, state.snapshot, state.now)
      await repo.calendar(next)
      return { before: state.calendar, after: { calendar: next, version: state.calendarVersion + 1 } }
    })
  }
}

export class UpdatePreferences {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Preference) {
    return command(this.d, user, 'dispatch:preferences', 'PREFERENCES_CHANGED', input, async repo => async state => {
      check([input.waitAlertBypasses, input.waitAlertMinutes, input.overdueReminderMinutes]
        .every(n => Number.isSafeInteger(n) && n > 0), 'INVALID_THRESHOLD')
      await repo.preferences(input)
      return { before: state.preferences, after: input }
    })
  }
}
