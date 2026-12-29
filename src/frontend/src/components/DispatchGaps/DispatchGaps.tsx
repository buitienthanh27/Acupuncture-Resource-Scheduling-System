import { useState } from 'react'
import { time, type Board, type Plan, type Slot } from '../../features/clinical/types'
import type { Opening } from '../../hooks/useDispatchGaps'
import SearchSelect from '../SearchSelect'
import s from './DispatchGaps.module.css'

const clock = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
})
function interval({ start, end }: Opening) {
  // Show seconds when truncating both ends to HH:mm would overstate usable time.
  const show = start % 60000 || end % 60000 ? clock.format : time
  return show(start) + ' – ' + show(end)
}

export function TimeBudget({ plan, visit }: { plan: Plan; visit: string }) {
  const budget = plan.shortfalls.find((x) => x.visit === visit)
  if (!budget || budget.requiredMinutes == null) return null
  return (
    <section className={s.budget} aria-label='Thời gian còn trong ca'>
      <div className={s.line}>
        <strong>Còn {budget.remainingMinutes} phút</strong>
        <span>Cần {budget.requiredMinutes} phút</span>
      </div>
      <div>
        Điều trị {budget.treatmentMinutes} phút + đệm {budget.bufferMinutes} phút
      </div>
      <small>Tính lúc {time(plan.asOf)} · Chưa xếp giường</small>
    </section>
  )
}

export default function DispatchGaps({ data, openings, room }: { data: Board; openings: Opening[]; room: string }) {
  const [program, filter] = useState('')
  const { plan } = data
  if (!plan?.gap) return <p role='status'>Chưa có kết quả tính khoảng trống. Kiểm tra lại lịch trong ca.</p>
  const { targetMinutes, intakeOpen } = plan.gap
  const available = new Set(openings.map((o) => o.packageId))
  const stale = !!program && !available.has(program)
  const visible = program ? openings.filter((o) => o.packageId === program) : openings
  const longest = visible.reduce((max, x) => Math.max(max, x.minutes), 0)
  const programs = new Map(data.programs.map((p) => [p.id, p.name]))
  const beds = new Map(data.beds.map((b) => [b.id, b.code]))
  const staff = new Map(data.staff.map((e) => [e.id, e.name]))
  const machines = new Map(data.machines.map((m) => [m.id, m.code]))
  const option = (x: Slot) => (
    <div className={s.resource} key={[x.bed, x.employee, x.machine].join('/')}>
      <strong>{beds.get(x.bed)}</strong>
      <span>
        {staff.get(x.employee) ?? 'Chưa rõ nhân viên'}
        {x.machine && ' · ' + (machines.get(x.machine) ?? 'Chưa rõ máy')}
      </span>
    </div>
  )
  return (
    <>
      {!intakeOpen && (
        <p role='status' className={s.notice}>
          Đã ngừng nhận mới. Chỉ xem xét các lượt trong ca.
        </p>
      )}
      <div className={s.line}>
        <strong>{room ? 'Phòng ' + room : 'Tất cả phòng'}</strong>
        <small>Tính lúc {time(plan.asOf)}</small>
      </div>
      {(!!openings.length || stale) && (
        <label className={s.field}>
          Lọc theo gói
          <SearchSelect value={program} onChange={(e) => filter(e.target.value)}>
            <option value=''>Tất cả gói phù hợp</option>
            {stale && (
              <option value={program} disabled>
                {programs.get(program) ?? 'Gói đã chọn'} · Hết khoảng trống
              </option>
            )}
            {data.programs
              .filter((p) => available.has(p.id))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </SearchSelect>
        </label>
      )}
      {stale ? (
        <div className={s.field} role='status'>
          <p>Lịch đã thay đổi. Gói đang chọn không còn khoảng phù hợp.</p>
          <button type='button' onClick={() => filter('')}>
            Xem tất cả gói
          </button>
        </div>
      ) : !visible.length ? (
        <p role='status'>Chưa xác định được khoảng đủ nguồn lực.</p>
      ) : (
        <>
          <div className={s.summary} role='status'>
            <div className={s.line}>
              <span>Dài nhất</span>
              <strong>{longest} phút</strong>
            </div>
            <div>
              {longest >= targetMinutes
                ? 'Đạt mục tiêu ' + targetMinutes + ' phút'
                : 'Đủ gói · Chưa đạt ' + targetMinutes + ' phút'}
            </div>
          </div>
          <div className={s.list}>
            {visible.map((x) => (
              <section key={x.key} className={s.opening}>
                <div className={s.line}>
                  <h3>{interval(x)}</h3>
                  <strong>{x.minutes} phút</strong>
                </div>
                <div className={s.line}>
                  <span>
                    {programs.get(x.packageId) ?? 'Gói điều trị'} · Cần {x.requiredMinutes} phút
                  </span>
                  <span className={s.spare}>
                    {x.minutes === x.requiredMinutes ? 'Vừa đủ' : 'Dư ' + (x.minutes - x.requiredMinutes) + ' phút'}
                  </span>
                </div>
                {x.zone && !room && <small>Phòng {x.zone}</small>}
                {option(x.options[0]!)}
                {x.options.length > 1 && (
                  <details>
                    <summary>Thêm {x.options.length - 1} phương án cùng giờ</summary>
                    {x.options.slice(1).map(option)}
                  </details>
                )}
              </section>
            ))}
          </div>
        </>
      )}
    </>
  )
}
