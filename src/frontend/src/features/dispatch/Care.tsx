import SearchSelect from '../../components/SearchSelect'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { createPortal } from 'react-dom'
import { Confirmation } from '../Confirmation'
import { clock, hour } from '../intake/desk'
import { roles } from '../resources/resources'
import base from '../resources/Resources.module.css'
import {
  bedName,
  device,
  person,
  phase,
  titleOf,
  who,
  working,
  type Active,
  type BedUse,
  type Patient,
  type Step
} from './dispatch'
import { actualTime, cleanedAt, current, deadline, pending, target, timer } from './careState'
import { Drawer, Note } from './Workspace'
import type { BoardUI } from './useBoard'
import { Amendment, Transfer } from './Exceptions'
import s from './Board.module.css'
import c from './Care.module.css'

import { StaffChoice, ClinicalSource, ActualField, type Controls, type Action } from './CareFields'
const segmentLabel: Record<string, string> = {
  MONITOR: 'Giám sát',
  DIRECT: 'Thực hiện',
  PAUSE: 'Tạm dừng',
  MONITOR_GAP: 'Thiếu giám sát',
  MACHINE_RUN: 'Chạy máy'
}
const status: Record<string, string> = {
  COMPLETED: 'Đã xong',
  INTERRUPTED: 'Đã dừng',
  SKIPPED: 'Bỏ qua',
  PLANNED: 'Dự kiến',
  IN_PROGRESS: 'Đang làm',
  PAUSED: 'Tạm dừng'
}
function Progress({ ui, a }: { ui: BoardUI; a: Active }) {
  const b = ui.board
  const steps = a.steps?.filter((step) => step.status !== 'SKIPPED') ?? []
  const done = steps.filter((step) => step.status === 'COMPLETED').length
  if (!steps.length) return null
  return (
    <details className={c.history}>
      <summary>
        Tiến độ và nhật ký · {done}/{steps.length} bước xong
      </summary>
      <ol className={c.steps}>
        {steps.map((step) => {
          const live = current(a) === step,
            due = deadline(step)
          return (
            <li key={step.id} data-live={live} data-done={!!step.end}>
              <div className={s.between}>
                <strong>
                  {step.name} · {phase[step.kind]}
                </strong>
                <small data-warn={live && !!due && ui.now >= due}>{status[step.status]}</small>
              </div>
              <p>
                {step.employee ? who(b, step.employee) : 'Chưa có người giám sát'} {device(b, step.machine)} · Kế hoạch{' '}
                {hour(step.planned)} – {hour(step.due)}
              </p>
              {step.start && (
                <div>
                  Thực tế {clock(step.start)} – {step.end ? clock(step.end) : due ? timer(due, ui.now) : '…'}
                </div>
              )}
              {step.segments.length > 0 && (
                <details>
                  <summary>Nhật ký thực hiện · {step.segments.length} đoạn</summary>
                  {step.segments.map((x, i) => (
                    <p key={i}>
                      {clock(x.start)} – {x.end ? clock(x.end) : '…'} · {segmentLabel[x.kind]}{' '}
                      {x.employeeId && who(b, x.employeeId)} {device(b, x.machineId ?? null)}
                    </p>
                  ))}
                </details>
              )}
            </li>
          )
        })}
      </ol>
    </details>
  )
}
function Unused({ ui, a, v, act }: Controls & { v: Patient }) {
  const [choice, set] = useState('')
  const b = ui.board
  const auto =
    a.source === 'AUTO_ASSIGN' &&
    b.mode === 'AUTO_ASSIGN' &&
    !b.autoResumeRequired &&
    b.employees.some((e) => a.employees.includes(e.id) && !working(e))
  return (
    <details className={c.box}>
      <summary>Chưa sử dụng giường · Trả chỗ hoặc thay người</summary>
      {auto && <button onClick={() => ui.open('replace')}>Tìm người thay trước tiếp xúc</button>}
      <Note warn>Chỉ trả chỗ khi đã kiểm tra thực tế. Nếu bệnh nhân đã tiếp xúc, hãy ghi nhận và vệ sinh.</Note>
      {!a.verified ? (
        act(
          'Xác nhận chưa sử dụng',
          'bed-segments/' + a.beds!.find((x) => x.bed === a.bed && !x.confirmed)!.id + '/verify-unused',
          {},
          { reason: true, fixed: true }
        )
      ) : (
        <>
          <label>
            Xử lý sau khi trả giường
            <select value={choice} onChange={(e) => set(e.target.value)}>
              <option value=''>Chọn cách xử lý</option>
              <option value='ABSENT'>Tạm vắng</option>
              <option value='DEFER'>Hẹn lại</option>
              <option value='CANCEL'>Rời hàng chờ</option>
            </select>
          </label>
          {act(
            'Trả giường chưa dùng',
            'visits/' + v.id + '/release-unused',
            { ...target(v), unused: true, sessionId: a.id, bedId: a.bed, action: choice },
            {
              disabled: !choice,
              reason: true,
              danger: true,
              fixed: true,
              to: '',
              summary:
                ({ ABSENT: 'Tạm vắng', DEFER: 'Hẹn lại', CANCEL: 'Rời hàng chờ' } as Record<string, string>)[choice] ??
                ''
            }
          )}
        </>
      )}
    </details>
  )
}
function Cleaning({ ui, a, act, use }: Controls & { use: BedUse }) {
  const b = ui.board,
    old = use.bed !== a.bed,
    path = 'bed-segments/' + use.id + '/'
  const last = old ? null : a.steps?.filter((x) => x.start && x.kind !== 'MACHINE_RUN').at(-1)?.employee
  const [cleaner, pick] = useState(use.cleaner ? '' : (last ?? ''))
  const [together, set] = useState(false)
  const due = cleanedAt(use),
    name = who(b, cleaner)
  const employee = (
    <StaffChoice
      ui={ui}
      label='Người thực sự vệ sinh'
      value={cleaner}
      choose={pick}
      ids={b.employees
        .filter((e) => e.id !== use.cleaner && ((e.id === last && !use.cleaner) || (working(e) && !e.busy)))
        .map((e) => e.id)}
    />
  )
  return (
    <>
      <Note warn={old || !!use.pausedAt}>
        {old
          ? 'Giường cũ sau chuyển · Chỉ giải phóng giường này'
          : a.counted
            ? 'Chỉ cộng một buổi sau khi xác nhận sạch'
            : 'Bảo lưu · Không cộng buổi'}
      </Note>
      <p>
        Tiếp xúc {clock(use.contact!)} · Rời giường {use.vacated ? clock(use.vacated) : 'chưa ghi'} · Đệm{' '}
        {use.minimum ?? b.cleanup} phút
      </p>
      {!use.vacated ? (
        <>
          <label className={s.check}>
            <input type='checkbox' checked={together} onChange={(e) => set(e.target.checked)} />
            Bắt đầu vệ sinh ngay lúc rời giường
          </label>
          {together && employee}
          {act(
            together ? 'Rời giường và bắt đầu vệ sinh' : 'Ghi nhận rời giường',
            path + 'vacate',
            together ? { startCleanup: true, employeeId: cleaner } : {},
            {
              primary: true,
              reason: together && cleaner !== last,
              disabled: together && !cleaner,
              summary: together ? name : ''
            }
          )}
        </>
      ) : !use.cleaning ? (
        <>
          {employee}
          {act(
            'Bắt đầu vệ sinh',
            path + 'start-cleanup',
            { employeeId: cleaner },
            { disabled: !cleaner, primary: true, reason: cleaner !== last, summary: name }
          )}
        </>
      ) : (
        <>
          <h3>
            {who(b, use.cleaner!)} · Từ {clock(use.cleaning)}
          </h3>
          {use.pausedAt ? (
            <Note warn>Tạm ngừng từ {clock(use.pausedAt)} · Chờ bàn giao, thời gian ngừng không tính vào vệ sinh.</Note>
          ) : (
            <>
              <div className={c.readout}>
                <strong>{due && ui.now >= due ? 'Đã đủ thời gian tối thiểu' : due && timer(due, ui.now)}</strong>
                <p>
                  Đã dọn {Math.max(0, Math.floor((ui.now - use.cleaning - use.pausedMs) / 1000))} giây · Sớm nhất{' '}
                  {due && clock(due)}
                </p>
              </div>
              {act(
                old ? 'Xác nhận sạch giường cũ' : 'Xác nhận sạch và chốt lượt',
                old ? path + 'confirm-cleanup' : 'confirm-cleanup',
                old ? {} : { reservationId: use.id },
                {
                  disabled: !due || ui.now < due,
                  primary: true,
                  summary:
                    who(b, use.cleaner!) + (old ? ' · Không cộng buổi' : a.counted ? ' · Cộng một buổi' : ' · Bảo lưu')
                }
              )}
              {act(
                'Báo gián đoạn vệ sinh',
                'incidents',
                { incident: 'CLEANER', reservationId: use.id, employeeId: use.cleaner },
                { reason: true }
              )}
            </>
          )}
          <details className={c.box} open={!!use.pausedAt}>
            <summary>Đổi người vệ sinh</summary>
            {employee}
            {act(
              'Bàn giao vệ sinh',
              path + 'reassign-cleanup',
              { employeeId: cleaner },
              { reason: true, disabled: !cleaner, summary: name }
            )}
          </details>
        </>
      )}
    </>
  )
}
function Running({ ui, act, step }: Controls & { step: Step }) {
  const [recipient, pick] = useState(''),
    [replacement, swap] = useState('')
  const { board: b, now } = ui
  const path = 'steps/' + step.id + '/',
    machine = step.kind === 'MACHINE_RUN',
    paused = step.status === 'PAUSED'
  const employeeId = step.employee ?? step.segments.filter((x) => x.kind === 'MONITOR').at(-1)?.employeeId
  const due = deadline(step)!,
    summary = step.name + ' · ' + who(b, employeeId ?? '')
  const receiver = b.employees.find((e) => e.id === recipient)
  const alternatives = b.machines.filter(
    (m) =>
      m.admin === 'ACTIVE' && m.id !== step.machine && !m.occupied && m.location === ui.bed && m.device === step.device
  )
  return (
    <>
      <section className={c.live} data-overdue={now >= due}>
        <div className={s.between}>
          <h3>
            {step.name} · {phase[step.kind]}
          </h3>
          <strong>{paused ? 'Tạm dừng' : timer(due, now)}</strong>
        </div>
        <p>
          {step.employee ? who(b, step.employee) : 'Chưa có người giám sát'}
          {step.machine && ' · ' + device(b, step.machine)}
        </p>
        <div className={c.meter} aria-hidden='true'>
          <span
            style={{
              transform:
                'scaleX(' + Math.min(1, Math.max(0, (now - step.start!) / Math.max(1, due - step.start!))) + ')'
            }}
          />
        </div>
        <div className={s.between}>
          <small>Bắt đầu {clock(step.start!)}</small>
          <small>
            Kế hoạch {hour(step.planned)} – {hour(step.due)}
          </small>
        </div>
      </section>
      {now >= due && (
        <Note warn>
          {step.acknowledged ? 'Đã thấy · Vẫn cần xử lý' : 'Đã đến hạn · Chưa kết thúc bước'}
          {!step.acknowledged &&
            act('Đã thấy', path + 'ack-overdue', { alarmId: step.id + '/' + due }, { fixed: true, summary })}
        </Note>
      )}
      {!step.employee && (
        <Note warn>
          Đang thiếu giám sát. Báo điều phối viên và người phụ trách chuyên môn. Bàn giao cho người đủ điều kiện tại
          phòng.
        </Note>
      )}
      {step.employee &&
        (paused ? (
          step.resumeApproved ? (
            act('Tiếp tục chạy máy', path + 'resume', { employeeId, pauseId: step.pauseId }, { primary: true, summary })
          ) : (
            <ClinicalSource ui={ui}>
              {(id, source) =>
                act(
                  'Xác nhận đủ điều kiện tiếp tục',
                  path + 'resume-approval',
                  { employeeId: id, pauseId: step.pauseId, source },
                  { fixed: true, primary: true, disabled: !id || !source, summary: who(b, id) }
                )
              }
            </ClinicalSource>
          )
        ) : (
          act(
            step.kind === 'CLOSEOUT' ? 'Hoàn tất tháo máy' : 'Hoàn tất bước',
            path + 'complete',
            { employeeId },
            { primary: true, summary }
          )
        ))}
      {machine &&
        !paused &&
        step.employee &&
        act('Tạm dừng máy', path + 'pause', { employeeId }, { reason: true, summary })}
      <details className={c.box} open={!step.employee}>
        <summary>Bàn giao {machine ? 'giám sát' : 'trực tiếp'}</summary>
        <p>Người giao · {who(b, employeeId ?? '')} · Chỉ hiện người đang đi làm, còn năng lực và đủ kỹ năng.</p>
        <StaffChoice ui={ui} label='Người nhận' value={recipient} choose={pick} ids={step.recipients} />
        {receiver && (
          <p>
            {receiver.name} · Đang đi làm ·{' '}
            {machine
              ? 'Giám sát ' + receiver.monitors + ' → ' + (receiver.monitors + 1) + ' / ' + receiver.monitorLimit
              : 'Đủ kỹ năng, trống lịch đến hết bước'}
          </p>
        )}
        {act(
          'Xác nhận bàn giao',
          path + 'handoff',
          { employeeId, recipientId: recipient },
          { disabled: !step.recipients.includes(recipient), reason: true, summary: summary + ' → ' + who(b, recipient) }
        )}
        {machine &&
          step.employee &&
          act(
            'Báo mất giám sát',
            'incidents',
            { incident: 'MONITOR', employeeId, stepId: step.id },
            { reason: true, danger: true, summary }
          )}
      </details>
      {machine && (
        <details className={c.box}>
          <summary>Sự cố máy · {device(b, step.machine)}</summary>
          {b.machines.some((m) => m.id === step.machine && m.admin === 'ACTIVE') &&
            act(
              'Báo hỏng và tạm dừng',
              'incidents',
              { incident: 'MACHINE', machineId: step.machine, stepId: step.id },
              { danger: true, reason: true, summary }
            )}
          {alternatives.length ? (
            <>
              <label>
                Máy cùng loại tại giường
                <SearchSelect value={replacement} onChange={(e) => swap(e.target.value)}>
                  <option value=''>Chọn máy thay</option>
                  {alternatives.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.code} · {m.name}
                    </option>
                  ))}
                </SearchSelect>
              </label>
              {act(
                'Thay máy hỏng',
                'swap-machine',
                { machineId: step.machine, replacementId: replacement, stepId: step.id },
                {
                  reason: true,
                  danger: true,
                  disabled: !replacement,
                  summary: device(b, step.machine) + ' → ' + device(b, replacement)
                }
              )}
            </>
          ) : (
            <Note warn>
              Chưa có máy phù hợp tại giường. Báo người điều phối và người phụ trách chuyên môn tại phòng.
            </Note>
          )}
        </details>
      )}
    </>
  )
}

function Treatment({ ui, a, use, v, act }: Controls & { use: BedUse; v?: Patient | undefined }) {
  const [decision, choose] = useState('')
  const b = ui.board,
    step = current(a),
    next = pending(a),
    used = !!use.contact
  const move = a.moves?.find((x) => x.kind === 'MACHINE')
  const mover = a.moves?.find((x) => x.move === move?.move && x.kind === 'STAFF_DIRECT')
  const assigned = b.employees.find((e) => e.id === next?.employee)
  const fault = a.incidents?.find((x) => x.kind === 'BED' && x.resource === ui.bed)
  return (
    <>
      {!used ? (
        <>
          <Note warn={!a.verified}>
            {a.verified ? 'Đã xác minh chưa sử dụng' : 'Chưa xác minh tiếp xúc'} · Bắt đầu bước đầu sẽ ghi tiếp xúc cùng
            lúc.
          </Note>
          {act('Ghi nhận tiếp xúc', 'bed-segments/' + use.id + '/contact')}
          {v && <Unused ui={ui} a={a} v={v} act={act} />}
        </>
      ) : (
        <p>Đã tiếp xúc lúc {clock(use.contact!)}</p>
      )}
      {(a.review || a.orderChanged) && (
        <Note warn>Kiểm tra lại chỉ định và lịch các bước chưa chạy trước khi tiếp tục.</Note>
      )}
      {move &&
        mover &&
        act(
          move.phase === 'PLANNED' ? 'Bắt đầu chuyển máy' : 'Xác nhận máy đã đến',
          'moves/' + move.move + '/' + (move.phase === 'PLANNED' ? 'start' : 'complete'),
          { employeeId: mover.resource, machineId: move.resource },
          { primary: true, summary: who(b, mover.resource) + ' · ' + device(b, move.resource) }
        )}
      {step ? (
        <Running ui={ui} a={a} act={act} step={step} />
      ) : next ? (
        <>
          <h3>
            {next.name} · {phase[next.kind]}
          </h3>
          <div className={c.readout}>
            <strong>
              {who(b, next.employee ?? '')}
              {next.machine && ' · ' + device(b, next.machine)}
            </strong>
            <p>
              Dự kiến {hour(next.planned)} – {hour(next.due)} · Còn{' '}
              {Math.max(0, Math.floor((b.shiftEnd - ui.now) / 60000))} phút trong ca
            </p>
            {assigned && !working(assigned) && (
              <Note warn>Nhân viên chưa sẵn sàng. Kiểm tra lại phân công và tình trạng đi làm.</Note>
            )}
          </div>
          {act(
            a.review ? 'Kiểm lại và bắt đầu' : next.kind === 'CLOSEOUT' ? 'Bắt đầu tháo máy' : 'Bắt đầu bước',
            'steps/' + next.id + '/start',
            { employeeId: next.employee, ...(a.review ? { revalidate: true } : {}) },
            {
              primary: true,
              disabled: !!fault || !!a.orderChanged || !next.employee || (!!move && next.machine === move.resource),
              summary: next.name + ' · ' + who(b, next.employee ?? '') + (used ? '' : ' · Ghi tiếp xúc cùng lúc')
            }
          )}
        </>
      ) : (
        act('Kết thúc điều trị', 'finish-treatment', {}, { primary: true, summary: 'Chuyển sang chờ vệ sinh' })
      )}
      {used && <Transfer ui={ui} a={a} act={act} />}
      <Amendment ui={ui} a={a} act={act} />
      {used &&
        (a.actualStart ? (
          <details className={c.box}>
            <summary>Dừng buổi điều trị</summary>
            <Note warn>Giữ lịch sử các phần đã làm. Giường chờ vệ sinh sau khi dừng.</Note>
            {['COUNT', 'PRESERVE'].map((x) => (
              <label className={s.check} key={x}>
                <input type='radio' name='outcome' checked={decision === x} onChange={() => choose(x)} />
                {x === 'COUNT' ? 'Tính một buổi sau khi vệ sinh' : 'Bảo lưu, không cộng buổi'}
              </label>
            ))}
            {act(
              'Dừng buổi',
              'interrupt',
              { decision },
              {
                disabled: !decision,
                danger: true,
                reason: true,
                summary: decision === 'COUNT' ? 'Tính một buổi' : 'Bảo lưu'
              }
            )}
          </details>
        ) : (
          act(
            'Rời giường khi chưa điều trị',
            'bed-segments/' + use.id + '/vacate',
            {},
            { reason: true, danger: true, summary: 'Bảo lưu, cần vệ sinh' }
          )
        ))}
    </>
  )
}

type Decision = { label: string; path: string; fields: object; options: NonNullable<Parameters<Action>[3]> }

function CareDecision({
  request,
  ui,
  title,
  cancel,
  commit
}: {
  request: Decision
  ui: BoardUI
  title: string
  cancel: () => void
  commit: (reason: string, effectiveAt?: number) => void
}) {
  const { label, path, options } = request
  const [why, reason] = useState(''),
    [late, setLate] = useState(false),
    [at, time] = useState('')
  const actual = late ? actualTime(at) : undefined
  const invalid = actual !== undefined && (!Number.isFinite(actual) || actual > ui.now)
  const needs = options.reason || late
  const blocked = ui.busy || ui.stale || invalid || (!!needs && !why.trim())
  const consequence =
    path === 'interrupt'
      ? 'Giữ các phần đã làm và chuyển giường sang chờ vệ sinh.'
      : path.endsWith('/handoff')
        ? 'Người nhận sẽ phụ trách phần còn lại. Giữ nguyên lịch sử người giao.'
        : label === 'Báo hỏng giường'
          ? 'Giữ giường hiện tại. Chỉ chuyển sau khi có xác nhận chuyên môn.'
          : path.endsWith('/ack-overdue')
            ? 'Chỉ ghi nhận đã thấy, công đoạn vẫn đang chạy.'
            : ''
  const accept = () => {
    if (!blocked) commit(why.trim() || label, actual)
  }
  return (
    <Confirmation
      cancel={cancel}
      accept={accept}
      blocked={blocked}
      value={{
        title: label + '?',
        message: [title, options.summary, consequence].filter(Boolean).join(' · '),
        action: label,
        cancel: 'Hủy',
        danger: !!options.danger,
        run: accept,
        details: (!options.fixed || needs) && (
          <div className={c.record}>
            {!options.fixed && (
              <label>
                <input
                  type='checkbox'
                  checked={late}
                  onChange={(e) => {
                    setLate(e.target.checked)
                    time('')
                  }}
                />
                Ghi muộn
              </label>
            )}
            {late && <ActualField label='Giờ thực tế' value={at} set={time} now={ui.now} />}
            {invalid && at && <small role='alert'>Nhập ngày giờ hợp lệ, không sau giờ hiện tại.</small>}
            {needs && (
              <label>
                Lý do · bắt buộc
                <input required value={why} maxLength={500} onChange={(e) => reason(e.target.value)} />
              </label>
            )}
          </div>
        )
      }}
    />
  )
}

export function Care({ ui, a, use, feedback }: { ui: BoardUI; a: Active; use: BedUse; feedback: ReactNode }) {
  const b = ui.board,
    v = person(b, a.visit),
    old = ui.bed !== a.bed
  const [request, review] = useState<Decision>()
  const [footer, place] = useState<HTMLDivElement | null>(null)
  const title = bedName(b, use.bed) + ' · ' + (v ? titleOf(v) : 'Giường cũ')
  const cleaning = old || a.status === 'AWAITING_CLEANUP'
  const act: Action = (label, path, fields = {}, options = {}) => {
    const button = (
      <button
        disabled={!ui.access.lead || ui.busy || ui.stale || options.disabled}
        data-danger={options.danger}
        className={options.primary ? base.primary : undefined}
        onClick={() => review({ label, path, fields, options })}
      >
        {label}
      </button>
    )
    return options.primary && footer ? createPortal(button, footer) : button
  }
  function commit(reason: string, effectiveAt?: number) {
    if (!request || !ui.access.lead || ui.busy || ui.stale) return
    const { path, fields, options, label } = request
    const visit = path.startsWith('visits/')
    review(undefined)
    void ui.send({
      path: visit ? path : 'sessions/' + a.id + '/' + path,
      data: visit
        ? fields
        : {
            visitId: a.visit,
            bedId: a.bed,
            expectedSessionVersion: a.version,
            ...fields,
            ...(effectiveAt !== undefined && !options.fixed ? { effectiveAt } : {})
          },
      keepBed: options.to ?? (path.endsWith('confirm-cleanup') ? '' : ui.bed),
      message: bedName(b, use.bed) + ' · ' + label + ' thành công',
      reason
    })
  }
  return (
    <Drawer
      title={title}
      sub={
        (cleaning ? 'Vệ sinh' : 'Thực hiện') +
        ' · Người ghi tại quầy · ' +
        (ui.user.displayName ?? ui.user.roles.map((r) => roles[r]).join(', '))
      }
      busy={ui.busy}
      close={() => ui.open()}
      feedback={feedback}
      footer={<div className={c.primary} ref={place} />}
    >
      {v && (
        <div className={s.between}>
          <strong>
            Liệu trình · {v.completed}/{v.total ?? '—'} buổi
          </strong>
          <span>Giữ lúc {clock(use.held)}</span>
        </div>
      )}
      <div className={c.workflow}>
        {cleaning ? (
          <Cleaning ui={ui} a={a} act={act} use={use} />
        ) : (
          <Treatment ui={ui} a={a} act={act} use={use} v={v} />
        )}
      </div>
      {!old && <Progress ui={ui} a={a} />}
      <Link to='/resources'>Xem nguồn lực</Link>
      {!ui.stale && request && (
        <CareDecision ui={ui} title={title} request={request} cancel={() => review(undefined)} commit={commit} />
      )}
    </Drawer>
  )
}
