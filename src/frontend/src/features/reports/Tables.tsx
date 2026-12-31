import { ActivityChart, Distribution, ReportFigures } from '../../components/ReportCharts'
import type { ActivitySeries } from '../../types/reportChart.type'
import DailyStaffSummary from '../../components/DailyStaffSummary'
import type { StaffContribution } from '../../types/dailyStaff.type'
import { Icon } from '../resources/Art'
import SearchSelect from '../../components/SearchSelect'
import { participationRoles as jobs } from '../../utils/participationRoles'
import LocalDateField from '../../components/LocalDateField'
import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router'
import type { DeskSession } from '../account/Session'
import { Drawer } from '../dispatch/Workspace'
import base from '../resources/Resources.module.css'
import s from '../account/Desk.module.css'
import { useReport } from './useReport'
import { dateFormat, day, time, clock, span } from './reportTime'

export type Filter = { date: string; employeeId?: string; procedureId?: string }
export type Row = {
  patientName: string
  patientCode: string
  employeeName: string
  employeeCode: string
  methodName: string
  methodCode: string
  staff: { employeeName: string; employeeCode: string; periods: { start: number; end: number; role: string }[] }[]
  actualStartedAt: number
  actualEndedAt: number
  rolesPerformed: string
  actualDirectMinutes: number | null
  executionStatus: string
  isBackfill: boolean
  diagnosisCode: string
  diagnosisName: string
  sessionId: string
  procedureExecutionId: string
}
type Option = { label: string; id: string }
type Preview = {
  employees: Option[]
  procedures: Option[]
  generatedAt: number
  ongoing: number
  page: number
  pageSize: number
} & (
  | { limited: true }
  | {
      limited: false
      activity: { completed: ActivitySeries; backfill: number; methods: { id: string; count: number }[] }
      contributions: StaffContribution[]
      completedPatients: number
      completedExecutions: number
      rowCount: number
      distinctExecutions: number
      rows: Row[]
    }
)
function roles(r: Row) {
  return r.rolesPerformed
    .split(', ')
    .map((x) => jobs[x] ?? x)
    .join(', ')
}
export function ReportFilters({ label, open, toggle }: { label: string; open: boolean; toggle: () => void }) {
  return (
    <button type='button' className={s.filterToggle} aria-expanded={open} onClick={toggle}>
      <Icon name='settings' />
      <strong>Bộ lọc</strong>
      <span>{label}</span>
      <Icon name='down' />
    </button>
  )
}
export function StaffPeriods({ row }: { row: Row }) {
  return (
    <>
      {row.staff.map((person) => (
        <div key={person.employeeCode}>
          <strong>{person.employeeName}</strong> · {person.employeeCode}
          {row.isBackfill ? (
            <small>Chưa có giờ riêng</small>
          ) : (
            person.periods.map((p, index) => (
              <small key={index} style={{ display: 'block' }}>
                {span(p.start, p.end)} · {jobs[p.role] ?? p.role}
              </small>
            ))
          )}
        </div>
      ))}
    </>
  )
}
function minutes(r: Row) {
  return r.actualDirectMinutes === null
    ? '—'
    : r.actualDirectMinutes.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
}
const state = (r: Row) => (r.executionStatus === 'COMPLETED' ? 'Hoàn tất' : 'Gián đoạn')
function ExecutionTime({ row: r }: { row: Row }) {
  const start = r.actualStartedAt,
    end = r.actualEndedAt
  const overnight = dateFormat.format(start) !== dateFormat.format(end)
  const at = (ms: number) => (overnight ? day(dateFormat.format(ms)) + ' ' : '') + clock.format(ms).slice(0, 5)
  return (
    <div className={s.interval}>
      <span>{at(start)}</span> – <span>{at(end)}</span>
    </div>
  )
}
function RowDetail({ row: r, at, close }: { row: Row; at: number; close(): void }) {
  return (
    <Drawer title='Chi tiết dòng báo cáo' sub={r.patientName + ' · ' + r.patientCode} close={close}>
      <dl className={s.detail}>
        <dt>Nhân viên</dt>
        <dd>
          <StaffPeriods row={r} />
        </dd>
        <dt>Thủ thuật</dt>
        <dd>
          {r.methodName} · {r.methodCode}
        </dd>
        <dt>Mã bệnh</dt>
        <dd>
          {r.diagnosisCode} · {r.diagnosisName}
        </dd>
        <dt>Vai trò</dt>
        <dd>{roles(r)}</dd>
        <dt>Bắt đầu</dt>
        <dd>{time(r.actualStartedAt)}</dd>
        <dt>Kết thúc</dt>
        <dd>{time(r.actualEndedAt)}</dd>
        <dt>Phút trực tiếp</dt>
        <dd>
          {minutes(r)}
          {r.actualDirectMinutes === null && ' Lịch sử thiếu thời lượng riêng'}
        </dd>
        <dt>Kết quả</dt>
        <dd>{state(r)}</dd>
        <dt>Nguồn</dt>
        <dd>{r.isBackfill ? 'Lịch sử nhập' : 'Ghi nhận tại quầy'}</dd>
        <dt>Mã lượt</dt>
        <dd>{r.sessionId}</dd>
        <dt>Mã lần thực hiện</dt>
        <dd>{r.procedureExecutionId}</dd>
        <dt>Dữ liệu lúc</dt>
        <dd>{time(at)}</dd>
      </dl>
      <p>Khoảng tham gia có thể gồm thời gian gián đoạn. Giám sát thuần có 0 phút trực tiếp.</p>
    </Drawer>
  )
}
function filters(date: string, employeeId: string, procedureId: string): Filter {
  return { date, ...(employeeId ? { employeeId } : {}), ...(procedureId ? { procedureId } : {}) }
}
export function Daily({
  revision,
  initial,
  save
}: {
  revision: number
  initial: string | null
  save(f: Filter): void
}) {
  const [date, change] = useState(() =>
    initial && /^\d{4}-\d{2}-\d{2}$/.test(initial) ? initial : dateFormat.format(Date.now())
  )
  const [expanded, expand] = useState(false)
  const [emp, select] = useState(''),
    [method, pick] = useState('')
  const [current, apply] = useState({ filter: filters(date, emp, method), page: 1, version: 0 })
  const [row, open] = useState<Row>()
  const { filter, page, version } = current
  const { data, feedback, refreshing } = useReport<Preview>(
    'daily-executions?' + new URLSearchParams({ ...filter, page: String(page) }),
    revision + version,
    true
  )
  const dirty = date !== filter.date || emp !== (filter.employeeId ?? '') || method !== (filter.procedureId ?? '')
  function preview(filter: Filter, page = 1) {
    expand(false)
    open(undefined)
    apply({ filter, page, version: version + 1 })
  }
  const ready = data && !dirty && !data.limited ? data : null
  const methodLabels = new Map(ready?.procedures.map(({ id, label }) => [id, label]))
  const methods = ready?.activity?.methods ?? []
  const topMethods = methods
    .slice(0, 4)
    .map(({ id, count }) => ({ label: methodLabels.get(id) ?? 'Chưa rõ thủ thuật', count }))
  if (methods.length > 4)
    topMethods.push({ label: 'Khác', count: methods.slice(4).reduce((sum, row) => sum + row.count, 0) })
  function step(offset: -1 | 0 | 1) {
    if (dirty || !data || refreshing) return
    const next = offset
      ? dateFormat.format(Date.parse(filter.date + 'T00:00:00Z') + offset * 86400000)
      : dateFormat.format(Date.now())
    if (next === filter.date || !/^\d{4}-\d{2}-\d{2}$/.test(next)) return
    change(next)
    preview({ ...filter, date: next })
  }
  return (
    <>
      <header>
        <h1>Báo cáo ngày · {day(filter.date)}</h1>
        <div className={s.daySteps} role='group' aria-label='Chuyển ngày báo cáo'>
          <button
            aria-label='Ngày trước'
            title='Ngày trước'
            disabled={dirty || !data || refreshing}
            onClick={() => step(-1)}
          >
            ‹
          </button>
          <button disabled={dirty || !data || refreshing} onClick={() => step(0)}>
            Hôm nay
          </button>
          <button
            aria-label='Ngày sau'
            title='Ngày sau'
            disabled={dirty || !data || refreshing}
            onClick={() => step(1)}
          >
            ›
          </button>
        </div>
        <button className={base.primary} disabled={!ready || refreshing} onClick={() => save(filter)}>
          Lưu Excel
        </button>
      </header>
      <ReportFilters
        open={expanded}
        label={
          dirty
            ? 'Chưa áp dụng'
            : [emp ? '1 nhân viên' : '', method ? '1 thủ thuật' : ''].filter(Boolean).join(' · ') || 'Tất cả'
        }
        toggle={() => expand(!expanded)}
      />
      <form
        className={s.filters}
        onSubmit={(e) => {
          e.preventDefault()
          preview(filters(date, emp, method))
        }}
      >
        <label>
          Ngày thực hiện
          <LocalDateField lang='vi' required type='date' value={date} onValue={(value) => change(value)} />
        </label>
        <label>
          Nhân viên
          <SearchSelect value={emp} onChange={(e) => select(e.target.value)}>
            <option value=''>Tất cả nhân viên</option>
            {data?.employees.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </SearchSelect>
        </label>
        <label>
          Thủ thuật
          <SearchSelect value={method} onChange={(e) => pick(e.target.value)}>
            <option value=''>Tất cả thủ thuật</option>
            {data?.procedures.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </SearchSelect>
        </label>
        <button
          type='button'
          disabled={!date}
          onClick={() => {
            select('')
            pick('')
            preview({ date })
          }}
        >
          Xóa lọc
        </button>
        <button type='submit'>Xem trước</button>
      </form>
      {feedback}
      {dirty ? (
        <p className={s.note}>Chọn Xem trước để áp dụng bộ lọc mới.</p>
      ) : (
        data?.limited && (
          <p role='alert' className={s.alert}>
            {'Vượt giới hạn xuất. Lọc theo nhân viên hoặc thủ thuật. Liên hệ quản trị nếu cần xuất đủ ngày.'}
          </p>
        )
      )}
      {ready && (
        <>
          <div inert={refreshing} className={s.counts} role='group' aria-label='Kết quả theo ngày kết thúc thủ thuật'>
            <span>
              <b>{ready.completedPatients}</b> Bệnh nhân có thủ thuật hoàn tất
            </span>
            <span>
              <b>{ready.completedExecutions}</b> Thủ thuật hoàn tất
            </span>
            {ready.distinctExecutions > ready.completedExecutions && (
              <span>
                <b>{ready.distinctExecutions - ready.completedExecutions}</b> Gián đoạn
              </span>
            )}
            <span>
              <b>{ready.ongoing}</b> Chưa kết thúc
            </span>
            {method && (
              <button
                type='button'
                className={s.staffFilter}
                aria-label='Bỏ lọc thủ thuật'
                onClick={() => {
                  pick('')
                  preview(filters(date, emp, ''))
                }}
              >
                {methodLabels.get(method) ?? 'Thủ thuật'} <Icon name='close' />
              </button>
            )}
            {emp ? (
              <button
                type='button'
                className={s.staffFilter}
                aria-label='Bỏ lọc nhân viên'
                onClick={() => {
                  select('')
                  preview(filters(date, '', method))
                }}
              >
                {ready.employees.find((option) => option.id === emp)?.label ?? 'Bỏ lọc nhân viên'} <Icon name='close' />
              </button>
            ) : (
              ready.contributions?.length > 0 && (
                <DailyStaffSummary
                  date={day(filter.date)}
                  procedure={ready.procedures.find((option) => option.id === method)?.label}
                  employees={ready.employees}
                  contributions={ready.contributions}
                  completed={ready.completedExecutions}
                  filter={(id) => {
                    select(id)
                    preview(filters(date, id, method))
                  }}
                />
              )
            )}
          </div>
          {ready.completedExecutions > 0 && ready.activity && (
            <ReportFigures>
              <ActivityChart
                key={filter.date + emp + method}
                title='Hoàn tất theo giờ'
                unit='lần'
                series={ready.activity.completed}
                hint={
                  ready.activity.backfill
                    ? ready.activity.backfill + ' lần nhập lịch sử chỉ tính trong cơ cấu.'
                    : undefined
                }
              />
              <Distribution
                title='Cơ cấu thủ thuật'
                center={String(ready.completedExecutions)}
                caption='lần'
                items={topMethods}
              />
            </ReportFigures>
          )}
          <div className={s.table} inert={refreshing} aria-busy={refreshing}>
            {ready.rows.length ? (
              <table>
                <thead>
                  <tr>
                    <th>Bệnh nhân</th>
                    <th>Thủ thuật</th>
                    <th>Thời gian</th>
                    <th>Nhân viên</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {ready.rows.map((r) => (
                    <tr key={r.sessionId + ':' + r.procedureExecutionId}>
                      <td>
                        <button className={s.link} onClick={() => open(r)}>
                          {r.patientName}
                        </button>
                        <small>{r.patientCode}</small>
                      </td>
                      <td data-field='Thủ thuật'>{r.methodName}</td>
                      <td data-field='Thời gian'>
                        <ExecutionTime row={r} />
                      </td>
                      <td data-field='Nhân viên'>
                        {r.staff.length > 1 ? (
                          <details className={s.staffPeriods}>
                            <summary
                              aria-label={
                                'Khung giờ ' + r.staff.length + ' nhân viên · ' + r.patientCode + ' · ' + r.methodName
                              }
                            >
                              <span>
                                {r.staff[0]!.employeeName} <strong>+{r.staff.length - 1}</strong>
                              </span>
                              <span>{r.staff.length} nhân viên</span>
                              <small>{r.staff[0]!.employeeCode}</small>
                            </summary>
                            <StaffPeriods row={r} />
                          </details>
                        ) : (
                          <div>
                            {r.staff[0]?.employeeName ?? r.employeeName}
                            <small>{r.staff[0]?.employeeCode ?? r.employeeCode}</small>
                          </div>
                        )}
                      </td>
                      <td data-field='Trạng thái'>
                        {state(r)}
                        {r.isBackfill && <small>Lịch sử nhập</small>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>
                Không có thủ thuật kết thúc {emp || method ? 'theo bộ lọc này' : 'trong ngày này'}. Tệp Excel chỉ có
                tiêu đề.
              </p>
            )}
          </div>
          <footer inert={refreshing}>
            <small>
              Dữ liệu lúc {time(ready.generatedAt)} · {emp || method ? 'Theo bộ lọc' : 'Toàn ngày'} · Giờ Việt Nam
            </small>
            {(page > 1 || ready.rowCount > ready.pageSize) && (
              <div className={s.actions}>
                <button disabled={page === 1} onClick={() => preview(filter, page - 1)}>
                  Trước
                </button>
                Trang {page}
                <button disabled={page * ready.pageSize >= ready.rowCount} onClick={() => preview(filter, page + 1)}>
                  Sau
                </button>
              </div>
            )}
          </footer>
          {!refreshing && row && <RowDetail row={row} at={ready.generatedAt} close={() => open(undefined)} />}
        </>
      )}
    </>
  )
}

type Course = {
  courseId: string
  patientId: string
  patientName: string
  patientCode: string
  courseNo: number
  status: string
  completedSessions: number
  totalSessions: number
  excess: number
}
const labels: Record<string, string> = {
  ACTIVE: 'Đang điều trị',
  COMPLETED: 'Đã kết thúc',
  CANCELLED: 'Đã hủy',
  PENDING_INITIAL_EXAM: 'Chờ khám đầu'
}
export function Overruns({ revision }: { revision: number }) {
  const [expanded, expand] = useState(false)
  const [filter, set] = useState(''),
    [pages, go] = useState<string[]>([])
  const [version, update] = useState(0)
  const [course, select] = useState<Course>()
  const navigate = useNavigate()
  const user = useOutletContext<DeskSession>()
  const after = pages.at(-1)
  const query = new URLSearchParams(filter)
  if (after) query.set('after', after)
  const { data, feedback, refreshing } = useReport<{ items: Course[]; next: string | null }>(
    'course-overruns?' + query,
    revision + version,
    true
  )
  function search(query: string) {
    expand(false)
    set(query)
    update((n) => n + 1)
    go([])
  }
  function profile(c: Course) {
    user.profile.current = { id: c.patientId, code: c.patientCode }
    navigate('/intake')
  }
  return (
    <>
      <header>
        <div>
          <h1>Liệu trình vượt số buổi</h1>
          <small>Mỗi đợt một dòng. Chỉ tính buổi đã ghi nhận vượt số được duyệt.</small>
        </div>
      </header>
      <ReportFilters
        label={
          [query.has('patient') && 'Bệnh nhân', query.has('courseNo') && 'Đợt', query.has('status') && 'Trạng thái']
            .filter(Boolean)
            .join(' · ') || 'Tất cả'
        }
        open={expanded}
        toggle={() => expand(!expanded)}
      />
      <form
        className={s.filters}
        onSubmit={(e) => {
          e.preventDefault()
          const q = new URLSearchParams()
          new FormData(e.currentTarget).forEach((v, k) => {
            if (String(v).trim()) q.set(k, String(v).trim())
          })
          search(q.toString())
        }}
        onReset={() => search('')}
      >
        <label>
          Bệnh nhân
          <input name='patient' maxLength={120} placeholder='Tên hoặc mã bệnh nhân' />
        </label>
        <label>
          Đợt liệu trình
          <input name='courseNo' type='number' min='1' max='2147483647' placeholder='Số đợt' />
        </label>
        <label>
          Trạng thái
          <select name='status'>
            <option value=''>Tất cả trạng thái</option>
            {Object.entries(labels).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button type='reset'>Xóa lọc</button>
        <button className={base.primary} type='submit'>
          Lọc kết quả
        </button>
      </form>
      {feedback}
      {data && (
        <>
          <div className={s.table} inert={refreshing} aria-busy={refreshing}>
            {data.items.length ? (
              <table>
                <thead>
                  <tr>
                    <th>Bệnh nhân</th>
                    <th>Đợt</th>
                    <th>Trạng thái</th>
                    <th>Thực hiện</th>
                    <th>Được duyệt</th>
                    <th>Vượt</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((c) => (
                    <tr key={c.courseId}>
                      <td>
                        <button className={s.link} onClick={() => select(c)}>
                          {c.patientName}
                        </button>
                        <small>{c.patientCode}</small>
                      </td>
                      <td data-field='Đợt'>{c.courseNo}</td>
                      <td data-field='Trạng thái'>{labels[c.status]}</td>
                      <td data-field='Thực hiện'>{c.completedSessions}</td>
                      <td data-field='Được duyệt'>{c.totalSessions}</td>
                      <td data-field='Vượt'>
                        <b className={s.note}>+{c.excess} buổi</b>
                        <meter
                          className={s.overrun}
                          aria-label={'Buổi vượt trong ' + c.completedSessions + ' buổi thực hiện'}
                          min={0}
                          max={c.completedSessions}
                          value={c.excess}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>{filter || after ? 'Không có đợt khớp với điều kiện lọc.' : 'Chưa có liệu trình vượt số buổi.'}</p>
            )}
          </div>
          <footer inert={refreshing}>
            <small>{data.items.length} đợt trên trang này</small>
            <div className={s.actions}>
              <button disabled={!after} onClick={() => go(pages.slice(0, -1))}>
                Trước
              </button>
              Trang {pages.length + 1}
              <button disabled={!data.next} onClick={() => data.next && go([...pages, data.next])}>
                Sau
              </button>
            </div>
          </footer>
          {!refreshing && course && (
            <Drawer
              title={'Liệu trình · Đợt ' + course.courseNo}
              sub={course.patientName + ' · ' + course.patientCode}
              close={() => select(undefined)}
              footer={
                <button className={base.primary} onClick={() => profile(course)}>
                  Mở hồ sơ bệnh nhân
                </button>
              }
            >
              <dl className={s.detail}>
                <dt>Trạng thái</dt>
                <dd>{labels[course.status]}</dd>
                <dt>Số buổi đã tính</dt>
                <dd>
                  {course.completedSessions}/{course.totalSessions} buổi
                </dd>
                <dt>Vượt</dt>
                <dd>{course.excess} buổi</dd>
              </dl>
              <p>Mỗi buổi chỉ tính một lần dù có nhiều nhân viên tham gia. Số buổi dự kiến chưa được tính.</p>
            </Drawer>
          )}
        </>
      )}
    </>
  )
}
