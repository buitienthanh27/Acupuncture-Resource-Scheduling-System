import SearchSelect from '../../components/SearchSelect'
import { useState, type ReactNode } from 'react'
import type { Active } from './dispatch'
import type { BoardUI } from './useBoard'
import { localTime } from './careState'

export type Action = (
  title: string,
  path: string,
  fields?: object,
  options?: {
    disabled?: boolean
    reason?: boolean
    fixed?: boolean
    danger?: boolean
    primary?: boolean
    summary?: string
    to?: string
  }
) => ReactNode
export type Controls = { ui: BoardUI; a: Active; act: Action }
export function StaffChoice({
  ui,
  label,
  value,
  choose,
  ids
}: {
  ui: BoardUI
  label: string
  value: string
  choose: (x: string) => void
  ids: string[]
}) {
  const people = ui.board.employees.filter((e) => ids.includes(e.id))
  return (
    <label>
      {label}
      <SearchSelect value={value} onChange={(e) => choose(e.target.value)}>
        <option value=''>{people.length ? 'Chọn nhân viên' : 'Chưa có người phù hợp'}</option>
        {people.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name} · {e.code}
          </option>
        ))}
      </SearchSelect>
    </label>
  )
}

export function ClinicalSource({
  ui,
  children
}: {
  ui: BoardUI
  children: (employeeId: string, source: string) => ReactNode
}) {
  const [id, pick] = useState(''),
    [text, change] = useState('')
  const clinicians = ui.board.employees.filter((e) => e.canExamine && e.employment === 'ACTIVE').map((e) => e.id)
  const selected = clinicians.includes(id) ? id : ''
  return (
    <>
      <StaffChoice ui={ui} label='Người xác nhận chuyên môn' value={selected} choose={pick} ids={clinicians} />
      <label>
        Căn cứ xác nhận
        <input value={text} maxLength={500} onChange={(e) => change(e.target.value)} />
      </label>
      {children(selected, text.trim())}
    </>
  )
}

export function ActualField({
  label,
  value,
  set,
  disabled = false,
  now
}: {
  label: string
  value: string
  set: (x: string) => void
  disabled?: boolean
  now: number
}) {
  // The desk always records clinic time, even on a Windows profile with US locale.
  const [day, clock] = value.split('T')
  const text = day?.split('-').reverse().join('/') ?? ''
  return (
    <div>
      <label>
        {label} · ngày/tháng/năm, 24 giờ
        <input
          type='text'
          inputMode='numeric'
          disabled={disabled}
          placeholder='dd/mm/yyyy hh:mm:ss'
          maxLength={19}
          value={/^\d{4}-\d{2}-\d{2}T/.test(value) ? text + ' ' + clock : value}
          onChange={(e) => {
            const raw = e.target.value
            const parts = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2}:\d{2})$/.exec(raw)
            set(parts ? parts[3] + '-' + parts[2] + '-' + parts[1] + 'T' + parts[4] : raw)
          }}
        />
      </label>
      {!disabled && (
        <button type='button' onClick={() => set(localTime(now))}>
          Dùng giờ hiện tại
        </button>
      )}
    </div>
  )
}
