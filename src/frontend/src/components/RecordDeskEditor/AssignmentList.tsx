import { useState } from 'react'
import type { RecordDesk } from '../../types/record-desk.type'
import { match } from '../../utils/search'
import SearchSelect from '../SearchSelect'
import s from './RecordDeskEditor.module.css'

type Props = {
  jobs: RecordDesk['pending']
  targets: RecordDesk['targets']
  disabled: boolean
  selected: Record<string, string>
  set: (next: Record<string, string>) => void
}

export default function AssignmentList({ jobs, targets, disabled, selected, set }: Props) {
  const [custom, edit] = useState(false)
  const [query, search] = useState('')
  const [unassigned, filter] = useState(false)
  const [checked, check] = useState(new Set<string>())
  const [recipient, pick] = useState('')
  const first = jobs[0] && selected[jobs[0].id]
  const common = first && jobs.every((job) => selected[job.id] === first) ? first : ''
  const visible = jobs.filter((job) => (!unassigned || !selected[job.id]) && match(job.code, query))
  const options = targets.map((person) => (
    <option key={person.id} value={person.id}>
      {person.name}
    </option>
  ))
  function assign(ids: Iterable<string>, person: string) {
    const next = { ...selected }
    for (const id of ids) next[id] = person
    set(next)
    check(new Set())
    pick('')
  }
  function toggle(id: string) {
    const next = new Set(checked)
    if (!next.delete(id)) next.add(id)
    check(next)
  }
  return (
    <div className={s.assignment}>
      {!custom && (
        <label>
          {jobs.length === 1 ? 'Người nhận' : 'Giao tất cả cho'}
          <SearchSelect
            value={common}
            disabled={disabled}
            onChange={(e) =>
              assign(
                jobs.map((job) => job.id),
                e.target.value
              )
            }
          >
            <option value=''>
              {!common && jobs.some((job) => selected[job.id]) ? 'Đã phân công riêng' : 'Chọn người nhận'}
            </option>
            {options}
          </SearchSelect>
        </label>
      )}
      {jobs.length === 1 ? (
        <small>{jobs[0]?.code}</small>
      ) : (
        <button
          type='button'
          aria-expanded={custom}
          disabled={disabled}
          onClick={() => {
            edit(!custom)
            check(new Set())
            search('')
            filter(false)
            pick('')
          }}
        >
          {custom ? 'Thu gọn danh sách' : 'Phân công riêng · ' + jobs.length}
        </button>
      )}
      {custom && (
        <>
          <input
            data-no-dirty
            type='search'
            value={query}
            disabled={disabled}
            placeholder='Tìm theo mã bệnh nhân'
            aria-label='Tìm theo mã bệnh nhân'
            onChange={(e) => {
              search(e.target.value)
              check(new Set())
            }}
          />
          <div className={s.filters}>
            <button
              type='button'
              disabled={disabled}
              aria-pressed={unassigned}
              onClick={() => {
                filter(!unassigned)
                check(new Set())
              }}
            >
              Chưa chọn người nhận
            </button>
            <button
              type='button'
              disabled={disabled || !visible.length}
              onClick={() => check(checked.size === visible.length ? new Set() : new Set(visible.map((job) => job.id)))}
            >
              {checked.size && checked.size === visible.length ? 'Bỏ chọn' : 'Chọn ' + visible.length + ' việc'}
            </button>
          </div>
          {checked.size > 0 && (
            <div className={s.batch}>
              <SearchSelect
                aria-label='Người nhận nhóm đã chọn'
                value={recipient}
                disabled={disabled}
                onChange={(e) => pick(e.target.value)}
              >
                <option value=''>Chọn người nhận</option>
                {options}
              </SearchSelect>
              <button type='button' disabled={!recipient || disabled} onClick={() => assign(checked, recipient)}>
                Áp dụng cho {checked.size} việc
              </button>
            </div>
          )}
          {!visible.length && <p role='status'>Không có việc phù hợp.</p>}
          <div className={s.jobs}>
            {visible.map((job) => (
              <div key={job.id} className={s.job}>
                <label>
                  <input
                    type='checkbox'
                    disabled={disabled}
                    checked={checked.has(job.id)}
                    onChange={() => toggle(job.id)}
                  />
                  {job.code}
                </label>
                <SearchSelect
                  aria-label={'Người nhận ' + job.code}
                  disabled={disabled}
                  value={selected[job.id] ?? ''}
                  onChange={(e) => assign([job.id], e.target.value)}
                >
                  <option value=''>Chọn người nhận</option>
                  {options}
                </SearchSelect>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
