import { DomainError } from '../../../domain/shared/domain-error.js'
import type { AuditFilter, AuditReader, ReportDependencies } from '../../ports/reporting.js'
import type { OverrunFilter } from '../../contracts/reporting.js'

export class GetCourseOverruns {
  constructor(private readonly d: ReportDependencies) {}
  execute(actor: string, filter: OverrunFilter) {
    return this.d.read(async (tx) => {
      await this.d.access(tx, actor, 'reports:read', false)
      const rows = await this.d.clinical.overruns(tx, filter)
      const items = rows.slice(0, filter.limit)
      return { items, next: rows.length > items.length ? items.at(-1)!.courseId : null }
    })
  }
}

export class GetPendingExports {
  constructor(private readonly d: ReportDependencies) {}
  execute(actor: string) {
    return this.d.read(async (tx) => {
      await this.d.access(tx, actor, 'reports:daily-execution:export', false)
      return { items: await this.d.pending(tx) }
    })
  }
}

export class GetAuditLog {
  constructor(
    private readonly d: Pick<ReportDependencies, 'read' | 'access'>,
    private readonly reader: AuditReader
  ) {}
  execute(actor: string, filter: AuditFilter) {
    if (filter.from >= filter.to) throw new DomainError('INVALID_DATA')
    return this.d.read(async (tx) => {
      await this.d.access(tx, actor, 'audit:read', false)
      const rows = await this.reader.list(tx, filter)
      const items = rows.slice(0, filter.limit)
      return { items, next: rows.length > items.length ? items.at(-1)!.id : null }
    })
  }
}
