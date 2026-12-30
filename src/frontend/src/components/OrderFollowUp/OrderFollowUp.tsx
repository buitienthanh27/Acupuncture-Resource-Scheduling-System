import { useState } from 'react'
import SearchSelect from '../SearchSelect'
import { useConfirmation } from '../../hooks/useConfirmation'
import { label, type Control, type Detail, type Job } from '../../features/clinical/types'
import { Action } from '../../features/clinical/Workspace'
import shell from '../../features/clinical/Clinical.module.css'
import s from './OrderFollowUp.module.css'

type Props = {
  data: Detail
  job: Job
  day?: Detail['dayLimit']
  control: Control
  draft: (active: boolean) => void
}
export default function OrderFollowUp({ data, job, day, control, draft }: Props) {
  const { visitId, visitVersion, orderVersion, sessionVersion, methods = [], availableSlots = 32 } = data
  const [source, note] = useState('')
  const [total, setTotal] = useState('')
  const [ids, select] = useState<string[]>([])
  const scope = [
    visitId,
    data.epoch,
    data.configVersion,
    visitVersion,
    orderVersion,
    day?.day,
    day?.used,
    day?.allowed
  ].join('/')
  const [base, mark] = useState('')
  const stale = !!base && base !== scope
  const { ask, modal } = useConfirmation(control.busy, scope + '/' + sessionVersion)
  const amount = Number(total)
  const chosen = methods.filter((m) => ids.includes(m.id))
  const ordered = ids.map((id) => methods.find((m) => m.id === id)?.name).join(' → ')
  const validAmount = !!day && Number.isInteger(amount) && amount > day.used && amount <= 2147483647
  const valid =
    source.trim() &&
    !stale &&
    (day ? validAmount : ids.length && ids.length === chosen.length && ids.length <= availableSlots)
  function change(reason: string, count: string, values: string[]) {
    const dirty = !!(reason || count || values.length)
    draft(dirty)
    mark(dirty ? base || scope : '')
    note(reason)
    setTotal(count)
    select(values)
  }
  const date = day?.day.split('-').reverse().join('/')
  const patient = job.patientName + ' · ' + job.patientCode
  function confirm() {
    if (!valid) return
    const command = day
      ? { action: 'APPROVE_DAY', visitId, visitVersion, day: day.day, total: amount, reason: source.trim() }
      : { action: 'SUPPLEMENT', visitId, sessionVersion, orderVersion, appendVersionIds: ids, source: source.trim() }
    ask({
      title: day ? 'Duyệt tổng ' + amount + ' suất ngày ' + date + '?' : 'Ký bổ sung chỉ định?',
      message: patient,
      details: (
        <>
          <strong>{day ? 'Đã dùng ' + day.used + ' suất · Còn ' + (amount - day.used) + ' sau duyệt' : ordered}</strong>
          <p>{source.trim()}</p>
          <p>
            {day
              ? 'Điều phối vẫn cần phân giường.'
              : 'Giữ phần đã làm và đang chạy. Điều phối sẽ phân lại phần còn lại.'}
          </p>
        </>
      ),
      action: day ? 'Duyệt tổng suất' : 'Ký bổ sung',
      run: async () => {
        if (
          await control.send(
            data,
            command,
            day ? 'Đã duyệt tổng suất trong ngày.' : 'Đã chuyển phần bổ sung cho Điều phối.'
          )
        )
          change('', '', [])
      }
    })
  }
  return (
    <div className={shell.body}>
      <section className={s.form}>
        <h2>{day ? 'Duyệt suất trong ngày' : 'Chỉ định đang thực hiện'}</h2>
        {day ? (
          <div className={s.summary}>
            <strong>{date}</strong>
            <span>
              Đã dùng {day.used} / {day.allowed} suất
            </span>
          </div>
        ) : (
          <div>
            {data.steps?.map((step) => (
              <div key={step.id} className={s.step}>
                <strong>
                  {step.method} · {label[step.kind] ?? step.kind}
                </strong>
                <span>
                  {step.status === 'COMPLETED'
                    ? 'Đã xong'
                    : step.status === 'IN_PROGRESS'
                      ? 'Đang làm'
                      : step.status === 'PAUSED'
                        ? 'Tạm dừng'
                        : 'Chưa làm'}
                </span>
              </div>
            ))}
          </div>
        )}
        {data.awaitingPlan ? (
          <div className={s.summary}>
            <strong>Chờ Điều phối phân lại</strong>
            <span>{data.awaitingMethods?.join(' → ')}</span>
          </div>
        ) : stale ? (
          <div role='alert'>
            Thông tin đã thay đổi. <button onClick={() => change('', '', [])}>Bỏ nháp và đối chiếu lại</button>
          </div>
        ) : !day && (!availableSlots || !methods.length) ? (
          <p>{availableSlots ? 'Không còn thủ thuật khác để bổ sung.' : 'Đã đạt giới hạn thủ thuật.'}</p>
        ) : (
          <>
            {day ? (
              <label>
                Tổng suất trong ngày (gồm suất đã dùng)
                <input
                  inputMode='numeric'
                  type='number'
                  min={day.used + 1}
                  max={2147483647}
                  value={total}
                  onChange={(e) => change(source, e.target.value, ids)}
                />
                {total && !validAmount && <small role='alert'>Nhập số nguyên lớn hơn {day.used}.</small>}
              </label>
            ) : (
              <>
                <label>
                  Thủ thuật bổ sung
                  <SearchSelect
                    value=''
                    disabled={ids.length >= availableSlots}
                    onChange={(e) => {
                      const id = e.target.value
                      if (id && !ids.includes(id)) change(source, total, [...ids, id])
                    }}
                  >
                    <option value=''>Chọn thủ thuật</option>
                    {methods.map((m) => (
                      <option key={m.id} value={m.id} disabled={ids.includes(m.id)}>
                        {m.name}
                      </option>
                    ))}
                  </SearchSelect>
                </label>
                {ids.map((id, index) => (
                  <div className={s.step} key={id}>
                    <strong>
                      {index + 1}. {methods.find((m) => m.id === id)?.name ?? 'Cần chọn lại'}
                    </strong>
                    <button
                      aria-label={'Bỏ thủ thuật ' + (index + 1)}
                      onClick={() =>
                        change(
                          source,
                          total,
                          ids.filter((x) => x !== id)
                        )
                      }
                    >
                      Bỏ
                    </button>
                  </div>
                ))}
              </>
            )}
            <label>
              {day ? 'Lý do duyệt' : 'Căn cứ bổ sung'}
              <textarea
                rows={2}
                maxLength={day ? 500 : 120}
                value={source}
                onChange={(e) => change(e.target.value, total, ids)}
              />
            </label>
            <Action busy={control.busy} disabled={!valid} onClick={confirm}>
              {day ? 'Xem lại tổng suất' : 'Xem lại chỉ định bổ sung'}
            </Action>
          </>
        )}
      </section>
      {modal}
    </div>
  )
}
