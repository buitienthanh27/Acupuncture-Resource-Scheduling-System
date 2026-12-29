import ExecutionReview from '../ExecutionReview'
import RecordDiffViewer, { type DiffField } from '../RecordDiffViewer'
import { dateLabel, outcomes } from '../CourseClosure'
import type { ClosureDocument, ClosureSummary } from '../../types/medical-record.type'
import type { Detail } from '../../features/clinical/types'
import r from './CourseRecord.module.css'

const when = new Intl.DateTimeFormat('vi-VN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh'
})

export function RecordSummary({
  data,
  paperPending,
  waiting
}: {
  data: Detail
  paperPending: boolean
  waiting: boolean
}) {
  const { completed, total, closure, discharged, verified, decision, state } = data
  const early = closure?.outcome === 'EARLY_STOP'
  const course = early
    ? 'Đã kết thúc sớm'
    : decision
      ? 'Đã kết thúc đợt'
      : state === 'INTERRUPTED'
        ? 'Lượt đã dừng'
        : 'Đã kết thúc lượt'
  const record = discharged
    ? 'Đã ghi ra viện'
    : verified
      ? 'Đã hoàn thiện hồ sơ'
      : waiting
        ? 'Chờ bác sĩ bổ sung'
        : data.midCourse
          ? 'Kiểm giữa đợt'
          : decision
            ? 'Đang đối chiếu'
            : 'Chưa có quyết định kết thúc'
  const paper = closure?.requestReason
    ? 'Chờ Điều phối đính chính'
    : paperPending
      ? 'Cần kiểm lại giấy'
      : closure?.reviewedAt
        ? 'Đã kiểm đính chính'
        : null
  const progressText = completed + (total !== null ? ' / ' + total : '') + ' buổi'
  return (
    <section className={r.summary} aria-label='Tóm tắt hồ sơ'>
      <div className={r.states}>
        <span>{course}</span>
        <span>{record}</span>
        {paper && <strong>{paper}</strong>}
        <span>Đã giao cho bạn</span>
      </div>
      <div className={r.progressRow}>
        <p>
          {decision || early ? 'Đã thực hiện' : 'Tiến độ liệu trình'} <strong>{progressText}</strong>
        </p>
        {!decision && !closure && !discharged && !verified && total !== null && total > 0 && (
          <progress
            aria-label='Tiến độ liệu trình'
            aria-valuetext={progressText}
            max={total}
            value={Math.min(completed, total)}
          />
        )}
      </div>
    </section>
  )
}

function closureFields(value: ClosureSummary) {
  return [outcomes[value.outcome], value.decision, value.signer, dateLabel(value.signedOn), value.destination]
}

export function ClosureReview({ closure, decision }: { closure?: ClosureDocument | null; decision: string }) {
  if (!closure)
    return (
      <section>
        <h3>Quyết định kết thúc đợt</h3>
        <p>{decision}</p>
      </section>
    )
  const current = closureFields(closure)
  const previous = closure.previous ? closureFields(closure.previous) : null
  const fields: DiffField[] = ['Hình thức', 'Căn cứ', 'Bác sĩ ký', 'Ngày ký', 'Nơi chuyển đến'].flatMap(
    (label, index) => {
      const before = previous?.[index] ?? null,
        after = current[index] ?? null
      return before === null && after === null ? [] : [{ id: String(index), label, before, after }]
    }
  )
  return (
    <section className={r.closure}>
      <div className={r.sectionHeader}>
        <h3>Quyết định kết thúc đợt</h3>
        <span>{closure.source === 'SIGNED_PAPER' ? 'Giấy bác sĩ ký' : 'Bác sĩ ghi trực tiếp'}</span>
      </div>
      {previous ? (
        <>
          <div className={r.correctionNote}>
            {closure.correctionReason && (
              <p>
                <strong>Lý do đính chính</strong> {closure.correctionReason}
              </p>
            )}
            <p>
              Người ghi · {closure.recorder} · {when.format(closure.recordedAt)}
            </p>
          </div>
          <RecordDiffViewer title='So sánh đính chính' fields={fields} />
        </>
      ) : (
        <>
          <dl className={r.facts}>
            {fields.map((field) => (
              <div key={field.id}>
                <dt>{field.label}</dt>
                <dd>{field.after}</dd>
              </div>
            ))}
          </dl>
          <small>
            Người ghi · {closure.recorder} · {when.format(closure.recordedAt)}
          </small>
        </>
      )}
    </section>
  )
}

export function RecordTimeline({ data }: { data: Detail }) {
  const { closure, earlier, recordHistory: history } = data
  const events = (earlier ?? []).flatMap((item) => [
    { id: item.id + '-request', title: 'Yêu cầu bổ sung', at: item.requestedAt, note: item.reason },
    { id: item.id + '-reply', title: 'Bác sĩ bổ sung', at: item.repliedAt, note: item.reply }
  ])
  if (closure)
    events.push({
      id: 'closure',
      title: closure.revision > 1 ? 'Gửi bản đính chính' : 'Ghi quyết định kết thúc',
      at: closure.recordedAt,
      note: closure.recorder
    })
  for (const check of history?.paperChecks ?? []) {
    events.push({
      id: 'paper-' + check.revision,
      title: 'Đã kiểm lại giấy · Bản ' + check.revision,
      at: check.at,
      note: check.reviewer
    })
  }
  if (!history?.paperChecks?.length && closure?.reviewedAt)
    events.push({ id: 'review', title: 'Đã kiểm lại giấy', at: closure.reviewedAt, note: '' })
  if (history?.verifiedAt)
    events.push({ id: 'verified', title: 'Hoàn thiện hồ sơ', at: history.verifiedAt, note: history.verifiedBy ?? '' })
  if (history?.dischargedAt)
    events.push({ id: 'discharge', title: 'Ghi ra viện', at: history.dischargedAt, note: history.dischargedBy ?? '' })
  for (const review of history?.reviews ?? []) {
    events.push({
      id: review.id,
      title: 'Đính chính thực hiện',
      at: review.at,
      note: review.procedure + ' · ' + review.actor
    })
    if (review.reviewedAt)
      events.push({
        id: review.id + '-checked',
        title: 'Đã đối chiếu thủ thuật',
        at: review.reviewedAt,
        note: review.reviewer ?? ''
      })
  }
  if (!events.length) return null
  return (
    <details className={r.history + ' ' + r.auditTimeline}>
      <summary>
        <strong>Lịch sử hồ sơ</strong>
        {earlier?.length ? <span>Trao đổi trước đó ({earlier.length})</span> : null}
      </summary>
      <ol>
        {events
          .sort((a, b) => b.at - a.at)
          .map((event) => (
            <li key={event.id}>
              <div>
                <strong>{event.title}</strong>
                <time dateTime={new Date(event.at).toISOString()}>{when.format(event.at)}</time>
              </div>
              {event.note && <p>{event.note}</p>}
            </li>
          ))}
      </ol>
      {history?.reviews
        .filter((item) => item.reviewedAt !== null)
        .map((item) => (
          <details key={item.id}>
            <summary>
              {item.procedure} · {when.format(item.at)} · {item.reviewer} đã kiểm
            </summary>
            <ExecutionReview review={item} />
          </details>
        ))}
    </details>
  )
}
