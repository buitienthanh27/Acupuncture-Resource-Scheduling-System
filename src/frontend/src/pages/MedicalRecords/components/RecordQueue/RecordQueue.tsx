import { useEffect, useRef } from 'react'
import { EmptyState } from '../../../../shared/ui/Workspace'
import ResetFilters from '../../../../components/ResetFilters'
import ChoiceBar from '../../../../components/ChoiceBar'
import { navigateResults } from '../../../../utils/navigateResults'
import useRecordQueue from '../../../../hooks/useRecordQueue'
import { Icon } from '../../../../features/resources/Art'
import type { Job } from '../../../../features/clinical/types'
import s from '../../../../features/clinical/Clinical.module.css'
import r from '../../MedicalRecords.module.css'

export default function RecordQueue({
  children,
  jobs,
  selected,
  busy,
  pick
}: {
  jobs: readonly Job[]
  children?: React.ReactNode
  selected: string
  busy: boolean
  pick: (id: string) => void
}) {
  const { pending, backlog, toggle, search, change, filter, choose, visible, filters, reset } = useRecordQueue(jobs)
  const list = useRef<HTMLDivElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const prior = useRef(selected)
  useEffect(() => {
    const last = prior.current
    prior.current = selected
    if (selected || !last || document.activeElement !== document.body) return
    const previous = [...(list.current?.querySelectorAll('button[data-visit]') ?? [])].find(
      (item) => item instanceof HTMLButtonElement && item.dataset.visit === last
    )
    if (previous instanceof HTMLButtonElement && !previous.disabled) previous.focus()
    else searchInput.current?.focus()
  }, [selected])
  return (
    <section className={s.list + ' ' + r.queue} aria-label='Danh sách công việc' onKeyDown={navigateResults}>
      <div className={r.queueHeading}>
        <h2>Hồ sơ được giao</h2>
        <strong>{jobs.length}</strong>
      </div>
      {children}
      {(pending > 0 || backlog === 'pending') && (
        <ChoiceBar
          label='Lọc công việc'
          value={backlog}
          choose={toggle}
          busy={busy}
          items={[
            { id: 'all', label: 'Tất cả', count: jobs.length },
            { id: 'pending', label: 'Tồn cuối ngày', count: pending }
          ]}
        />
      )}
      <div className={r.filters}>
        <label>
          Tìm hồ sơ
          <span className={r.search}>
            <Icon name='search' />
            <input
              type='search'
              ref={searchInput}
              data-lookup
              value={search}
              placeholder='Tên hoặc mã người bệnh'
              onChange={(event) => change(event.target.value)}
            />
          </span>
        </label>
        <label>
          Trạng thái hồ sơ
          <select value={filter} onChange={(event) => choose(event.target.value)}>
            {filters.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <div className={r.filterCount}>
          <small role='status'>
            {visible.length} trong {jobs.length} hồ sơ
          </small>
          {!!visible.length && (search || filter !== 'all' || backlog !== 'all') && <ResetFilters reset={reset} />}
        </div>
        {selected &&
          jobs.some((job) => job.visitId === selected) &&
          !visible.some((job) => job.visitId === selected) && (
            <small className={r.outside}>Hồ sơ đang mở nằm ngoài bộ lọc.</small>
          )}
      </div>
      <div className={s.scroll} ref={list}>
        {visible.map((job) => (
          <button
            className={s.row + ' ' + r.recordRow}
            key={job.visitId}
            data-open-result
            data-visit={job.visitId}
            aria-current={job.visitId === selected}
            disabled={busy}
            onClick={() => pick(job.visitId)}
          >
            <strong>{job.patientName}</strong>
            <small>{job.patientCode}</small>
            <span
              data-tone={job.next.startsWith('Cần kiểm lại') || job.next.startsWith('Chờ ') ? 'attention' : 'normal'}
            >
              {job.next}
            </span>
          </button>
        ))}
        {!visible.length &&
          (jobs.length ? (
            <EmptyState title='Không tìm thấy hồ sơ' reset={reset} />
          ) : (
            <EmptyState title='Chưa có hồ sơ được giao' />
          ))}
      </div>
    </section>
  )
}
