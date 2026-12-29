import { useEffect, useRef, useState } from 'react'
import { useConfirmation } from '../../hooks/useConfirmation'
import buttons from '../resources/Resources.module.css'
import { AssessmentFields } from './Doctor'
import { OrderVerification } from './OrderVerification'
import { verificationLabel } from './verificationLabels'
import type { Control, ReviewQueue as Queue } from './types'
import s from './Clinical.module.css'

const empty = { source: '', reason: '' }
const trimmed = (v: typeof empty) => ({ source: v.source.trim(), reason: v.reason.trim() })
type Item = Queue['items'][number]

export function ReviewQueue({
  queue,
  viewer,
  control,
  refreshing,
  back,
  leave,
  draft
}: {
  queue: Queue
  viewer: string
  control: Control
  refreshing: boolean
  back: () => void
  leave: (next: () => void) => void
  draft: (dirty: boolean) => void
}) {
  const [selected, select] = useState('')
  const item = queue.items.find((row) => row.id === selected)
  const verification = queue.verifications?.find((row) => row.id === selected)
  const backButton = useRef<HTMLButtonElement>(null)
  const left = !!selected && !item && !verification
  useEffect(() => {
    if (left && !refreshing && !control.busy && document.activeElement === document.body) backButton.current?.focus()
  }, [left, refreshing, control.busy])
  const count = queue.items.length + (queue.verifications?.length ?? 0)
  // A background read blocks decisions on stale data, not leaving the queue.
  const writing = refreshing ? { ...control, busy: true } : control
  return (
    <section className={s.reviewQueue} aria-label='Hàng chờ duyệt chuyên môn'>
      <div className={s.head}>
        <h2>Hàng chờ duyệt</h2>
        <b>{count}</b>
        <button ref={backButton} onClick={() => leave(back)} disabled={control.busy}>
          Về Bàn khám
        </button>
      </div>
      <div className={s.reviewColumns} aria-busy={refreshing}>
        <div className={s.list}>
          {queue.items.map((row) => (
            <button
              className={s.row}
              key={row.id}
              aria-current={item === row}
              disabled={control.busy}
              onClick={() => {
                if (row.id !== selected) leave(() => select(row.id))
              }}
            >
              <strong>{row.patientName}</strong>
              <small>{row.patientCode}</small>
              <span>
                {[row.category ? 'Rà nhóm bệnh' : null, row.diagnosis ? 'Rà chuỗi mã' : null]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </button>
          ))}
          {queue.verifications?.map((row) => (
            <button
              className={s.row}
              key={row.id}
              aria-current={verification === row}
              disabled={control.busy}
              onClick={() => {
                if (row.id !== selected) leave(() => select(row.id))
              }}
            >
              <strong>{row.patientName}</strong>
              <small>{row.patientCode}</small>
              <span>{verificationLabel[row.kind]}</span>
            </button>
          ))}
        </div>
        {verification ? (
          <OrderVerification key={verification.id} row={verification} viewer={viewer} control={writing} draft={draft} />
        ) : item ? (
          <ReviewForm key={item.id} item={item} queue={queue} control={writing} draft={draft} />
        ) : (
          <p className={s.empty} role='status'>
            {selected
              ? 'Nội dung này đã rời hàng chờ.'
              : count
                ? 'Chọn lượt để xem căn cứ và ghi kết quả.'
                : 'Chưa có nội dung cần quyền của anh/chị.'}
          </p>
        )}
      </div>
    </section>
  )
}

function ReviewForm({
  item,
  queue,
  control,
  draft
}: {
  item: Item
  queue: Queue
  control: Control
  draft: (dirty: boolean) => void
}) {
  const { ask, modal } = useConfirmation(control.busy, [item.id, item.version, queue.configVersion].join(':'))
  const [category, setCategory] = useState(empty),
    [diagnosis, setDiagnosis] = useState(empty)
  const [outcome, setOutcome] = useState<'APPROVE' | 'RETURN' | 'DECLINE'>('APPROVE')
  const [choice, setPart] = useState<'CATEGORY' | 'DIAGNOSIS'>(item.category ? 'CATEGORY' : 'DIAGNOSIS')
  const [reason, setReason] = useState('')
  const group = item.category ? trimmed(category) : empty,
    code = item.diagnosis ? trimmed(diagnosis) : empty
  const part = item.category && item.diagnosis ? choice : item.category ? 'CATEGORY' : 'DIAGNOSIS'
  const selected = [group, code].filter((x) => x.source || x.reason)
  const approving = outcome === 'APPROVE'
  const allowed = approving ? selected.length > 0 && selected.every((x) => x.source && x.reason) : !!reason.trim()
  const title = approving ? 'Ghi kết quả duyệt' : outcome === 'RETURN' ? 'Yêu cầu bổ sung' : 'Không phê duyệt'
  function submit() {
    if (!allowed) return
    ask({
      title: title + '?',
      message: approving
        ? 'Kết quả lưu cho lượt ' + item.patientCode + '. Chỉ định vẫn chờ bác sĩ phụ trách ký.'
        : 'Yêu cầu rời hàng chờ và kết quả được gửi về bác sĩ phụ trách.',
      action: title,
      danger: outcome === 'DECLINE',
      run: async () => {
        if (
          await control.send(
            queue,
            {
              action: 'DECIDE_CLINICAL_REVIEW',
              reviewId: item.id,
              reviewVersion: item.version,
              outcome,
              ...(approving
                ? { ...(group.source ? { category: group } : {}), ...(code.source ? { diagnosis: code } : {}) }
                : { part, reason: reason.trim() })
            },
            approving ? 'Đã lưu kết quả duyệt.' : 'Đã gửi kết quả về bác sĩ phụ trách.'
          )
        )
          draft(false)
      }
    })
  }
  return (
    <div className={s.body}>
      <div className={s.fields}>
        <h3>
          {item.patientName} · {item.patientCode}
        </h3>
        <p>Căn cứ chỉ định · {item.source}</p>
        {item.note && <p>Căn cứ bổ sung · {item.note}</p>}
        <label>
          Kết quả
          <select
            value={outcome}
            onChange={(e) => {
              setOutcome(e.target.value as typeof outcome)
              draft(true)
            }}
          >
            <option value='APPROVE'>Ghi quyết định</option>
            <option value='RETURN'>Yêu cầu bổ sung</option>
            <option value='DECLINE'>Không phê duyệt</option>
          </select>
        </label>
        {item.category && (
          <section className={s.reviewFields} aria-label='Rà nhóm bệnh'>
            <h3>Rà nhóm bệnh</h3>
            <p>
              {item.category.from ?? 'Nhóm đã xác nhận'} → {item.category.to ?? 'Nhóm đề xuất'}
            </p>
            {approving && (
              <AssessmentFields
                subject='nhóm bệnh'
                value={category}
                change={(value) => {
                  setCategory(value)
                  draft(true)
                }}
              />
            )}
          </section>
        )}
        {item.diagnosis && (
          <section className={s.reviewFields} aria-label='Rà chuỗi mã'>
            <h3>Rà chuỗi mã</h3>
            <p>
              {item.diagnosis.before} → {item.diagnosis.code} · {item.diagnosis.consecutive} buổi liên tiếp
            </p>
            {approving && (
              <AssessmentFields
                subject='chuỗi mã'
                value={diagnosis}
                change={(value) => {
                  setDiagnosis(value)
                  draft(true)
                }}
              />
            )}
          </section>
        )}
        {!approving && (
          <>
            {item.category && item.diagnosis && (
              <label>
                Nội dung cần xử lý
                <select value={part} onChange={(e) => setPart(e.target.value as typeof part)}>
                  <option value='CATEGORY'>Nhóm bệnh</option>
                  <option value='DIAGNOSIS'>Chuỗi mã</option>
                </select>
              </label>
            )}
            <label>
              Lý do
              <textarea
                value={reason}
                maxLength={500}
                onChange={(e) => {
                  setReason(e.target.value)
                  draft(true)
                }}
              />
            </label>
          </>
        )}
        <button className={buttons.primary} disabled={control.busy || !allowed} onClick={submit}>
          {title}
        </button>
      </div>
      {modal}
    </div>
  )
}
