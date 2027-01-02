import { ActivityChart, Distribution, ReportFigures } from '../../components/ReportCharts'
import type { ActivitySeries } from '../../types/reportChart.type'
import LocalDateField from '../../components/LocalDateField'
import ChoiceBar from '../../components/ChoiceBar'
import { useState } from 'react'
import { Drawer } from '../dispatch/Workspace'
import s from '../account/Desk.module.css'
import base from '../resources/Resources.module.css'
import { day, span } from './reportTime'
import { ReportFilters, StaffPeriods, type Row } from './Tables'
import { useReport } from './useReport'

import type { DischargeCourse as Course, DischargeFilter } from '../../types/discharge.type'
import styles from './Discharges.module.css'

function Milestone({
  label,
  date,
  time,
  person
}: {
  label: string
  date: string
  time: string | null
  person: string | null
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <time dateTime={time ? date + 'T' + time + '+07:00' : date}>
          {day(date)}
          {time && <span>{time}</span>}
        </time>
        <small>{person ?? 'Chưa ghi người xác nhận'}</small>
      </dd>
    </div>
  )
}

type SelectedCourse = Pick<Course, 'courseId' | 'patientCode'>
function CourseDetail({
  path,
  selected,
  revision,
  close
}: {
  path: string
  selected: SelectedCourse
  revision: number
  close(): void
}) {
  const { data: response, feedback } = useReport<{ course: Course; executions: (Row & { reportDate: string })[] }>(
    path + '&courseId=' + encodeURIComponent(selected.courseId),
    revision
  )
  const data =
    response?.course.courseId === selected.courseId &&
    response.course.patientCode === selected.patientCode &&
    response.executions.every((row) => row.patientCode === selected.patientCode)
      ? response
      : undefined
  const r = data?.course
  return (
    <Drawer
      title='Chi tiết đợt điều trị'
      sub={r ? r.patientName + ' · ' + r.patientCode + ' · Đợt ' + r.courseNo : 'Hồ sơ điều trị'}
      close={close}
    >
      {feedback}
      {response && !data && <p role='alert'>Đợt không khớp danh sách. Đóng và cập nhật lại báo cáo.</p>}
      {r && (
        <dl aria-label='Mốc xác nhận hồ sơ' className={styles.milestones}>
          <Milestone label='Hoàn thiện hồ sơ' date={r.checked} time={r.checkedTime} person={r.checkedBy} />
          {r.discharged ? (
            <Milestone label='Ghi ra viện' date={r.discharged} time={r.dischargedTime} person={r.recordedBy} />
          ) : (
            <div>
              <dt>Ra viện</dt>
              <dd>Chờ ra viện</dd>
            </div>
          )}
        </dl>
      )}
      {r && (
        <dl className={s.detail}>
          <dt>Ngày vào</dt>
          <dd>{day(r.admitted)}</dd>
          <dt>Bệnh chính</dt>
          <dd>{r.diagnosis || 'Chưa ghi'}</dd>
          <dt>Bệnh kèm</dt>
          <dd>{r.secondary.join(', ') || 'Chưa ghi'}</dd>
          <dt>Bác sĩ</dt>
          <dd>{r.doctor ?? 'Chưa ghi'}</dd>
          <dt>Buổi đã làm / duyệt</dt>
          <dd>
            {r.completed} / {r.total ?? '—'}
          </dd>
        </dl>
      )}
      {data && (
        <>
          <p>
            {new Set(data.executions.map((e) => e.reportDate)).size} ngày thực hiện ·{' '}
            {data.executions.filter((e) => e.executionStatus === 'COMPLETED').length} lần hoàn tất
          </p>
          <h3>Thủ thuật trong đợt · {data.executions.length}</h3>
          {data.executions.length ? (
            <dl className={s.periods}>
              {data.executions.map((e) => (
                <div key={e.sessionId + e.procedureExecutionId}>
                  <dt>
                    {day(e.reportDate)} · {e.methodName}
                    {e.executionStatus === 'INTERRUPTED' ? ' · Gián đoạn' : ''}
                  </dt>
                  <dd>
                    {e.isBackfill && <small>{span(e.actualStartedAt, e.actualEndedAt)}</small>}
                    <StaffPeriods row={e} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p>Đợt này chưa có thủ thuật đã kết thúc.</p>
          )}
        </>
      )}
    </Drawer>
  )
}

export function Discharges({ revision, save }: { revision: number; save: (filter: DischargeFilter) => void }) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(Date.now())
  const [draft, edit] = useState<DischargeFilter>({ from: today, to: today, status: 'ALL' })
  const [{ filter, page, version }, set] = useState({ filter: draft, page: 1, version: 0 })
  const [expanded, expand] = useState(false)
  const [selected, open] = useState<SelectedCourse>()
  const path = 'discharges?' + new URLSearchParams(filter)
  const { data, feedback, refreshing } = useReport<{
    rows: Course[]
    more: boolean
    summary: { waiting: number; discharged: number; trend: ActivitySeries }
  }>(path + '&page=' + page, revision + version, true)
  const invalid = !draft.from || !draft.to || draft.from > draft.to
  const datesChanged = draft.from !== filter.from || draft.to !== filter.to
  const dirty = datesChanged || draft.status !== filter.status
  const ready = data && !dirty
  function show(page: number, next = draft) {
    open(undefined)
    expand(false)
    set({ page, filter: next, version: version + 1 })
  }
  function changeStatus(status: DischargeFilter['status']) {
    const next = { ...draft, status }
    edit(next)
    if (!datesChanged && !invalid) show(1, next)
    else expand(true)
  }
  return (
    <>
      <header>
        <div>
          <h1>Bệnh nhân ra viện</h1>
          <small>Hồ sơ đang chờ được lọc theo ngày hoàn thiện.</small>
        </div>
        <button className={base.primary} disabled={!ready || refreshing} onClick={() => save(filter)}>
          Lưu Excel
        </button>
      </header>
      <div className={styles.scope}>
        <ChoiceBar<DischargeFilter['status']>
          label='Trạng thái ra viện'
          layout='status'
          busy={false}
          value={draft.status}
          choose={changeStatus}
          items={[
            { id: 'ALL', label: 'Tất cả' },
            { id: 'WAITING', label: 'Chờ ra viện' },
            { id: 'DISCHARGED', label: 'Đã ra viện' }
          ]}
        />
        <ReportFilters
          open={expanded}
          toggle={() => expand(!expanded)}
          label={
            dirty
              ? 'Chưa áp dụng'
              : filter.from === filter.to
                ? day(filter.from)
                : day(filter.from) + ' – ' + day(filter.to)
          }
        />
        <form
          className={s.filters}
          onSubmit={(e) => {
            e.preventDefault()
            if (!invalid) show(1)
          }}
        >
          <label>
            Từ ngày
            <LocalDateField
              required
              type='date'
              value={draft.from}
              onValue={(value) => edit({ ...draft, from: value })}
            />
          </label>
          <label>
            Đến ngày
            <LocalDateField
              required
              type='date'
              value={draft.to}
              aria-invalid={invalid}
              onValue={(value) => edit({ ...draft, to: value })}
            />
          </label>
          <button type='submit' disabled={invalid}>
            Áp dụng
          </button>
          {(draft.from !== today || draft.to !== today) && (
            <button
              type='button'
              onClick={() => {
                const next = { ...draft, from: today, to: today }
                edit(next)
                show(1, next)
              }}
            >
              Hôm nay
            </button>
          )}
        </form>
      </div>
      {invalid ? (
        <p className={s.alert} role='alert'>
          {!draft.from || !draft.to ? 'Chọn đủ hai ngày.' : 'Ngày kết thúc phải từ ngày bắt đầu trở đi.'}
        </p>
      ) : dirty ? (
        <p className={s.note}>Chọn Áp dụng để xem kết quả mới.</p>
      ) : (
        feedback
      )}
      {ready && data?.summary && data.summary.waiting + data.summary.discharged > 0 && (
        <ReportFigures>
          <ActivityChart
            key={path}
            title={filter.from === filter.to ? 'Hồ sơ theo giờ' : 'Hồ sơ trong kỳ'}
            unit='đợt'
            series={data.summary.trend}
          />
          <Distribution
            title='Trạng thái hồ sơ'
            center={String(data.summary.waiting + data.summary.discharged)}
            caption='đợt'
            items={[
              { label: 'Đã ra viện', count: data.summary.discharged },
              { label: 'Chờ ra viện', count: data.summary.waiting, color: '#d59836' }
            ]}
          />
        </ReportFigures>
      )}
      <div className={s.table} inert={refreshing} aria-busy={refreshing}>
        {ready &&
          data &&
          (!data.rows.length ? (
            <p>Không có hồ sơ trong khoảng ngày đã chọn.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Bệnh nhân</th>
                  <th>Ngày vào</th>
                  <th>Trạng thái và mốc lọc</th>
                  <th>Bệnh chính và kèm</th>
                  <th>Buổi đã làm / duyệt</th>
                  <th>Bác sĩ</th>
                  <th>Xác nhận ra viện</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.courseId}>
                    <td>
                      <button
                        className={s.link}
                        onClick={() => open({ courseId: r.courseId, patientCode: r.patientCode })}
                      >
                        {r.patientName}
                      </button>
                      <small>
                        {r.patientCode} · {r.birthYear ?? '—'} · Đợt {r.courseNo}
                      </small>
                    </td>
                    <td data-field='Ngày vào'>{day(r.admitted)}</td>
                    <td data-field='Trạng thái'>
                      <strong>{r.discharged ? 'Đã ra viện' : 'Chờ ra viện'}</strong>
                      <small>
                        {r.discharged ? 'Ra viện ' + day(r.discharged) : 'Hoàn thiện ' + day(r.checked)} {' · '}
                        {r.discharged ? r.dischargedTime : r.checkedTime}
                      </small>
                    </td>
                    <td data-field='Bệnh chính'>
                      {r.diagnosis ?? 'Chưa ghi'}
                      <small>Kèm · {r.secondary.join(', ') || 'Chưa ghi'}</small>
                    </td>
                    <td data-field='Buổi / duyệt'>
                      {r.completed} / {r.total ?? '—'}
                    </td>
                    <td data-field='Bác sĩ'>{r.doctor ?? '—'}</td>
                    <td data-field='Xác nhận ra viện'>{r.recordedBy ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
      </div>
      {ready && data && (page > 1 || data.more) && (
        <footer inert={refreshing}>
          <button disabled={page === 1} onClick={() => show(page - 1)}>
            Trước
          </button>
          <span>Trang {page}</span>
          <button disabled={!data.more} onClick={() => show(page + 1)}>
            Sau
          </button>
        </footer>
      )}
      {selected && <CourseDetail path={path} selected={selected} revision={revision} close={() => open(undefined)} />}
    </>
  )
}
