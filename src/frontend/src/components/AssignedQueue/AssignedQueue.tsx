import { useEffect, useRef, useState } from 'react'
import useDueVisits from '../../hooks/useDueVisits'
import ChoiceBar from '../ChoiceBar'
import { keyText, type Station, type Job } from '../../features/clinical/types'
import { EmptyState } from '../../shared/ui/Workspace'
import { navigateResults } from '../../utils/navigateResults'
import s from '../../features/clinical/Clinical.module.css'

type Props = {
  station?: Station | undefined
  jobs: readonly Job[]
  doctor: boolean
  target: Job | undefined
  busy: boolean
  returnToList?: boolean
  pick: (id: string) => void
}

export default function AssignedQueue({ jobs, station, doctor, target, busy, returnToList, pick }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (returnToList) heading.current?.focus()
  }, [returnToList])
  const [query, search] = useState('')
  const [filter, choose] = useState<'all' | 'running' | 'due' | 'pending'>('all')
  const due = useDueVisits(doctor ? undefined : station)
  const urgent = (job: Job) => job.status !== 'PAUSED' && due.has(job.visitId)
  const pending = jobs.filter((job) => job.pending || urgent(job) || job.status === 'DETAIL_REQUESTED')
  const running = new Set(station?.timers?.filter((t) => !t.paused).map((t) => t.visitId))
  const urgentJobs = jobs.filter(urgent)
  const groups = {
    all: [...urgentJobs, ...jobs.filter((j) => !urgent(j))],
    pending,
    running: jobs.filter((j) => running.has(j.visitId) && j.status !== 'PAUSED'),
    due: urgentJobs
  }
  const source = groups[filter]
  const quick = !doctor && (running.size > 0 || filter === 'due' || filter === 'running')
  const term = keyText(query)
  const visible = term
    ? source.filter((job) => keyText(job.patientName + ' ' + job.patientCode).includes(term))
    : source
  return (
    <section className={s.list + ' ' + s.assigned} aria-label='Danh sách công việc' onKeyDown={navigateResults}>
      <div className={s.head}>
        <h2 tabIndex={-1} ref={heading}>
          {doctor ? 'Việc tại bàn khám' : 'Được phân công'}
        </h2>
        <b>
          {term || filter !== 'all' ? visible.length + '/' : ''}
          {jobs.length}
        </b>
      </div>
      {(quick || pending.length > 0 || filter !== 'all') && (
        <ChoiceBar
          label='Lọc công việc'
          value={filter}
          choose={choose}
          busy={busy}
          items={[
            { id: 'all', label: 'Tất cả', count: jobs.length },
            ...(quick
              ? [
                  { id: 'running' as const, label: 'Đang làm', count: groups.running.length },
                  { id: 'due' as const, label: 'Đến hạn', count: urgentJobs.length }
                ]
              : []),
            ...(pending.length || filter === 'pending'
              ? [{ id: 'pending' as const, label: 'Tồn cuối ngày', count: pending.length }]
              : [])
          ]}
        />
      )}
      {(jobs.length > 1 || query) && (
        <input
          data-lookup
          type='search'
          className={s.search}
          aria-label='Tìm trong việc được giao'
          placeholder='Tên hoặc mã'
          autoComplete='off'
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      )}
      <div className={s.scroll}>
        {visible.map((j) => (
          <button
            data-open-result
            className={s.row}
            key={j.visitId}
            aria-current={j === target}
            disabled={busy}
            onClick={() => pick(j.visitId)}
          >
            {urgent(j) && <span className={s.dueLabel}>{due.get(j.visitId)?.[0]?.bed} · Đến hạn kiểm tra</span>}
            <strong>{j.patientName}</strong>
            <small>{j.patientCode}</small>
            <span>
              {urgent(j)
                ? due
                    .get(j.visitId)
                    ?.map((t) => t.method)
                    .join(' · ')
                : j.next}
            </span>
            {j.kind !== 'RECORD' && !urgent(j) && (
              <small>
                {j.pending === 'TREATMENT'
                  ? 'Chưa xác nhận'
                  : !doctor && j.reminder
                    ? 'Đến hạn'
                    : j.measured
                      ? 'Đã đo'
                      : 'Chờ đo'}
              </small>
            )}
            {urgent(j) && <span className={s.checkStep}>Kiểm tra thủ thuật</span>}
          </button>
        ))}
        {!visible.length &&
          (jobs.length ? (
            <EmptyState
              title='Không tìm thấy lượt phù hợp.'
              reset={() => {
                search('')
                choose('all')
              }}
            />
          ) : (
            <p className={s.empty} role='status'>
              Chưa có công việc tại vị trí này.
            </p>
          ))}
      </div>
    </section>
  )
}
