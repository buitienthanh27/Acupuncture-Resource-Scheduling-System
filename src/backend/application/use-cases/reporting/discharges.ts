import { activity, dayStart } from '../../../domain/reporting/activity.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { DischargeFilter } from '../../contracts/reporting.js'
import type { DischargeReader, DischargeWriter, ReportDependencies } from '../../ports/reporting.js'
import { executionRows } from './daily-export.js'

const permission = 'reports:daily-execution:export'
export class Discharges {
  constructor(
    private readonly d: ReportDependencies,
    private readonly reader: DischargeReader,
    private readonly writer: DischargeWriter
  ) {}

  async list(actor: string, q: DischargeFilter, page: number) {
    return this.d.read(async (tx) => {
      await this.d.access(tx, actor, permission, false)
      const pageSize = 50
      const items = await this.reader.discharges(tx, q, pageSize + 1, (page - 1) * pageSize)
      if (!q.courseId) {
        const trend = activity(dayStart(q.from), dayStart(q.to) + 86400000)
        let waiting = 0,
          discharged = 0
        for (const hour of await this.reader.dischargeActivity(tx, q)) {
          waiting += hour.waiting
          discharged += hour.discharged
          trend.add(hour.at, hour.waiting + hour.discharged)
        }
        return {
          rows: items.slice(0, pageSize),
          more: items.length > pageSize,
          summary: { waiting, discharged, trend: trend.series }
        }
      }
      if (!items.length) throw new DomainError('STALE_REVISION')
      const parts = await this.reader.participants(tx, { date: q.from }, this.d.limit, [q.courseId])
      const { rows } = await executionRows(this.d, tx, parts)
      if (rows.length > this.d.limit) throw new DomainError('EXPORT_LIMIT_EXCEEDED')
      return { course: items[0], executions: rows }
    })
  }

  async export(actor: string, q: DischargeFilter, signal: AbortSignal) {
    const d = this.d
    const snap = await d.read(async (tx) => {
      const { sessionId } = await d.access(tx, actor, permission, false)
      const { revision, epoch } = await d.state(tx, false)
      const rows = await this.reader.discharges(tx, q, d.limit + 1, 0)
      if (rows.length > d.limit) throw new DomainError('EXPORT_LIMIT_EXCEEDED')
      const participants = rows.length
        ? await this.reader.participants(
            tx,
            { date: q.from },
            d.limit,
            rows.map((r) => r.courseId)
          )
        : []
      const { rows: details } = await executionRows(d, tx, participants)
      if (details.length > d.limit) throw new DomainError('EXPORT_LIMIT_EXCEEDED')
      return { sessionId, revision, epoch, rows, details }
    })
    signal.throwIfAborted()
    const bytes = await this.writer.discharges(snap.rows, snap.details, signal)
    const sha256 = d.sha256(bytes),
      exportId = d.id()
    await d.uow.run(async (tx) => {
      const state = await d.state(tx, true)
      const { sessionId } = await d.access(tx, actor, permission, true)
      if (state.epoch !== snap.epoch || sessionId !== snap.sessionId) throw new DomainError('UNAUTHENTICATED')
      if (state.revision !== snap.revision) throw new DomainError('STALE_REVISION')
      signal.throwIfAborted()
      await d.record(tx, {
        actor,
        event: 'DISCHARGE_EXPORT_ISSUED',
        reason: 'Xuất báo cáo bệnh nhân ra viện',
        at: state.now,
        entityType: 'DISCHARGE_EXPORT',
        entity: exportId,
        before: null,
        after: { ...q, revision: snap.revision, executions: snap.details.length, rowCount: snap.rows.length, sha256 }
      })
      signal.throwIfAborted()
    })
    return { bytes, exportId }
  }
}
