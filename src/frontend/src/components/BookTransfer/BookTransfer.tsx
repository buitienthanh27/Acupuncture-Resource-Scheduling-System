import { useState } from 'react'
import type { Control, Detail, Job, Options } from '../../features/clinical/types'
import { can, time } from '../../features/clinical/types'
import type { BookEntry, Duration } from '../../types/order-draft.type'
import { useConfirmation } from '../../hooks/useConfirmation'
import SearchSelect from '../SearchSelect'
import { BookComparison } from '../BookFields'
import s from './BookTransfer.module.css'

type Props = {
  data: Detail
  job: Job
  entry: BookEntry
  options: Options
  control: Control
  fresh: boolean
  applied: boolean
  apply: (entry: BookEntry, version: number, scope: Duration | '') => void
}

export default function BookTransfer({ data, job, entry, control, options, fresh, applied, apply }: Props) {
  const row = data.bookDraft
  const [selecting, open] = useState(false)
  const [recipientId, choose] = useState('')
  const recipients = data.draftRecipients ?? []
  const recipient = recipients.find((e) => e.id === recipientId)
  const { ask, modal } = useConfirmation(control.busy, [row?.version, data.configVersion, data.visitVersion].join(':'))
  if (data.clinicalReview || !can(data, 'SIGN_ORDER')) return null
  const key = {
    visitId: data.visitId,
    visitVersion: data.visitVersion,
    examVersion: data.examVersion,
    draftVersion: row?.version ?? 0
  }
  const allowed = can(data, 'REQUEST_DRAFT')
  const locked = !fresh || control.busy
  const working = row?.status === 'REQUESTED'
  const returned = row?.status === 'SUBMITTED'
  const active = row && row.status !== 'RECALLED'
  if (!active && (!allowed || !recipients.length)) return null
  function request() {
    if (!recipient) return
    ask({
      title: 'Gửi yêu cầu nhập theo sổ?',
      message: job.patientName + ' · ' + job.patientCode + ' · ' + recipient.name + ' · Theo sổ đã ký',
      action: 'Gửi yêu cầu',
      run: async () => {
        if (await control.send(data, { ...key, action: 'REQUEST_DRAFT', recipientId, entry }, 'Đã gửi yêu cầu.'))
          open(false)
      }
    })
  }
  function recall() {
    if (!row) return
    ask({
      title: 'Thu hồi nháp?',
      message:
        job.patientName + ' · ' + job.patientCode + ' · ' + row.recipient + ' sẽ không thể gửi thêm. Bác sĩ tự nhập.',
      action: 'Thu hồi',
      run: () => void control.send(data, { ...key, action: 'RECALL_DRAFT' }, 'Đã thu hồi yêu cầu.')
    })
  }
  return (
    <section aria-label='Nháp theo sổ' className={s.block} data-compact={!active && !selecting}>
      <div className={s.line}>
        {active && (
          <strong>
            {working ? 'Chờ nhập' : returned ? 'Nháp từ' : 'Cần làm rõ'} · {row.recipient} · {time(row.at)}
          </strong>
        )}
        {returned && allowed && (
          <details className={s.more}>
            <summary>Thao tác</summary>
            <div className={s.line}>
              {allowed && !!recipients.length && (
                <button disabled={locked} onClick={() => open(true)}>
                  Gửi lại
                </button>
              )}
              {allowed && (
                <button disabled={control.busy} onClick={recall}>
                  Thu hồi
                </button>
              )}
            </div>
          </details>
        )}
        {!returned && allowed && !!recipients.length && !working && !selecting && (
          <button disabled={locked} onClick={() => open(true)}>
            {active ? 'Gửi lại' : 'Nhờ Hồ sơ nhập'}
          </button>
        )}
        {!returned && allowed && active && (
          <button disabled={control.busy} onClick={recall}>
            Thu hồi
          </button>
        )}
      </div>
      {row?.status === 'UNCLEAR' && <p role='alert'>{row.reason}</p>}
      {selecting && !working && (
        <div className={s.line}>
          <SearchSelect aria-label='Người nhập nháp' value={recipientId} onChange={(e) => choose(e.target.value)}>
            <option value=''>Chọn người nhập</option>
            {recipients.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </SearchSelect>
          <button disabled={control.busy} onClick={() => open(false)}>
            Hủy
          </button>
          <button className={s.primary} disabled={locked || !recipient} onClick={request}>
            Gửi yêu cầu
          </button>
        </div>
      )}
      {returned && (
        <>
          {applied ? (
            <details className={s.more}>
              <summary>Xem đối chiếu</summary>
              <BookComparison before={row.before} entry={row.entry} catalog={options} />
            </details>
          ) : (
            <BookComparison before={row.before} entry={row.entry} catalog={options} />
          )}
          {row.configVersion !== data.configVersion ? (
            <p role='alert'>Danh mục đã đổi. Thu hồi và đối chiếu lại.</p>
          ) : applied ? (
            <small role='status'>Đã đưa bản {row.version} vào chỉ định</small>
          ) : data.orderBase ? (
            <fieldset className={s.applyScope} disabled={locked}>
              <legend>Áp dụng bản nháp</legend>
              <button type='button' onClick={() => apply(row.entry, row.version, 'VISIT')}>
                Chỉ buổi này
              </button>
              <button type='button' onClick={() => apply(row.entry, row.version, 'COURSE')}>
                Từ buổi này đến hết đợt
              </button>
            </fieldset>
          ) : (
            <button
              type='button'
              className={s.primary}
              disabled={locked}
              onClick={() => apply(row.entry, row.version, '')}
            >
              Áp dụng bản nháp
            </button>
          )}
        </>
      )}
      {modal}
    </section>
  )
}
