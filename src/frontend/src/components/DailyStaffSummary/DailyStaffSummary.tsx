import { useState } from 'react'
import type { StaffContribution } from '../../types/dailyStaff.type'
import { Drawer } from '../../features/dispatch/Workspace'
import s from './DailyStaffSummary.module.css'

type Props = {
  date: string
  procedure?: string | undefined
  employees: { id: string; label: string }[]
  contributions: StaffContribution[]
  completed: number
  filter: (id: string) => void
}

export default function DailyStaffSummary({ date, procedure, employees, contributions, completed, filter }: Props) {
  const [visible, show] = useState(false)
  const labels = new Map(employees.map(({ id, label }) => [id, label]))
  const rows = contributions
    .map((row) => ({ ...row, label: labels.get(row.employeeId) }))
    .sort((a, b) => b.completed - a.completed || (a.label ?? '').localeCompare(b.label ?? '', 'vi'))
  return (
    <>
      <button type='button' aria-haspopup='dialog' className={s.trigger} onClick={() => show(true)}>
        Theo nhân viên
      </button>
      {visible && (
        <Drawer
          title='Thủ thuật theo nhân viên'
          sub={[date, procedure].filter(Boolean).join(' · ')}
          close={() => show(false)}
        >
          <div className={s.summary}>
            <strong>{completed} thủ thuật hoàn tất</strong>
            <p>Chọn người để lọc. Bàn giao vẫn tính một thủ thuật.</p>
          </div>
          <ul className={s.rows} aria-label='Số thủ thuật đã tham gia'>
            {rows.map((row) => (
              <li key={row.employeeId}>
                <button
                  type='button'
                  disabled={!row.label}
                  aria-label={
                    'Lọc theo ' +
                    row.label +
                    ', ' +
                    row.completed +
                    ' thủ thuật' +
                    (row.backfill ? ', gồm ' + row.backfill + ' lịch sử nhập' : '')
                  }
                  onClick={() => {
                    show(false)
                    filter(row.employeeId)
                  }}
                >
                  <span>{row.label}</span>
                  <strong>{row.completed}</strong>
                  <i aria-hidden='true'>
                    <i style={{ width: (row.completed / completed) * 100 + '%' }} />
                  </i>
                  {row.backfill > 0 && <small>Trong đó có {row.backfill} từ lịch sử nhập</small>}
                </button>
              </li>
            ))}
          </ul>
        </Drawer>
      )}
    </>
  )
}
