import LoadingSkeleton from '../../components/LoadingSkeleton'
import PatientSummaryPanel from '../../components/PatientSummaryPanel'
import { useEffect, useRef, useState } from 'react'
import { useConfirmation } from '../../hooks/useConfirmation'
import { request } from '../resources/api'
import { Action } from './Workspace'
import { normalizeSearch } from '../../utils/search'
import { can, type Board, type BoardVisit, type Control, type Job, type Stamp } from './types'
import s from './Guidance.module.css'

interface Target {
  id: string
  name: string
  inProgress: number
}
interface Assignment {
  id: string
  version: number
  visitId: string
  recipientId: string
  status: 'ASSIGNED' | 'IN_PROGRESS'
}
interface Directory {
  desk: 'GUIDE'
  epoch: string
  configVersion: number
  targets: Target[]
  assignments: Assignment[]
}
interface DispatchProps {
  board: Board
  visit: BoardVisit
  caption: string
  control: Control
  viewer: string
  quick?: boolean
  done(): void
}

export function GuideAssignment(props: DispatchProps) {
  const { board, visit, viewer, control } = props
  const [snapshot, set] = useState<{ source: Board; data?: Directory }>()
  useEffect(() => {
    if (visit.guidanceDone) return
    const abort = new AbortController()
    void request<Directory>('referrals', { signal: abort.signal, headers: { 'X-ClinicFlow-Viewer': viewer } })
      .then((data) => {
        if (!abort.signal.aborted) set({ source: board, data })
      })
      .catch(() => {
        if (!abort.signal.aborted) set({ source: board })
      })
    return () => abort.abort()
  }, [board, viewer, visit.guidanceDone])
  if (visit.guidanceDone) return <p>Đã hoàn tất hướng dẫn.</p>
  if (!snapshot) return <LoadingSkeleton variant='compact' label='Đang kiểm tra người hướng dẫn…' />
  const data = snapshot.data
  const current = data?.assignments.find((item) => item.visitId === visit.visitId)
  if (
    !data ||
    data.desk !== 'GUIDE' ||
    board.epoch !== data.epoch ||
    board.configVersion !== data.configVersion ||
    !!current !== visit.guiding
  )
    return (
      <div role='alert'>
        Cần cập nhật phân công hướng dẫn.
        <button onClick={control.refresh} disabled={control.busy}>
          Tải lại
        </button>
      </div>
    )
  return (
    <Chooser
      {...props}
      key={[board.epoch, board.configVersion, visit.visitId, visit.version, current?.id, current?.version].join('/')}
      targets={data.targets}
      current={current}
      reading={snapshot.source !== board}
    />
  )
}

function Chooser({
  board,
  visit,
  control,
  caption,
  done,
  targets,
  current,
  reading,
  quick
}: DispatchProps & {
  targets: Target[]
  current: Assignment | undefined
  reading: boolean
}) {
  const [choice, select] = useState('')
  const [query, search] = useState('')
  const term = normalizeSearch(query)
  const visible = term ? targets.filter((t) => normalizeSearch(t.name).includes(term)) : targets
  const [failed, fail] = useState(false)
  const { ask, modal } = useConfirmation(
    control.busy,
    JSON.stringify([
      board.epoch,
      board.configVersion,
      targets.find((t) => t.id === choice)?.id,
      can(board, 'ASSIGN_GUIDE')
    ])
  )
  const previous = targets.find((t) => t.id === current?.recipientId)
  const target = visible.find((t) => t.id === choice && t.id !== current?.recipientId)
  const label = current ? 'Bàn giao hướng dẫn' : 'Giao hướng dẫn'
  const direct = quick && !current
  const consequence = 'Chờ hoàn tất hướng dẫn trước khi phân giường.'
  function assign(to: Target) {
    if (reading || control.busy || !can(board, 'ASSIGN_GUIDE')) return
    const action = () =>
      void control
        .send(
          board,
          {
            action: 'ASSIGN_GUIDE',
            visitId: visit.visitId,
            visitVersion: visit.version,
            recipientId: to.id,
            current: current ? { id: current.id, version: current.version } : null
          },
          current ? 'Đã bàn giao hướng dẫn.' : 'Đã giao hướng dẫn.'
        )
        .then((ok) => {
          if (ok) done()
          else fail(true)
        })
    if (direct) return action()
    ask({
      title: label + '?',
      action: label,
      run: action,
      message:
        caption +
        ' · ' +
        to.name +
        '. ' +
        (current ? 'Người cũ sẽ không còn quyền cập nhật lượt này. Người mới cần nhận lại.' : consequence)
    })
  }
  return (
    <section className={s.assign} aria-label='Phân công hướng dẫn'>
      <h3>{direct ? caption : 'Hướng dẫn'}</h3>
      {current && (
        <p>
          {previous?.name ?? 'Người đã được giao'} · {current.status === 'IN_PROGRESS' ? 'Đang hướng dẫn' : 'Chờ nhận'}
        </p>
      )}
      {!targets.length ? (
        <p>Chưa có nhân viên hướng dẫn đủ điều kiện trong ca.</p>
      ) : (
        <fieldset disabled={control.busy || reading || !can(board, 'ASSIGN_GUIDE')}>
          <legend>{current ? 'Chọn người nhận bàn giao' : 'Chọn người hướng dẫn'}</legend>
          {(targets.length > 4 || query) && (
            <div className={s.search}>
              <input
                type='search'
                autoComplete='off'
                placeholder='Tìm người hướng dẫn'
                aria-label='Tìm người hướng dẫn'
                value={query}
                onChange={(e) => {
                  search(e.target.value)
                  select('')
                }}
              />
              {query && <button onClick={() => search('')}>Xóa lọc</button>}
            </div>
          )}
          {!visible.length && <p role='status'>Không tìm thấy người hướng dẫn.</p>}
          {visible.map((t) => (
            <label key={t.id}>
              <input
                type='radio'
                name='guide'
                checked={t.id === target?.id}
                disabled={t.id === current?.recipientId}
                onChange={() => select(t.id)}
              />
              <span>{t.name}</span>
              <small>{t.inProgress} đang hướng dẫn</small>
            </label>
          ))}
          {direct && (
            <div className={s.review} role='status'>
              {target && (
                <strong>
                  {caption} → {target.name}
                </strong>
              )}
              <span>{consequence}</span>
            </div>
          )}
          {can(board, 'ASSIGN_GUIDE') && (
            <Action busy={control.busy} disabled={!target || reading} onClick={() => target && assign(target)}>
              {direct ? 'Xác nhận giao' : label}
            </Action>
          )}
        </fieldset>
      )}
      {failed && <p role='alert'>Chưa xác nhận được thay đổi. Đối chiếu phân công mới trước khi thử lại.</p>}
      {modal}
    </section>
  )
}

function GuideJob({ job, source, control }: { job: Job; source: Stamp; control: Control }) {
  const { ask, modal } = useConfirmation(
    control.busy,
    JSON.stringify([
      source.epoch,
      source.configVersion,
      job.id,
      job.visitId,
      job.version,
      job.visitVersion,
      source.actions,
      source.canMeasure
    ])
  )
  const started = job.status === 'IN_PROGRESS'
  const action = started ? 'FINISH_GUIDE' : 'START_GUIDE'
  const label = started ? 'Hoàn tất hướng dẫn' : 'Đón người bệnh'
  const title = job.patientCode + ' · ' + job.patientName
  const send = () =>
    void control.send(
      source,
      { action, visitId: job.visitId, visitVersion: job.visitVersion, current: { id: job.id, version: job.version } },
      started ? 'Đã hoàn tất hướng dẫn.' : 'Đã nhận hướng dẫn.'
    )
  return (
    <li className={s.job}>
      <div>
        <div>
          <h3>{job.patientName}</h3>
          <small>{job.patientCode}</small>
        </div>
        {can(source, 'READ_DETAIL') && <PatientSummaryPanel visitId={job.visitId} code={job.patientCode} />}
      </div>
      <p>{job.services.join(' · ') || 'Chưa có thông tin thủ thuật'}</p>
      <div className={s.vitals}>
        <span>{job.measured ? 'Đã đo huyết áp' : 'Chưa xác nhận đo huyết áp'}</span>
        {!job.measured && source.canMeasure && can(source, 'MEASURE') && (
          <button
            disabled={control.busy}
            onClick={() =>
              ask({
                title: 'Xác nhận đã đo huyết áp?',
                message: title,
                action: 'Đã đo',
                run: () =>
                  void control.send(
                    source,
                    { action: 'MEASURE', visitId: job.visitId, version: job.visitVersion, confirmed: true },
                    'Đã ghi nhận đo huyết áp.'
                  )
              })
            }
          >
            Xác nhận đã đo
          </button>
        )}
      </div>
      {can(source, action) ? (
        <Action
          busy={control.busy}
          onClick={() =>
            started
              ? ask({
                  title: 'Hoàn tất hướng dẫn?',
                  message: title + '. Điều phối sẽ nhận kết quả để kiểm tra điều kiện phân giường.',
                  action: label,
                  run: send
                })
              : send()
          }
        >
          {label}
        </Action>
      ) : (
        <small>Vị trí này chưa được cấp quyền {label.toLowerCase()}.</small>
      )}
      {modal}
    </li>
  )
}

export function Guidance({ jobs, source, control }: { jobs: Job[]; source: Stamp; control: Control }) {
  const [query, search] = useState('')
  const waitingTitle = useRef<HTMLHeadingElement>(null)
  const active = jobs.filter((j) => j.kind === 'GUIDANCE' && j.status === 'IN_PROGRESS')
  const waiting = jobs.filter((j) => j.kind === 'GUIDANCE' && j.status === 'ASSIGNED')
  const term = normalizeSearch(query)
  return (
    <>
      {(active.length + waiting.length >= 3 || query) && (
        <div className={s.search}>
          <input
            type='search'
            autoComplete='off'
            placeholder='Tên hoặc mã người bệnh'
            aria-label='Tìm trong lượt hướng dẫn'
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {query && <button onClick={() => search('')}>Xóa lọc</button>}
        </div>
      )}
      <div className={s.queue}>
        {[
          { label: 'Đang hướng dẫn', rows: active },
          { label: 'Chờ nhận', rows: waiting }
        ].map(({ label, rows }) => {
          const visible = term
            ? rows.filter((j) => normalizeSearch(j.patientName + ' ' + j.patientCode).includes(term))
            : rows
          return (
            <section aria-label={label} key={label}>
              <div className={s.groupHead}>
                <h2 ref={rows === waiting ? waitingTitle : null} tabIndex={-1}>
                  {label}{' '}
                  <span>
                    {term ? visible.length + ' / ' : ''}
                    {rows.length}
                  </span>
                </h2>
                {rows === active && active.length > 0 && waiting.length > 0 && !term && (
                  <button
                    className={s.jump}
                    onClick={() => {
                      waitingTitle.current?.focus({ preventScroll: true })
                      waitingTitle.current?.scrollIntoView({ block: 'start' })
                    }}
                  >
                    Chờ nhận · {waiting.length} <span aria-hidden='true'>↓</span>
                  </button>
                )}
              </div>
              {visible.length ? (
                <ul>
                  {visible.map((job) => (
                    <GuideJob
                      key={job.id + '/' + job.version + '/' + job.visitVersion}
                      job={job}
                      source={source}
                      control={control}
                    />
                  ))}
                </ul>
              ) : (
                <p className={s.empty}>
                  {rows.length
                    ? 'Không có lượt khớp.'
                    : rows === active
                      ? 'Chưa có lượt đang hướng dẫn.'
                      : 'Đã nhận hết các lượt được giao.'}
                </p>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}
