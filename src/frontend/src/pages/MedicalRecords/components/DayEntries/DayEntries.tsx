import { useState } from 'react'
import useEntryDays from '../../../../hooks/useEntryDays'
import LoadingSkeleton from '../../../../components/LoadingSkeleton'
import SearchSelect from '../../../../components/SearchSelect'
import { Sheet } from '../../../../features/clinical/Workspace'
import { keyText, type Job } from '../../../../features/clinical/types'
import type { EntryDay, EntryViewer } from '../../../../types/medical-record.type'
import { EntrySheet } from '../LegacyEntry'
import s from './DayEntries.module.css'

type Props = EntryViewer & { jobs: Job[]; refresh: number; busy: boolean }
type Selection = { day: string; search: string; active?: EntryDay }
const initial: Selection = { day: '', search: '' }

export default function DayEntries(props: Props) {
  const [selection, set] = useState<Selection>()
  const close = () => set(undefined)
  return (
    <>
      <button
        className={s.open}
        disabled={props.busy || !props.jobs.length}
        aria-haspopup='dialog'
        onClick={() => set(initial)}
      >
        Đối chiếu theo ngày
      </button>
      {selection && <DayList {...props} selection={selection} set={set} close={close} />}
    </>
  )
}

function DayList(props: Props & { selection: Selection; set: (value: Selection) => void; close: () => void }) {
  const { rows, error, retry } = useEntryDays(props, props.refresh)
  const { selection, set } = props
  const jobs = new Map(props.jobs.map((j) => [j.id, j]))
  const visible = rows?.filter((row) => jobs.has(row.recordId)) ?? []
  const days = [...new Set(visible.map((row) => row.day))]
  const day = selection.day || days[0] || ''
  const keyword = keyText(selection.search)
  const queue = visible.filter((row) => {
    const job = jobs.get(row.recordId)!
    return row.day === day && keyText(job.patientCode + ' ' + job.patientName).includes(keyword)
  })
  const active = selection.active
  const job = active && jobs.get(active.recordId)
  if (active && job) {
    // The field request rechecks the assignment independently. An SSE refresh
    // of the index must not tear down a confirmation awaiting its receipt.
    const index = queue.findIndex(
      (row) =>
        row.recordId === active.recordId &&
        row.visitId === active.visitId &&
        row.courseId === active.courseId &&
        row.patientId === active.patientId
    )
    const next = index >= 0 ? queue[index + 1] : undefined
    const sameDay = queue.filter((row) => row.recordId === active.recordId)
    const number = sameDay.findIndex((row) => row.visitId === active.visitId) + 1
    return (
      <EntrySheet
        key={active.recordId + active.visitId + active.day}
        {...props}
        active={active}
        targets={[active]}
        job={job}
        choose={props.close}
        {...(sameDay.length > 1 && number ? { visitNumber: number } : {})}
        back={() => set({ day, search: selection.search })}
        {...(next ? { nextDayVisit: () => set({ ...selection, active: next }) } : {})}
      />
    )
  }
  const totals = new Map<string, number>()
  for (const row of queue) totals.set(row.recordId, (totals.get(row.recordId) ?? 0) + 1)
  const positions = new Map<string, number>()
  return (
    <Sheet title='Đối chiếu theo ngày' dismiss={props.close}>
      {error ? (
        <div role='alert'>
          {error} <button onClick={retry}>Thử lại</button>
        </div>
      ) : !rows ? (
        <LoadingSkeleton variant='list' label='Đang tải lượt được giao…' />
      ) : (
        <>
          <div className={s.filters}>
            <label>
              Ngày thực hiện
              <SearchSelect
                value={day}
                disabled={!days.length}
                onChange={(e) => set({ ...initial, day: e.currentTarget.value })}
              >
                {day && !days.includes(day) && <option value={day}>{day.split('-').reverse().join('/')}</option>}
                {days.map((d) => (
                  <option key={d} value={d}>
                    {d.split('-').reverse().join('/')}
                  </option>
                ))}
              </SearchSelect>
            </label>
            <label>
              Tìm người bệnh
              <input
                type='search'
                placeholder='Tên hoặc mã'
                value={selection.search}
                onChange={(e) => set({ day, search: e.currentTarget.value })}
              />
            </label>
          </div>
          <span role='status'>{queue.length ? queue.length + ' lượt được giao' : 'Không có lượt phù hợp.'}</span>
          <div>
            {queue.map((row) => {
              const job = jobs.get(row.recordId)!
              const position = (positions.get(row.recordId) ?? 0) + 1
              positions.set(row.recordId, position)
              return (
                <button
                  className={s.row}
                  disabled={props.busy}
                  key={row.visitId + row.day}
                  onClick={() => set({ day, search: selection.search, active: row })}
                >
                  <strong>{job.patientName}</strong>
                  <span>
                    {job.patientCode}
                    {totals.get(row.recordId)! > 1 && ' · Lượt ' + position}
                  </span>
                </button>
              )
            })}
          </div>
        </>
      )}
    </Sheet>
  )
}
