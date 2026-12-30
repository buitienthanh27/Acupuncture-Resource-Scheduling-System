import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { PeriodCourseKey, PeriodContent, RecordPeriodSnapshot } from '../../contracts/reporting.js'
import type { PeriodDependencies, PeriodOperation, PeriodFile, SaveAttestation } from '../../ports/reporting.js'
import { affectedPeriods } from './period-corrections.js'

export interface PreparePeriod extends PeriodCourseKey {
  epoch: string
  start: string
  end: string
  contentId: string
  requestId: string
}
type Access = {
  files?: { issue: boolean; download: boolean }
  actor: string
  sessionId: string
  epoch: string
  now: number
  revision: string
}
type Status = 'READY' | 'AWAITING_CONFIRMATION' | 'SAVED' | 'REISSUE'
type PeriodRow = PeriodContent & {
  epoch: string
  contentId: string
  delivery: Status
  file?: { id: string; current: boolean; previousId?: string }
}

function belongs(row: PeriodCourseKey, key: PeriodCourseKey) {
  return row.courseId === key.courseId && row.patientId === key.patientId
}
function matches(file: PeriodFile, session: Access, key: PeriodCourseKey) {
  return (
    belongs(file, key) &&
    file.epoch === session.epoch &&
    file.sessionId === session.sessionId &&
    file.actor === session.actor
  )
}
function current(rows: readonly PeriodRow[], target: Pick<PreparePeriod, 'start' | 'end' | 'contentId'>) {
  const row = rows.find((p) => p.start === target.start && p.end === target.end && p.contentId === target.contentId)
  if (!row) throw new DomainError('STALE_REVISION')
  if (row.missing.length) throw new DomainError('INCOMPLETE_EXPORT')
  return row
}
// A retry with its original key is handled by replay(). A different tab
// must refresh the list and use the existing download instead of issuing a duplicate.
function forIssue(rows: readonly PeriodRow[], target: PreparePeriod) {
  const row = current(rows, target)
  if (row.file?.current) throw new DomainError('STALE_REVISION')
  return row
}
function output(file: PeriodFile) {
  return { exportId: file.id, sha256: file.sha256, bytes: new Uint8Array(file.bytes) }
}

export class RecordExports {
  constructor(private readonly d: PeriodDependencies) {}

  private async access(
    tx: Tx,
    actor: string,
    key: PeriodCourseKey,
    op: PeriodOperation,
    lock: boolean
  ): Promise<Access> {
    const state = await this.d.state(tx, lock)
    const { sessionId, files } = await this.d.authorize(tx, actor, key, op, lock)
    if (op === 'ISSUE') {
      const download = await this.d.authorize(tx, actor, key, 'DOWNLOAD', lock)
      if (download.sessionId !== sessionId) throw new DomainError('UNAUTHENTICATED')
    }
    return { actor, sessionId, ...(files && { files }), epoch: state.epoch, revision: state.revision, now: state.now }
  }

  private async worklist(tx: Tx, key: PeriodCourseKey, s: Access): Promise<PeriodRow[]> {
    const epochs = await this.d.archive.reconciledEpochs(tx, s.epoch)
    if (!epochs.includes(s.epoch)) throw new DomainError('RECOVERY_REQUIRED')
    const history = await this.d.archive.history(tx, key, epochs, s.files?.download ? s : undefined)
    const prior = new Map(history.map((row) => [row.latest.start, row]))
    if (prior.size !== history.length) throw new DomainError('STALE_REVISION')
    for (const { latest, confirmed } of history) {
      if (
        !belongs(latest, key) ||
        !epochs.includes(latest.epoch) ||
        latest.periodVersion !== latest.policy.version ||
        (confirmed &&
          (!belongs(confirmed, key) ||
            !epochs.includes(confirmed.epoch) ||
            confirmed.start !== latest.start ||
            confirmed.end !== latest.end ||
            confirmed.periodVersion !== latest.periodVersion))
      )
        throw new DomainError('STALE_REVISION')
    }
    const { periods, corrections } = await this.d.clinical.periods(
      tx,
      key,
      s.now,
      history.map((h) => h.latest)
    )
    // Only changes touching this period can invalidate its file. A board refresh alone cannot.
    const windows: RecordPeriodSnapshot[] = periods.map((p) => ({
      id: p.start,
      epoch: s.epoch,
      patientId: key.patientId,
      courseId: key.courseId,
      revision: '0',
      start: p.start,
      end: p.end,
      periodVersion: p.policy.version
    }))
    const revisions = new Map<string, string>()
    for (const event of corrections) {
      if (!epochs.includes(event.epoch)) continue
      // Revisions are preserved on a verified restore. Compare only inherited events.
      for (const p of affectedPeriods({ ...event, epoch: s.epoch }, windows)) {
        if (BigInt(event.revision) > BigInt(s.revision)) throw new DomainError('STALE_REVISION')
        if (BigInt(event.revision) > BigInt(revisions.get(p.start) ?? 0)) revisions.set(p.start, event.revision)
      }
    }
    return periods.map((content) => {
      if (!belongs(content, key)) throw new DomainError('STALE_REVISION')
      const h = prior.get(content.start)
      const fingerprint = (epoch: string) =>
        this.d.sha256(new TextEncoder().encode(JSON.stringify([epoch, content, revisions.get(content.start) ?? '0'])))
      const contentId = fingerprint(s.epoch)
      const unchanged = (file: { epoch: string; contentId: string }) =>
        file.contentId === (file.epoch === s.epoch ? contentId : fingerprint(file.epoch))
      // Unacknowledged files may already be in use at the receiving desk.
      const reference = h?.confirmed ?? h?.latest
      const status: Status = !reference
        ? 'READY'
        : !unchanged(reference)
          ? 'REISSUE'
          : h?.confirmed
            ? 'SAVED'
            : 'AWAITING_CONFIRMATION'
      // A file always belongs to the session that requested it. Never expose its identifier to another desk.
      const own = s.files?.download ? h?.own : undefined
      const previous = own?.contentId === contentId ? h?.previous : undefined
      for (const file of [own, previous]) {
        if (
          file &&
          (!belongs(file, key) ||
            file.actor !== s.actor ||
            file.sessionId !== s.sessionId ||
            file.epoch !== s.epoch ||
            file.start !== content.start ||
            file.end !== content.end ||
            file.periodVersion !== content.policy.version)
        )
          throw new DomainError('STALE_REVISION')
      }
      if (previous && (previous.id === own?.id || previous.contentId === contentId))
        throw new DomainError('STALE_REVISION')
      return {
        ...content,
        epoch: s.epoch,
        contentId,
        delivery: status,
        ...(s.files && { canIssue: s.files.issue && !content.missing.length && own?.contentId !== contentId }),
        ...(own && {
          file: { id: own.id, current: own.contentId === contentId, ...(previous && { previousId: previous.id }) }
        })
      }
    })
  }

  list(actor: string, key: PeriodCourseKey) {
    return this.d.read(async (tx) => this.worklist(tx, key, await this.access(tx, actor, key, 'LIST', false)))
  }

  private async replay(tx: Tx, s: Access, request: PreparePeriod) {
    const previous = await this.d.archive.byRequest(tx, s.actor, request.requestId)
    if (!previous) return null
    if (
      !matches(previous, s, request) ||
      previous.requestId !== request.requestId ||
      previous.contentId !== request.contentId ||
      previous.start !== request.start ||
      previous.end !== request.end
    )
      throw new DomainError('IDEMPOTENCY_KEY_REUSED')
    return previous
  }

  async issue(actor: string, request: PreparePeriod, signal: AbortSignal) {
    const d = this.d
    signal.throwIfAborted()
    if (!request.requestId.trim()) throw new DomainError('INVALID_COMMAND')
    const snapshot = await d.read(async (tx) => {
      const s = await this.access(tx, actor, request, 'ISSUE', false)
      if (s.epoch !== request.epoch) throw new DomainError('STALE_REVISION')
      const prior = await this.replay(tx, s, request)
      if (prior) return { prior }
      const row = forIssue(await this.worklist(tx, request, s), request)
      return { sessionId: s.sessionId, row }
    })
    signal.throwIfAborted()
    if (snapshot.prior) return this.download(actor, request, snapshot.prior.id, signal)
    const { patientId, courseId, start, end, policy, status, presentDays, services, missing } = snapshot.row
    const content: PeriodContent = { patientId, courseId, start, end, policy, status, presentDays, services, missing }
    const bytes = await d.write(content, signal)
    signal.throwIfAborted()
    if (!bytes.length) throw new DomainError('INCOMPLETE_EXPORT')
    const sha256 = d.sha256(bytes)
    return d.uow.run(async (tx) => {
      const s = await this.access(tx, actor, request, 'ISSUE', true)
      if (s.epoch !== request.epoch || s.sessionId !== snapshot.sessionId) throw new DomainError('UNAUTHENTICATED')
      const prior = await this.replay(tx, s, request)
      if (prior) return output(await this.file(tx, s, request, prior.id))
      forIssue(await this.worklist(tx, request, s), request)
      signal.throwIfAborted()
      const file: PeriodFile = {
        id: d.id(),
        actor,
        sessionId: s.sessionId,
        epoch: s.epoch,
        revision: s.revision,
        patientId,
        courseId,
        start,
        end,
        policy,
        status,
        periodVersion: policy.version,
        contentId: request.contentId,
        requestId: request.requestId,
        sha256,
        bytes: bytes.slice(),
        saved: false
      }
      await d.archive.insert(tx, file)
      await this.audit(tx, s, file, 'RECORD_PERIOD_ISSUED')
      signal.throwIfAborted()
      return output(file)
    })
  }

  private async audit(tx: Tx, s: Access, file: PeriodFile, event: 'RECORD_PERIOD_ISSUED' | 'RECORD_PERIOD_SAVED') {
    return this.d.record(tx, {
      actor: s.actor,
      event,
      at: s.now,
      entityType: 'course',
      entity: file.courseId,
      reason: event === 'RECORD_PERIOD_ISSUED' ? 'Tạo tệp hồ sơ theo kỳ' : 'Xác nhận lưu tệp hồ sơ theo kỳ',
      before: null,
      after: {
        exportId: file.id,
        epoch: file.epoch,
        sessionId: s.sessionId,
        revision: file.revision,
        periodVersion: file.periodVersion,
        from: file.start,
        to: file.end,
        sha256: file.sha256
      }
    })
  }

  private async file(tx: Tx, s: Access, key: PeriodCourseKey, id: string) {
    const file = await this.d.archive.issued(tx, id)
    if (!file || file.id !== id || !matches(file, s, key)) throw new DomainError('FORBIDDEN')
    if (this.d.sha256(file.bytes) !== file.sha256) throw new DomainError('INCOMPLETE_EXPORT')
    return file
  }

  // A historical download never writes an acknowledgement, including after a correction.
  async download(actor: string, key: PeriodCourseKey, id: string, signal: AbortSignal) {
    const file = await this.d.read(async (tx) => {
      signal.throwIfAborted()
      const s = await this.access(tx, actor, key, 'DOWNLOAD', false)
      return this.file(tx, s, key, id)
    })
    signal.throwIfAborted()
    // The read snapshot can predate a handoff. Recheck in a short, fresh transaction
    // after reading and hashing the bytes, without holding the desk lock during I/O.
    await this.d.uow.run(async (tx) => {
      const current = await this.access(tx, actor, key, 'DOWNLOAD', true)
      if (!matches(file, current, key)) throw new DomainError('FORBIDDEN')
    })
    signal.throwIfAborted()
    return output(file)
  }

  confirm(actor: string, key: PeriodCourseKey, input: SaveAttestation) {
    return this.d.uow.run(async (tx) => {
      const s = await this.access(tx, actor, key, 'CONFIRM', true)
      if (!this.d.trustedPeriodSave(input)) throw new DomainError('FORBIDDEN')
      const file = await this.file(tx, s, key, input.exportId)
      if (input.sha256 !== file.sha256) throw new DomainError('FORBIDDEN')
      current(await this.worklist(tx, key, s), file)
      if (file.saved) return
      await this.d.archive.confirm(tx, file.id)
      await this.audit(tx, s, file, 'RECORD_PERIOD_SAVED')
    })
  }
}
