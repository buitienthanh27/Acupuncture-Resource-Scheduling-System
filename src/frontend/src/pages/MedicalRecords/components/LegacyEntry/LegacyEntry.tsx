import { useEffect, useState } from 'react'
import CopyField from '../../../../components/CopyField'
import SearchSelect from '../../../../components/SearchSelect'
import { Sheet } from '../../../../features/clinical/Workspace'
import type { Job } from '../../../../features/clinical/types'
import { useConfirmation } from '../../../../hooks/useConfirmation'
import { Icon } from '../../../../features/resources/Art'
import useLegacyEntry from '../../../../hooks/useLegacyEntry'
import { LoadingSkeleton } from '../../../../shared/ui/Workspace'
import type { EntryItem, EntryViewer, LegacyTarget } from '../../../../types/medical-record.type'
import s from './LegacyEntry.module.css'

const labels = { method: 'Thủ thuật', time: 'Thời gian', employee: 'Mã nhân viên' }
const status = { PENDING: 'Chờ nhập', RECHECK: 'Cần kiểm lại', CONFIRMED: 'Đã nhập' }
const when = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh'
})
const keyOf = (target: LegacyTarget) => target.visitId + '/' + target.day
type Props = EntryViewer & { targets: LegacyTarget[]; job: Job; refresh: number; busy: boolean }

export default function LegacyEntry(props: Props) {
  const [key, choose] = useState('')
  const active = props.targets.find((t) => keyOf(t) === key)
  useEffect(() => {
    if (!active) choose('')
  }, [active])
  return (
    <>
      <button
        className={s.open}
        disabled={props.busy}
        aria-haspopup='dialog'
        onClick={() => choose(keyOf(props.targets[0]!))}
      >
        Sao chép dữ liệu
      </button>
      {active && <EntrySheet key={key} {...props} active={active} choose={choose} />}
    </>
  )
}

function EntrySheet(props: Props & { active: LegacyTarget; choose: (value: string) => void }) {
  const { active, choose, job, targets, refresh } = props
  const { view, error, notice, denied, saving, load, confirm } = useLegacyEntry(props, active, refresh)
  const items = view?.items ?? []
  const confirmed = items.filter((i) => i.status === 'CONFIRMED').length
  const scope = JSON.stringify([
    view?.epoch,
    view?.configVersion,
    items.map((i) => [i.sourceId, i.field, i.revision, i.canConfirm, i.status])
  ])
  const { ask, modal } = useConfirmation(saving, scope)
  const sources = [...new Set(items.map((i) => i.sourceId))]
  const days = targets.map((t) => {
    const sameDay = targets.filter((x) => x.day === t.day)
    return {
      key: keyOf(t),
      label: t.day.split('-').reverse().join('/') + (sameDay.length > 1 ? ' · Lượt ' + (sameDay.indexOf(t) + 1) : '')
    }
  })
  const day = days.find((d) => d.key === keyOf(active))!.label
  const patient = job.patientName + ' · ' + job.patientCode
  function review(item: EntryItem, occurrence: string) {
    const removed = item.value === null
    ask({
      title: removed ? 'Đã đối chiếu mục chuyển ngày?' : 'Đã nhập vào phần mềm cũ?',
      message: patient + ' · ' + day,
      action: removed ? 'Xác nhận đã kiểm' : 'Xác nhận đã nhập',
      details: (
        <div className={s.check}>
          <strong>
            {occurrence} · {labels[item.field]}
          </strong>
          <p>{removed ? 'Mục này không còn thuộc ngày đã chọn.' : item.value}</p>
          <p>Xác nhận khi đã kiểm tra bên phần mềm cũ.</p>
        </div>
      ),
      run: () => void confirm(item)
    })
  }
  return (
    <Sheet title='Nhập sang phần mềm cũ' busy={saving} dismiss={() => choose('')}>
      <div className={s.identity}>
        <strong>{job.patientName}</strong>
        <span>{job.patientCode}</span>
        {days.length === 1 ? (
          <time dateTime={active.day}>{day}</time>
        ) : (
          <SearchSelect
            aria-label='Ngày và lượt điều trị'
            value={keyOf(active)}
            disabled={saving}
            onChange={(e) => choose(e.currentTarget.value)}
          >
            {days.map((d) => (
              <option key={d.key} value={d.key}>
                {d.label}
              </option>
            ))}
          </SearchSelect>
        )}
      </div>
      {error ? (
        <div className={s.error}>
          <p role='alert'>{error}</p>
          {!denied && <button onClick={() => void load()}>Kiểm tra lại</button>}
        </div>
      ) : !view ? (
        <LoadingSkeleton label='Đang tải trường dữ liệu…' />
      ) : !items.length ? (
        <p role='status'>Không có dữ liệu cần nhập trong lượt này.</p>
      ) : (
        <>
          <div className={s.progress}>
            <strong>
              {confirmed}/{items.length} đã đối chiếu
            </strong>
            <span role='status'>{saving ? 'Đang lưu…' : notice}</span>
            <button aria-label='Tải lại dữ liệu cần nhập' disabled={saving} onClick={() => void load()}>
              <Icon name='reload' />
            </button>
          </div>
          {sources.map((id, index) => {
            const group = items.filter((i) => i.sourceId === id)
            const number = 'Lần thực hiện ' + (index + 1)
            const method = group.find((i) => i.field === 'method')?.value
            return (
              <section key={id} aria-label={number} className={s.group}>
                {sources.length > 1 && <h3>{number}</h3>}
                {group.map((item) => (
                  <FieldRow
                    key={[item.field, item.revision, item.status].join('/')}
                    item={item}
                    disabled={saving}
                    review={() => review(item, method && item.field !== 'method' ? method : number)}
                  />
                ))}
              </section>
            )
          })}
        </>
      )}
      {modal}
    </Sheet>
  )
}

function FieldRow({ item, disabled, review }: { item: EntryItem; disabled: boolean; review: () => void }) {
  const name = labels[item.field]
  const done = item.status === 'CONFIRMED'
  const removed = item.value === null
  const acknowledge = (pending: boolean) =>
    done ? null : item.canConfirm ? (
      <button className={s.confirm} disabled={disabled || pending} aria-label={'Xác nhận ' + name} onClick={review}>
        {disabled ? 'Đang lưu…' : 'Xác nhận'}
      </button>
    ) : (
      <small>Chỉ xem</small>
    )
  return (
    <div className={s.row} data-state={item.status}>
      <div className={s.title}>
        <strong>{name}</strong>
        <span>
          {done && <Icon name='check' />}
          {removed && done ? 'Đã kiểm' : status[item.status]}
          {done && item.last && ' · ' + when.format(item.last.recordedAt)}
        </span>
      </div>
      {item.value === null ? (
        <>
          <p>Không còn thuộc ngày này</p>
          {acknowledge(false)}
        </>
      ) : (
        <CopyField label={name} value={item.value} disabled={disabled}>
          {acknowledge}
        </CopyField>
      )}
    </div>
  )
}
