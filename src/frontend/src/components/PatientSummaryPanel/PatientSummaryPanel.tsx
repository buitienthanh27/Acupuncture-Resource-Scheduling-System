import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useState, type ReactNode } from 'react'
import { DeskModal } from '../../features/Confirmation'
import { Icon } from '../../features/resources/Art'
import type { Job } from '../../features/clinical/types'
import usePatientSummary, { useSummaryJob } from '../../hooks/usePatientSummary'
import { clock, displayDay, localDay, states } from '../../features/intake/web-desk'
import { currentStatus, visitProgress } from '../../utils/visitProgress'
import s from './PatientSummaryPanel.module.css'

export function PatientHeading({ code, name, children }: { code: string; name: string; children?: ReactNode }) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
  return (
    <div className={s.heading}>
      <span aria-hidden='true'>{letters}</span>
      <div>
        <h2>{name}</h2>
        <small>{code}</small>
      </div>
      {children}
    </div>
  )
}

type Props = { visitId: string; code: string; mode?: 'profile' | 'visit' | 'dialog'; fallback?: ReactNode }
export default function PatientSummaryPanel({ visitId, code, mode = 'dialog', fallback }: Props) {
  const job = useSummaryJob(visitId, code)
  const [selected, open] = useState('')
  if (!job) return <>{fallback}</>
  if (mode !== 'dialog') return <Contents key={visitId} job={job} mode={mode} />
  return (
    <>
      <button
        type='button'
        className={s.trigger}
        aria-haspopup='dialog'
        aria-label={'Tiến trình lượt của ' + job.patientName}
        title='Tiến trình lượt'
        onClick={() => open(job.id)}
      >
        <Icon name='time' />
        <span>Tiến trình</span>
      </button>
      {selected === job.id && (
        <DeskModal title='Tiến trình lượt' dismiss={() => open('')}>
          <div className={s.dialog}>
            <PatientHeading name={job.patientName} code={job.patientCode} />
            <Contents key={visitId} job={job} mode='dialog' />
          </div>
          <footer>
            <button type='button' onClick={() => open('')}>
              Đóng
            </button>
          </footer>
        </DeskModal>
      )}
    </>
  )
}

function Contents({ job, mode }: { job: Job; mode: Props['mode'] }) {
  const { data, error, retry } = usePatientSummary(job)
  const [expanded, toggle] = useState(mode !== 'visit')
  if (error)
    return (
      <div className={s.failure} role='alert'>
        {error === 'blocked' ? (
          'Lượt đã thay đổi hoặc ngoài phạm vi.'
        ) : (
          <>
            Chưa tải được tiến trình.{' '}
            <button type='button' onClick={retry}>
              Thử lại
            </button>
          </>
        )}
      </div>
    )
  if (!data)
    return (
      <div className={s.loading}>
        <LoadingSkeleton variant='detail' label='Đang tải tiến trình…' />
      </div>
    )
  const v = data.summary,
    bio = v.identity
  const gender = bio?.gender && { FEMALE: 'Nữ', MALE: 'Nam', OTHER: 'Khác' }[bio.gender]
  const date = localDay.format(new Date(v.arrivedAt))
  const label = states[v.state] ?? 'Đang đối chiếu'
  const status = currentStatus(v, label)
  return (
    <section aria-label='Tóm tắt lượt' className={s.summary} data-mode={mode}>
      <div className={s.top}>
        <span className={s.status} data-warn={v.screeningPending || v.state === 'INTERRUPTED'}>
          {status}
        </span>
        <span title={'Lượt đến ngày ' + displayDay(date)}>
          {displayDay(date)} · #{data.visitId.slice(-8).toUpperCase()}
        </span>
      </div>
      {(bio || v.course?.total != null) && (
        <dl className={s.info}>
          {bio && (
            <>
              <dt>{bio.birthDate ? 'Ngày sinh' : 'Năm sinh'}</dt>
              <dd>
                {bio.birthDate ? displayDay(bio.birthDate) : (bio.birthYear ?? 'Chưa rõ')}
                {gender && ' · ' + gender}
              </dd>
            </>
          )}
          {v.course?.total != null && (
            <>
              <dt>Liệu trình</dt>
              <dd>
                {v.course.completed}/{v.course.total} buổi
              </dd>
            </>
          )}
        </dl>
      )}
      {mode === 'dialog' ? null : (
        <button type='button' className={s.toggle} aria-expanded={expanded} onClick={() => toggle(!expanded)}>
          Tiến trình lượt <span aria-hidden='true'>{expanded ? '−' : '+'}</span>
        </button>
      )}
      {expanded && (
        <ol className={s.stages} aria-label='Các mốc của lượt'>
          {visitProgress(v).map(({ label, state, at, note }, index) => {
            const time = at ? new Date(at) : null
            const day = time && localDay.format(time)
            return (
              <li key={label} data-state={state}>
                <span className={s.dot} aria-hidden='true'>
                  {state === 'done' ? <Icon name='check' /> : state === 'stopped' ? '!' : index + 1}
                </span>
                <span>
                  <span className={s.sr}>
                    {{ done: 'Đã xong', current: 'Hiện tại', waiting: 'Chưa ghi nhận', stopped: 'Đã dừng' }[state]}{' '}
                    ·{' '}
                  </span>
                  {label}
                  {note && <small>{note}</small>}
                </span>
                {time && day ? (
                  <time dateTime={at!} title={displayDay(day) + ' · ' + clock.format(time)}>
                    {day !== date && <small>{displayDay(day)}</small>}
                    {clock.format(time)}
                  </time>
                ) : (
                  <span aria-label='Chưa có giờ'>—</span>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
