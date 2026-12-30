import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useConfirmation } from '../../hooks/useConfirmation'
import { readWorkspace, type Version } from '../resources/api'
import { date, clock } from '../intake/desk'
import base from '../resources/Resources.module.css'
import { bedName, person, titleOf, who, type Patient } from './dispatch'
import { actualTime, localTime, incidents, notices, target, timer } from './careState'
import { StaffChoice, ActualField } from './CareFields'
import { Drawer, Note, Reason } from './Workspace'
import type { BoardUI } from './useBoard'
import c from './Care.module.css'

type Props = { ui: BoardUI; feedback: ReactNode }
export function Notices({ ui, feedback }: Props) {
  const b = ui.board,
    list = notices(b, ui.now)
  return (
    <Drawer
      title='Nhắc việc tại quầy'
      sub='Mở từng giường để xác nhận đã thấy'
      feedback={feedback}
      close={() => ui.open()}
    >
      <div className={c.stack}>
        {incidents(b).map(({ bed, label }) => (
          <button
            key={bed + label}
            disabled={ui.stale}
            onClick={() => {
              ui.selectBed(bed)
              ui.open('bed')
            }}
          >
            <strong>
              {bedName(b, bed)} · {label}
            </strong>
          </button>
        ))}
        {list.map(({ a, step, due }) => {
          const v = person(b, a.visit)
          return (
            <button
              key={step.id}
              disabled={ui.stale}
              onClick={() => {
                ui.selectBed(a.bed)
                ui.open('bed')
              }}
            >
              <strong>
                {bedName(b, a.bed)} · {v && titleOf(v)}
              </strong>
              <span>
                {step.name} · {clock(due)} · {timer(due, ui.now)}
              </span>
            </button>
          )
        })}
      </div>
      {!list.length && <Note>Không có bước quá giờ chưa xác nhận.</Note>}
      {b.employees
        .filter((e) => e.pending)
        .map((e) => (
          <p key={e.id}>{e.name} · Chờ bàn giao</p>
        ))}
      <Link to='/resources?tab=staff'>Kiểm tra nhân viên</Link>
      <button onClick={() => ui.open('correct')}>Đính chính buổi đã chốt</button>
    </Drawer>
  )
}
export function Overrun({ ui, feedback, v }: Props & { v: Patient }) {
  const [why, change] = useState('')
  const { ask, modal } = useConfirmation(ui.busy || ui.stale)
  return (
    <Drawer
      title='Xác nhận vượt liệu trình'
      sub={titleOf(v)}
      close={() => ui.open()}
      busy={ui.busy}
      feedback={feedback}
      footer={
        <button
          className={base.primary}
          disabled={!why.trim() || ui.stale || ui.busy || !ui.access.lead}
          onClick={() =>
            ask({
              title: 'Cho tiếp tục lượt này?',
              message: titleOf(v) + ' · ' + why,
              action: 'Xác nhận vượt',
              run: () =>
                void ui.send({
                  path: 'visits/' + v.id + '/ack-course-overrun',
                  data: { ...target(v), completed: v.completed, total: v.total },
                  reason: why,
                  message: 'Đã xác nhận vượt cho lượt của ' + v.code
                })
            })
          }
        >
          Xác nhận cho lượt này
        </button>
      }
    >
      <h3>
        Đã tính {v.completed}/{v.total} buổi
      </h3>
      <Note warn>
        Nếu buổi này được tính sau khi xác nhận sạch, tiến độ là {v.completed + 1}/{v.total}. Giữ nguyên số buổi đã
        duyệt.
      </Note>
      <p>Các giới hạn thủ thuật và điều kiện chuyên môn vẫn áp dụng. Không tự kết thúc liệu trình.</p>
      <Reason value={why} change={change} />
      <Link to='/intake'>Xem hồ sơ và điều kiện kết thúc liệu trình</Link>
      {!ui.stale && modal}
    </Drawer>
  )
}

interface Closed {
  id: string
  version: number
  visit: string
  bed: string
  code: string
  name: string
  stepId: string
  method: string
  kind: string
  segmentId: string
  start: number
  end: number
  employeeId: string
}
function span(row: Closed) {
  return (
    date(row.start) +
    ' ' +
    clock(row.start) +
    ' – ' +
    (date(row.end) !== date(row.start) ? date(row.end) + ' ' : '') +
    clock(row.end)
  )
}
export function Correction({ ui, feedback }: Props) {
  const { board: b, user, handle } = ui
  const [query, search] = useState(''),
    [rows, list] = useState<Closed[]>(),
    [part, select] = useState<Closed>()
  const [employee, pick] = useState(''),
    [start, from] = useState(''),
    [end, to] = useState('')
  const [why, reason] = useState(''),
    [proof, evidence] = useState('')
  const { ask, modal } = useConfirmation(ui.busy || ui.stale)
  useEffect(() => {
    let live = true
    const timeout = setTimeout(
      () =>
        void readWorkspace<Version & { rows: Closed[] }>('dispatch/completed?q=' + encodeURIComponent(query), user)
          .then((value) => {
            if (!live) return
            if (
              value.recoveryEpoch !== b.recoveryEpoch ||
              value.configVersion !== b.configVersion ||
              value.revision !== b.revision
            ) {
              list([])
              return
            }
            list(value.rows)
          })
          .catch((e) => {
            if (live) {
              list([])
              handle(e)
            }
          }),
      200
    )
    return () => {
      live = false
      clearTimeout(timeout)
    }
  }, [query, b, user, handle])
  function choose(x: Closed) {
    select(x)
    pick(x.employeeId)
    from(localTime(x.start))
    to(localTime(x.end))
  }
  const monitor = part?.kind === 'MONITOR'
  const first = part && start === localTime(part.start) ? part.start : actualTime(start)
  const last = part && end === localTime(part.end) ? part.end : actualTime(end)
  const valid =
    part &&
    employee &&
    why.trim() &&
    proof.trim() &&
    first < last &&
    last <= ui.now &&
    (employee !== part.employeeId || first !== part.start || last !== part.end)
  const submit = () =>
    part &&
    ask({
      title: 'Ghi bản đính chính?',
      action: 'Ghi đính chính',
      message:
        part.code +
        ' · ' +
        part.method +
        ' · ' +
        who(b, part.employeeId) +
        ' → ' +
        who(b, employee) +
        ' · ' +
        span({ ...part, start: first, end: last }),
      run: () =>
        void ui.send({
          path: 'sessions/' + part.id + '/corrections',
          reason: why,
          message: 'Đã lưu đính chính và giữ bản gốc',
          data: {
            visitId: part.visit,
            bedId: part.bed,
            expectedSessionVersion: part.version,
            stepId: part.stepId,
            segmentId: part.segmentId,
            employeeId: employee,
            start: first,
            end: last,
            evidence: proof.trim()
          }
        })
    })
  return (
    <Drawer
      wide
      title='Đính chính buổi đã chốt'
      sub={part ? part.name + ' · ' + part.code + ' · ' + part.method : 'Tối đa 60 đoạn gần nhất'}
      busy={ui.busy}
      close={() => ui.open()}
      feedback={feedback}
      footer={
        part && (
          <button className={base.primary} disabled={ui.stale || ui.busy || !valid || !ui.access.lead} onClick={submit}>
            Xem lại đính chính
          </button>
        )
      }
    >
      {!part ? (
        <>
          <label data-no-dirty>
            Tìm theo mã hoặc tên bệnh nhân
            <input
              type='search'
              value={query}
              maxLength={100}
              onChange={(e) => {
                search(e.target.value)
                list(undefined)
              }}
            />
          </label>
          {!rows ? (
            <LoadingSkeleton variant='compact' label='Đang đọc các đoạn…' />
          ) : !rows.length ? (
            <Note>Chưa có đoạn phù hợp.</Note>
          ) : (
            <div className={c.stack}>
              {rows.map((x) => (
                <button key={x.segmentId} onClick={() => choose(x)}>
                  <strong>
                    {x.code} · {x.name} · {x.method}
                  </strong>
                  <span>
                    {span(x)} · {x.kind === 'MONITOR' ? 'Giám sát' : 'Trực tiếp'} · {who(b, x.employeeId)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <div className={c.pair}>
            <div className={c.box}>
              <h3>Đang ghi nhận</h3>
              <strong>{who(b, part.employeeId)}</strong>
              <time>{span(part)}</time>
              <p>{monitor ? 'Giám sát · Giữ nguyên thời gian' : 'Thực hiện trực tiếp'}</p>
            </div>
            <div className={c.box}>
              <h3>Thông tin đúng</h3>
              <StaffChoice
                ui={ui}
                label='Người thực hiện'
                ids={b.employees.map((e) => e.id)}
                value={employee}
                choose={pick}
              />
              <ActualField label='Bắt đầu' disabled={monitor} value={start} set={from} now={ui.now} />
              <ActualField label='Kết thúc' disabled={monitor} value={end} set={to} now={ui.now} />
            </div>
          </div>
          <label>
            Căn cứ đối chiếu
            <input value={proof} maxLength={500} onChange={(e) => evidence(e.target.value)} />
          </label>
          <Reason value={why} change={reason} />
          <Note>Giữ nguyên bản gốc và số buổi. Các ngày bị ảnh hưởng sẽ cần xuất lại báo cáo.</Note>
        </>
      )}
      {!ui.stale && modal}
    </Drawer>
  )
}
