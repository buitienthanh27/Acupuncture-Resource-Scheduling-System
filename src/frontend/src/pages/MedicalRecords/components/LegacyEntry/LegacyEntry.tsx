import LoadingSkeleton from '../../../../components/LoadingSkeleton'
import { useEffect, useRef, useState } from 'react'
import ChoiceBar from '../../../../components/ChoiceBar'
import CopyField from '../../../../components/CopyField'
import SearchSelect from '../../../../components/SearchSelect'
import { Sheet } from '../../../../features/clinical/Workspace'
import type { Job } from '../../../../features/clinical/types'
import { useConfirmation } from '../../../../hooks/useConfirmation'
import { Icon } from '../../../../features/resources/Art'
import useLegacyEntry from '../../../../hooks/useLegacyEntry'
import type {
  EntryInterval,
  EntryItem,
  EntryItemKey,
  EntryViewer,
  LegacyTarget
} from '../../../../types/medical-record.type'
import s from './LegacyEntry.module.css'

const entryModes = [
  { id: 'quick', label: 'Nhập nhanh' },
  { id: 'separate', label: 'Từng bước' }
] as const
type EntryMode = (typeof entryModes)[number]['id']
const noItems: EntryItem[] = []
const labels = { method: 'Thủ thuật', time: 'Thời gian', employee: 'Mã nhân viên' }
const status = { PENDING: 'Chờ nhập', RECHECK: 'Cần kiểm lại', CONFIRMED: 'Đã nhập' }
const segmentDate = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
})
const segmentTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
})

function IntervalList({ intervals }: { intervals: EntryInterval[] | undefined }) {
  if (!intervals?.length) return null
  return (
    <ul className={s.intervals} aria-label='Thời gian thực hiện theo từng đoạn'>
      {intervals.map(({ start, end, employee }, i) => {
        const from = segmentDate.format(start)
        const to = segmentDate.format(end)
        return (
          <li key={i}>
            {employee && <strong>{employee}</strong>}
            <span>
              {from} · {segmentTime.format(start)}
            </span>
            <span>
              – {from !== to && to + ' · '}
              {segmentTime.format(end)}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
const when = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh'
})
const keyOf = (target: LegacyTarget) => [target.patientId, target.courseId, target.visitId, target.day].join('/')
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

export function EntrySheet(
  props: Props & {
    active: LegacyTarget
    choose: (value: string) => void
    back?: () => void
    nextDayVisit?: () => void
    visitNumber?: number
  }
) {
  const { active, choose, job, targets, refresh } = props
  const { view, error, notice, denied, saving, load, confirm } = useLegacyEntry(props, active, refresh)
  const items = view?.items ?? noItems
  const [choice, setChoice] = useState<EntryMode>()
  const [comparison, compare] = useState<{ item: EntryItem; manual: boolean }>()
  const inline = comparison && items.includes(comparison.item) ? comparison : undefined
  const editable = items.filter((i) => i.value !== null && i.canConfirm && i.status !== 'CONFIRMED')
  // A correction can be checked against the destination without overwriting the clipboard.
  const mode = choice ?? (editable.some((i) => i.status === 'PENDING') ? 'quick' : 'separate')
  const progress = useRef<HTMLSpanElement>(null)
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
  const day =
    days.find((d) => d.key === keyOf(active))!.label + (props.visitNumber ? ' · Lượt ' + props.visitNumber : '')
  const removedCount = items.filter((i) => i.value === null).length
  const alternatives = targets.filter(
    (t) =>
      t.visitId === active.visitId &&
      t.courseId === active.courseId &&
      t.patientId === active.patientId &&
      t.day !== active.day
  )
  const other = alternatives.length === 1 ? alternatives[0] : undefined
  const fields = useRef<HTMLDivElement>(null)
  // An SSE refresh can unmount the next button just after it received focus.
  // Keep only the confirmed field key until the user moves to another control.
  const pendingFocus = useRef<EntryItemKey | undefined>(undefined)
  function leaveField(event: React.FocusEvent) {
    if (event.relatedTarget) pendingFocus.current = undefined
  }
  useEffect(() => {
    const item = pendingFocus.current
    if (!item || saving || (!view && !error)) return
    const at = items.findIndex(
      (i) =>
        i.sourceId === item.sourceId &&
        i.field === item.field &&
        i.revision === item.revision &&
        i.status === 'CONFIRMED'
    )
    if (at < 0 || error) {
      pendingFocus.current = undefined
      return
    }
    const needsReview = (i: EntryItem) => i.status !== 'CONFIRMED' && i.canConfirm
    const next = items.slice(at + 1).find(needsReview) ?? items.find(needsReview)
    const focus = requestAnimationFrame(() => {
      const root = fields.current
      if (pendingFocus.current !== item || !root?.closest('dialog[open]') || document.activeElement !== document.body)
        return
      if (!next) {
        progress.current?.focus()
        return
      }
      const target = root.querySelector<HTMLElement>('[data-entry-index="' + items.indexOf(next) + '"] button:enabled')
      target?.focus()
    })
    return () => cancelAnimationFrame(focus)
  }, [items, saving, error, view])
  const patient = job.patientName + ' · ' + job.patientCode
  function accept(item: EntryItem) {
    pendingFocus.current = { sourceId: item.sourceId, field: item.field, revision: item.revision }
    compare(undefined)
    void confirm(item)
  }
  function review(item: EntryItem, occurrence: string, manual?: boolean) {
    if (props.back && manual !== undefined && item.status === 'PENDING' && item.value !== null && item.canConfirm) {
      compare({ item, manual })
      return
    }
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
          {manual && item.value !== null ? (
            <ManualSelection label={labels[item.field]} value={item.value} />
          ) : (
            <p>{removed ? 'Mục này không còn thuộc ngày đã chọn.' : item.value}</p>
          )}
          {manual === false && <small role='status'>Đã chép vào bộ nhớ tạm</small>}
          <p>Xác nhận khi đã kiểm tra bên phần mềm cũ.</p>
        </div>
      ),
      run: () => accept(item)
    })
  }
  return (
    <Sheet title='Nhập sang phần mềm cũ' busy={saving} dismiss={() => choose('')}>
      {props.back && (
        <div className={s.navigation}>
          <button disabled={saving} onClick={props.back}>
            ← Danh sách ngày
          </button>
          {props.nextDayVisit && (
            <button disabled={saving || !!inline || !view} onClick={props.nextDayVisit}>
              Lượt sau →
            </button>
          )}
        </div>
      )}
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
        <LoadingSkeleton variant='form' label='Đang tải trường dữ liệu…' />
      ) : !items.length ? (
        <p role='status'>Không có dữ liệu cần nhập trong lượt này.</p>
      ) : (
        <>
          <div className={s.progress}>
            <span className={s.count} ref={progress} onBlur={leaveField} tabIndex={-1}>
              {confirmed}/{items.length} đã đối chiếu
            </span>
            <span role='status'>{saving ? 'Đang lưu…' : notice}</span>
            <button aria-label='Tải lại dữ liệu cần nhập' disabled={saving} onClick={() => void load()}>
              <Icon name='reload' />
            </button>
          </div>
          {editable.length > 0 && (
            <ChoiceBar<EntryMode>
              items={entryModes}
              value={mode}
              choose={setChoice}
              label='Cách nhập dữ liệu'
              layout='situation'
              busy={saving || !!inline}
            />
          )}
          {removedCount > 0 && (
            <div className={s.moved}>
              <strong>{removedCount} trường không còn thuộc ngày này</strong>
              {other && (
                <button disabled={saving} onClick={() => choose(keyOf(other))}>
                  Mở ngày {other.day.split('-').reverse().join('/')}
                </button>
              )}
            </div>
          )}
          <div
            ref={fields}
            onBlur={leaveField}
            onKeyDown={(event) => {
              if (
                saving ||
                !event.altKey ||
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                !['ArrowUp', 'ArrowDown'].includes(event.key)
              )
                return
              const target = event.target
              if (!(target instanceof HTMLButtonElement)) return
              const rows = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-entry-index]'))
              const index = rows.findIndex((row) => row.contains(target))
              if (index < 0) return
              const next =
                rows[index + (event.key === 'ArrowDown' ? 1 : -1)]?.querySelector<HTMLButtonElement>('button:enabled')
              if (next) {
                event.preventDefault()
                next.focus()
              }
            }}
          >
            {sources.map((id, index) => {
              const group = items.filter((i) => i.sourceId === id)
              const number = 'Lần thực hiện ' + (index + 1)
              const method = group.find((i) => i.field === 'method')?.value
              return (
                <section key={id} aria-label={number} className={s.group}>
                  {sources.length > 1 && <h3>{number}</h3>}
                  <IntervalList intervals={view.intervals?.[id]} />
                  {group.map((item) =>
                    inline && inline.item === item && item.value !== null ? (
                      <div
                        key={item.field}
                        className={s.inline}
                        data-entry-index={items.indexOf(item)}
                        role='group'
                        aria-label={'Đối chiếu ' + labels[item.field]}
                      >
                        <strong>
                          {labels[item.field]} · {job.patientCode}
                        </strong>
                        {inline.manual ? (
                          <ManualSelection label={labels[item.field]} value={item.value} />
                        ) : (
                          <>
                            <span role='status'>{item.value}</span>
                            <small role='status'>Đã chép · Kiểm tra bên phần mềm cũ</small>
                          </>
                        )}
                        <div>
                          <button
                            disabled={saving}
                            onClick={() => {
                              const index = items.indexOf(item)
                              compare(undefined)
                              requestAnimationFrame(() =>
                                fields.current
                                  ?.querySelector<HTMLButtonElement>('[data-entry-index="' + index + '"] button')
                                  ?.focus()
                              )
                            }}
                          >
                            Hủy
                          </button>
                          <button disabled={saving} onClick={() => accept(item)}>
                            Xác nhận đã nhập
                          </button>
                        </div>
                      </div>
                    ) : (
                      <FieldRow
                        key={[item.field, item.revision, item.status].join('/')}
                        index={items.indexOf(item)}
                        item={item}
                        disabled={saving || !!inline}
                        quick={mode === 'quick'}
                        review={(manual) => review(item, method && item.field !== 'method' ? method : number, manual)}
                      />
                    )
                  )}
                </section>
              )
            })}
          </div>
        </>
      )}
      {modal}
    </Sheet>
  )
}

function ManualSelection({ label, value }: { label: string; value: string }) {
  const field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (field.current?.closest('dialog[open]')) field.current.select()
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <>
      <textarea
        ref={field}
        aria-label={'Chép thủ công ' + label}
        readOnly
        rows={2}
        value={value}
        onFocus={(e) => e.target.select()}
      />
      <small>Trình duyệt chặn sao chép. Hãy chép phần đã chọn.</small>
    </>
  )
}

function FieldRow({
  item,
  index,
  disabled,
  quick,
  review
}: {
  index: number
  item: EntryItem
  disabled: boolean
  quick: boolean
  review: (manual?: boolean) => void
}) {
  const name = labels[item.field]
  const done = item.status === 'CONFIRMED'
  const removed = item.value === null
  const paired = quick && item.canConfirm && !done && !removed
  const acknowledge = (pending: boolean) =>
    done || paired ? null : item.canConfirm ? (
      <button
        className={s.confirm}
        disabled={disabled || pending}
        aria-label={(removed ? 'Đã kiểm ngày cũ · ' : 'Xác nhận ') + name}
        onClick={() => review()}
      >
        {disabled ? 'Đang lưu…' : removed ? 'Đã kiểm ngày cũ' : 'Xác nhận'}
      </button>
    ) : (
      <small>Chỉ xem</small>
    )
  return (
    <div
      className={s.row}
      data-entry-index={index}
      data-compact={paired || (done && !removed)}
      data-removed={removed}
      data-state={item.status}
    >
      <div className={s.title}>
        <strong>{name}</strong>
        <span>
          {done && <Icon name='check' />}
          {removed && done ? 'Đã kiểm' : status[item.status]}
          {done && item.last && ' · ' + when.format(item.last.recordedAt)}
        </span>
      </div>
      {item.value === null ? (
        acknowledge(false)
      ) : (
        <CopyField label={name} value={item.value} disabled={disabled} onReview={paired ? review : undefined}>
          {acknowledge}
        </CopyField>
      )}
    </div>
  )
}
