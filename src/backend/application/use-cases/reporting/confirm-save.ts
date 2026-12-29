import { DomainError } from '../../../domain/shared/domain-error.js'
import type { ReportDependencies, SaveAttestation } from '../../ports/reporting.js'

// A successful download is not a save. The trusted host signs the export ID
// and the digest of the file it actually persisted, never a renderer flag.
export class ConfirmDailySave {
  constructor(private readonly d: ReportDependencies) {}
  async execute(actor: string, input: SaveAttestation) {
    const d = this.d
    if (!d.trusted(input)) throw new DomainError('FORBIDDEN')
    return d.uow.run(async (tx) => {
      const { epoch, now } = await d.state(tx, true)
      const { sessionId } = await d.access(tx, actor, 'reports:daily-execution:export', true)
      const issued = await d.issued(tx, input.exportId)
      if (
        !issued ||
        issued.actor !== actor ||
        issued.sessionId !== sessionId ||
        issued.epoch !== epoch ||
        issued.sha256 !== input.sha256
      )
        throw new DomainError('FORBIDDEN')
      if (issued.employeeId || issued.procedureId) throw new DomainError('INCOMPLETE_EXPORT')
      if ((await d.corrections(tx, issued.day)) !== issued.correctionRevision) throw new DomainError('STALE_REVISION')
      if (issued.saved) return
      await d.record(tx, {
        actor,
        at: now,
        event: 'DAILY_EXPORT_SAVED',
        entityType: 'DAILY_EXPORT',
        entity: issued.day,
        reason: 'Đã lưu trọn báo cáo ngày',
        before: null,
        after: {
          exportId: input.exportId,
          sessionId,
          epoch,
          day: issued.day,
          revision: issued.revision,
          correctionRevision: issued.correctionRevision,
          sha256: input.sha256
        }
      })
    })
  }
}
