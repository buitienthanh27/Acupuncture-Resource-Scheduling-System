import LoadingSkeleton from '../../../../components/LoadingSkeleton'
import { useState } from 'react'
import { Sheet } from '../../../../features/clinical/Workspace'
import { time, type Job } from '../../../../features/clinical/types'
import { Icon } from '../../../../features/resources/Art'
import useRecordPeriods from '../../../../hooks/useRecordPeriods'
import type { EntryViewer, ExecutionReview, PeriodTarget, RecordPeriod } from '../../../../types/medical-record.type'
import s from './PeriodReview.module.css'

type Props = EntryViewer & {
  target: PeriodTarget
  epoch: string
  job: Job
  refresh: number
  busy: boolean
  reviews: readonly ExecutionReview[]
}
const delivery = {
  READY: 'Chưa xuất',
  REISSUE: 'Cần xuất lại',
  SAVED: 'Đã lưu nội bộ',
  AWAITING_CONFIRMATION: 'Chờ xác nhận lưu'
}
const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' })
const date = (day: string) => day.split('-').reverse().join('/')

// Attendance and completion can fall on different dates, even in different periods.
function Days({ row }: { row: RecordPeriod }) {
  const present = new Set(row.presentDays)
  const missing = new Set(row.missing.map((item) => item.day))
  const days = new Map<string, RecordPeriod['services']>()
  for (const day of [...present, ...missing]) days.set(day, [])
  for (const service of row.services) {
    const day = localDate.format(service.completedAt)
    if (!days.has(day)) days.set(day, [])
    days.get(day)!.push(service)
  }
  return (
    <div className={s.days}>
      <p>
        {row.status === 'FINAL'
          ? 'Kỳ cuối'
          : 'Kỳ ' + row.policy.days + (row.policy.basis === 'CALENDAR' ? ' ngày lịch' : ' ngày điều trị')}{' '}
        · Phiên bản {row.policy.version}
      </p>
      <p>
        {row.presentDays.length} ngày có mặt · {row.services.filter((item) => item.kind === 'EXAM').length} lần khám ·{' '}
        {row.services.filter((item) => item.kind === 'TREATMENT').length} thủ thuật
      </p>
      {!days.size && <p>Chưa có ngày đến hoặc dịch vụ hoàn tất.</p>}
      {[...days.keys()].sort().map((day) => (
        <div className={s.day} key={day}>
          <div>
            <time dateTime={day}>{date(day)}</time>
            {present.has(day) && <small>Có mặt</small>}
          </div>
          <div>
            {days.get(day)!.map((item) => (
              <div className={s.service} key={item.id}>
                <span>{item.kind === 'EXAM' ? 'Khám' : 'Thủ thuật'}</span>
                <time dateTime={new Date(item.completedAt).toISOString()}>{time(item.completedAt)}</time>
              </div>
            ))}
            {!days.get(day)!.length && <span>Chưa có thủ thuật hoàn tất</span>}
            {missing.has(day) && <strong>Thiếu xác nhận</strong>}
          </div>
        </div>
      ))}
    </div>
  )
}

function ReissueSummary({ rows, reviews }: { rows: RecordPeriod[]; reviews: Props['reviews'] }) {
  const reissued = rows.filter((row) => row.delivery === 'REISSUE')
  if (!reissued.length) return null
  // Reviews concern individual work segments. They cannot establish the net change since the last file.
  const related = reviews
    .filter((review) => review.dates.some((day) => reissued.some((row) => day >= row.start && day <= row.end)))
    .sort((a, b) => b.at - a.at)
  const latest = related[0]
  const stamp = (at: number) => time(at) + ' ngày ' + date(localDate.format(at)).slice(0, 5)
  return (
    <div className={s.reissue}>
      <strong>{reissued.length} kỳ cần xuất lại</strong>
      {latest ? (
        <p>
          Đính chính gần nhất · {latest.procedure}
          {latest.previous.end !== latest.corrected.end && (
            <span>
              Giờ kết thúc công đoạn từ {stamp(latest.previous.end)} sang {stamp(latest.corrected.end)}.
            </span>
          )}
        </p>
      ) : (
        <p>Dữ liệu kỳ đã thay đổi sau lần xuất trước.</p>
      )}
    </div>
  )
}

function PeriodSheet({ props, close }: { props: Props; close: () => void }) {
  const { target, job, epoch, refresh } = props
  const { rows, error, denied, reload, busy, notice, save } = useRecordPeriods(props, target, epoch, refresh)
  const [selected, select] = useState<string>()
  const first = rows?.find((row) => row.missing.length || row.delivery === 'REISSUE') ?? rows?.at(-1)
  const expanded = selected ?? first?.start
  return (
    <Sheet title='Đối chiếu hồ sơ theo kỳ' dismiss={close}>
      <div className={s.heading}>
        <div>
          <strong>{job.patientName}</strong>
          <small>{job.patientCode}</small>
        </div>
        {rows && (
          <button disabled={busy} onClick={reload} aria-label='Tải lại kỳ' title='Tải lại kỳ'>
            <Icon name='reload' />
          </button>
        )}
      </div>
      {error ? (
        <div className={s.error}>
          <p role='alert'>{error}</p>
          {!denied && <button onClick={reload}>Thử lại</button>}
        </div>
      ) : !rows ? (
        <LoadingSkeleton label='Đang tải kỳ xuất…' />
      ) : !rows.length ? (
        <p role='status'>Chưa có kỳ đến hạn.</p>
      ) : (
        <>
          <ReissueSummary rows={rows} reviews={props.reviews} />
          <div className={s.list}>
            {rows.map((row) => {
              const open = expanded === row.start
              const exams = row.services.filter((item) => item.kind === 'EXAM').length
              const treatments = row.services.length - exams
              return (
                <section className={s.period} key={row.start}>
                  <button aria-expanded={open} onClick={() => select(open ? '' : row.start)}>
                    <span className={s.range}>
                      {date(row.start)}
                      {row.start !== row.end && ' – ' + date(row.end)}
                      <Icon name='arrow' />
                    </span>
                    <span className={s.status} data-state={row.delivery}>
                      {delivery[row.delivery]}
                    </span>
                    {row.missing.length > 0 && <strong>Thiếu xác nhận</strong>}
                    {!open && (
                      <small>
                        {[
                          row.presentDays.length + ' ngày có mặt',
                          exams ? exams + ' lần khám' : '',
                          treatments ? treatments + ' thủ thuật' : ''
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </small>
                    )}
                  </button>
                  {open && (
                    <>
                      <Days row={row} />
                      {(row.canIssue || row.file) && (
                        <div className={s.files} aria-busy={busy}>
                          {row.canIssue && (
                            <button disabled={busy || props.busy} onClick={() => void save(row, 'issue')}>
                              Xuất Excel
                            </button>
                          )}
                          {row.file && (
                            <button disabled={busy || props.busy} onClick={() => void save(row, 'download')}>
                              {row.file.current ? 'Tải lại tệp' : 'Tải bản trước'}
                            </button>
                          )}
                          {row.file?.current && row.file.previousId && (
                            <button disabled={busy || props.busy} onClick={() => void save(row, 'previous')}>
                              Tải bản trước
                            </button>
                          )}
                        </div>
                      )}
                      {notice?.start === row.start && (
                        <p className={s.note} role={notice.error ? 'alert' : 'status'}>
                          {notice.message}
                        </p>
                      )}
                    </>
                  )}
                </section>
              )
            })}
          </div>
          <p className={s.note}>Đối chiếu báo cáo ngày theo giờ hoàn tất thủ thuật.</p>
        </>
      )}
    </Sheet>
  )
}

export default function PeriodReview(props: Props) {
  const [open, toggle] = useState(false)
  return (
    <>
      <button className={s.open} disabled={props.busy} aria-haspopup='dialog' onClick={() => toggle(true)}>
        Đối chiếu kỳ
      </button>
      {open && <PeriodSheet props={props} close={() => toggle(false)} />}
    </>
  )
}
