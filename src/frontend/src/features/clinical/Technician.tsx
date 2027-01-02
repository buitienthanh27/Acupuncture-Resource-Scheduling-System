import { useState } from 'react'
import ChoiceBar from '../../components/ChoiceBar'
import EarlyCompletionReason from '../../components/EarlyCompletionReason'
import confirmationReference from '../../utils/confirmationReference'
import { useEditorState } from '../account/EditorMemory'
import { Confirmation } from '../Confirmation'
import { useConfirmation } from '../../hooks/useConfirmation'
import {
  can,
  issueNames,
  label,
  exactTime,
  time,
  type Action as Command,
  type Control,
  type Detail,
  type Job,
  type Step
} from './types'
import { Action, Sheet } from './Workspace'
import { duration, useClock } from '../../hooks/useClock'
import w from './Work.module.css'
import buttons from '../resources/Resources.module.css'
import s from './Clinical.module.css'
import { active, eligibleSteps, canExitWithStep } from './technicianSteps'

function title(step: Step) {
  return step.kind === 'DIRECT' ? step.method : label[step.kind] + ' · ' + step.method
}
const ready = (step: Step, now: number) => step.canStart && (step.latest == null || now <= step.latest)

function status(step: Step, now: number) {
  if (active(step)) return step.deadline !== null && now >= step.deadline ? 'Đến hạn kiểm tra' : 'Đang làm'
  if (step.status === 'PAUSED') return step.resumeApproved ? 'Đã duyệt chạy lại' : 'Chờ bác sĩ duyệt'
  if (step.status === 'COMPLETED') return (step.early ? 'Xong sớm · ' : 'Xong · ') + time(step.finished)
  if (step.status !== 'PLANNED') return 'Đã dừng'
  if (step.latest != null && now > step.latest) return 'Hết khoảng chèn'
  if (!step.canStart) return 'Chờ bước trước'
  return step.earliest && step.earliest > now ? 'Đệm ' + duration(step.earliest - now) : 'Sẵn sàng'
}

function TimerCard({ step, now }: { step: Step; now: number }) {
  const remaining = (step.deadline ?? now) - now
  return (
    <div className={w.timer} data-machine={step.kind === 'MACHINE_RUN'} data-due={remaining <= 0}>
      <h3>
        {step.kind === 'DIRECT' ? 'Trực tiếp · ' : ''}
        {title(step)}
      </h3>
      <strong role='timer' aria-label={title(step)}>
        {remaining < 0 ? '+' : ''}
        {duration(Math.abs(remaining))}
      </strong>
      <span>{remaining <= 0 ? 'Đến hạn · Kiểm tra thực tế' : 'Còn lại'}</span>
      <progress
        aria-label={'Tiến độ ' + title(step)}
        max={step.minutes * 60000}
        value={Math.max(0, step.minutes * 60000 - remaining)}
      />
      <small>
        Từ {time(step.started)} · Dự kiến {step.minutes} phút
      </small>
    </div>
  )
}

const situations = Object.entries(issueNames).map(([id, label]) => ({ id, label }))
function Exceptions({
  data,
  job,
  control,
  steps,
  close
}: {
  data: Detail
  job: Job
  control: Control
  steps: Step[]
  close: () => void
}) {
  const { ask, modal } = useConfirmation(
    control.busy,
    [data.visitId, data.sessionVersion, data.configVersion].join(':')
  )
  const key = 'report-' + data.visitId
  const [reason, note, restored] = useEditorState(key + '-text', '')
  const [category, choose] = useEditorState(key + '-kind', 'DEVICE')
  const [error, fail] = useState(false)
  const [id, select] = useEditorState(key + '-step', steps.find(active)?.id ?? steps[0]?.id ?? '')
  const run = steps.find((p) => active(p) && p.kind === 'MACHINE_RUN')
  const selected = steps.find((x) => x.id === id)
  const { sessionVersion, visitId } = data
  const duplicate = data.issues?.some((i) => i.category === category && i.stepId === id && !i.ackAt)
  async function save(action: string, stepId: string) {
    const report = action === 'REPORT_ISSUE'
    fail(false)
    if (
      await control.send(
        data,
        { action, sessionVersion, visitId, stepId, ...(report ? { category, reason: reason.trim() } : {}) },
        report ? 'Đã gửi Điều phối.' : 'Đã ghi nhận tạm dừng.'
      )
    )
      close()
    else fail(true)
  }
  const leave = () =>
    reason.trim()
      ? ask({
          title: 'Bỏ nội dung báo cáo?',
          message: 'Điều phối chưa nhận được thông tin này.',
          action: 'Bỏ thay đổi',
          danger: true,
          run: close
        })
      : close()
  const report = can(data, 'REPORT_ISSUE')
  return (
    <Sheet
      title='Thêm thao tác'
      busy={control.busy}
      dismiss={leave}
      footer={
        report && (
          <Action
            className={w.sendIssue}
            busy={control.busy}
            disabled={!selected || !reason.trim() || duplicate}
            onClick={() => void save('REPORT_ISSUE', id)}
          >
            Gửi Điều phối
          </Action>
        )
      }
    >
      <strong>
        {job.patientName} · {job.patientCode} · {data.bedCode}
      </strong>
      {data.canRecordContact && can(data, 'BED_CONTACT') && (
        <button
          disabled={control.busy || !!reason.trim()}
          onClick={() =>
            ask({
              title: 'Người bệnh đã dùng giường ' + data.bedCode + '?',
              message:
                job.patientName +
                ' · ' +
                job.patientCode +
                '. Nếu dừng trước thủ thuật, giường vẫn phải vệ sinh. Chưa tính suất điều trị.',
              action: 'Ghi đã dùng giường',
              run: async () => {
                if (
                  await control.send(
                    data,
                    { action: 'BED_CONTACT', visitId, sessionVersion },
                    'Đã ghi nhận dùng giường.'
                  )
                )
                  close()
                else fail(true)
              }
            })
          }
        >
          Đã dùng giường trước thủ thuật
        </button>
      )}
      {run && can(data, 'PAUSE_STEP') && (
        <button
          disabled={control.busy}
          onClick={() =>
            ask({
              title: 'Tạm dừng ' + run.method + '?',
              message:
                'Giữ giường và máy. Cần bác sĩ duyệt trước khi tiếp tục.' +
                (reason.trim() ? ' Nội dung chưa gửi sẽ bị bỏ.' : ''),
              action: 'Tạm dừng',
              run: () => void save('PAUSE_STEP', run.id)
            })
          }
        >
          Dừng máy
        </button>
      )}
      {report && (
        <fieldset className={s.fields + ' ' + w.reportIssue} disabled={control.busy}>
          {steps.length === 1 && selected ? (
            <p>
              <strong>Công đoạn</strong> · {title(selected)}
            </p>
          ) : (
            <label>
              Công đoạn
              <select value={id} onChange={(e) => select(e.target.value)}>
                {!selected && <option value=''>Chọn lại công đoạn</option>}
                {steps.map((x) => (
                  <option value={x.id} key={x.id}>
                    {title(x)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <ChoiceBar
            label='Tình huống'
            layout='situation'
            items={situations}
            value={category}
            choose={choose}
            busy={control.busy}
          />
          <label>
            Nội dung báo cáo
            <textarea
              value={reason}
              onChange={(e) => note(e.target.value)}
              maxLength={300}
              placeholder='Mô tả ngắn việc cần xử lý'
            />
          </label>
          {duplicate ? (
            <p role='status'>Đã gửi tình huống này. Đang chờ Điều phối nhận.</p>
          ) : (
            <small>Gửi báo cáo giữ nguyên người làm, đồng hồ và giường.</small>
          )}
        </fieldset>
      )}
      {restored && <p className={s.info}>Đã khôi phục nội dung. Kiểm tra tình trạng gửi trước khi báo lại.</p>}
      {error && <p role='alert'>Chưa xác nhận được thao tác. Kiểm tra kết nối và trạng thái công đoạn.</p>}
      {modal}
    </Sheet>
  )
}

// Keep the initial choice bound to the same visit even if another workstation updates it.
export function TechnicianExit({
  original,
  referenceKey,
  data,
  patientCode,
  stale,
  busy,
  cancel,
  refresh,
  logout,
  confirm
}: {
  original: Detail
  referenceKey: string
  data: Detail | undefined
  patientCode: string | undefined
  stale: boolean
  busy: boolean
  cancel: () => void
  refresh: () => void
  logout: () => void
  confirm: (source: Detail, command: Command) => void
}) {
  const [stepId, choose] = useState(() => {
    const available = eligibleSteps(original)
    return available.length === 1 ? available[0]!.id : ''
  })
  const [reason, note] = useState('')
  const [explain, showReason] = useState(false)
  const now = useClock(data?.now ?? original.now)
  const available =
    data &&
    data.visitId === original.visitId &&
    data.epoch === original.epoch &&
    data.configVersion === original.configVersion &&
    data.sessionVersion === original.sessionVersion &&
    data.visitVersion === original.visitVersion &&
    canExitWithStep(data)
      ? eligibleSteps(data)
      : []
  const step = available.find((x) => x.id === stepId)
  const invalid = stale || !available.length || (!!stepId && !step) || (!stepId && available.length === 1)
  const early = step?.deadline != null && now < step.deadline
  const submit = () => {
    if (!data || !step || busy || invalid || (early && !reason.trim())) return
    confirm(data, {
      action: 'COMPLETE_STEP',
      visitId: data.visitId,
      sessionVersion: data.sessionVersion,
      stepId: step.id,
      ...(early ? { earlyReason: reason.trim() } : {})
    })
  }
  return (
    <Confirmation
      blocked={busy}
      cancel={() => {
        if (!busy) cancel()
      }}
      accept={logout}
      value={{
        title: 'Đăng xuất?',
        compact: true,
        message: 'Chỉ đăng xuất sẽ giữ nguyên công việc đang chạy.',
        action: 'Chỉ đăng xuất',
        cancel: 'Ở lại',
        run: logout,
        details: (
          <fieldset className={w.exitChoice} disabled={busy}>
            {invalid ? (
              <>
                <p role='alert'>Công đoạn hoặc phân công đã thay đổi.</p>
                <button
                  type='button'
                  onClick={() => {
                    cancel()
                    refresh()
                  }}
                >
                  Xem dữ liệu mới
                </button>
              </>
            ) : (
              <>
                <strong>{[patientCode, data?.bedCode].filter(Boolean).join(' · ')}</strong>
                {available.length > 1 ? (
                  <label>
                    Công đoạn đã hoàn tất
                    <select
                      value={stepId}
                      onChange={(e) => {
                        choose(e.target.value)
                        note('')
                        showReason(false)
                      }}
                    >
                      <option value=''>Chọn công đoạn</option>
                      {available.map((x) => (
                        <option key={x.id} value={x.id}>
                          {title(x)}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  step && <span>{title(step)}</span>
                )}
                {step && <small>{confirmationReference(referenceKey)}</small>}
                {step && early && explain && (
                  <EarlyCompletionReason kind={step.kind} value={reason} onValue={note} focus />
                )}
              </>
            )}
            {!invalid && early && !explain ? (
              <button type='button' onClick={() => showReason(true)}>
                Hoàn tất sớm và đăng xuất…
              </button>
            ) : (
              <button type='button' disabled={invalid || !step || (early && !reason.trim())} onClick={submit}>
                Xác nhận và đăng xuất
              </button>
            )}
          </fieldset>
        )
      }}
    />
  )
}

export function Technician({ data, job, control }: { data: Detail; job: Job; control: Control }) {
  const scope = [data.visitId, data.sessionVersion, data.configVersion, data.epoch].join('/')
  const [early, review] = useState<(Step & { scope: string }) | null>(null)
  const [reason, note] = useState(''),
    [error, fail] = useState(false)
  const { ask, modal } = useConfirmation(
    control.busy,
    [data.visitId, data.sessionVersion, data.configVersion].join('/')
  )
  const [show, open] = useEditorState('report-open-' + data.visitId, false)
  const now = useClock(data.now)
  const { visitId, sessionVersion, steps = [], cleanAfter } = data
  const pending = steps
    .filter((x) => ['IN_PROGRESS', 'PLANNED', 'PAUSED'].includes(x.status))
    .sort((a, b) => a.planned - b.planned)
  const live = pending.filter(active).sort((a, b) => Number(b.canFinish) - Number(a.canFinish))
  const paused = pending.find((x) => x.status === 'PAUSED')
  const next = pending.find((x) => x.status === 'PLANNED' && ready(x, now))
  const run = live.find((x) => x.kind === 'MACHINE_RUN')
  const direct =
    run &&
    pending.find(
      (x) =>
        x.kind === 'DIRECT' &&
        x.status === 'PLANNED' &&
        x.planned >= run.planned &&
        x.planned + x.minutes * 60000 <= run.planned + run.minutes * 60000
    )
  const current =
    early &&
    early.scope === scope &&
    can(data, 'COMPLETE_STEP') &&
    live.find((x) => x.id === early.id && x.canFinish && x.started === early.started)
  const ahead = current && current.deadline !== null && now < current.deadline
  function close() {
    review(null)
    note('')
    fail(false)
  }
  const dismiss = () =>
    reason.trim()
      ? ask({
          title: 'Bỏ lý do hoàn tất sớm?',
          message: 'Công đoạn vẫn đang chạy.',
          action: 'Bỏ thay đổi',
          danger: true,
          run: close
        })
      : close()
  const cleaning = data.sessionStatus === 'AWAITING_CLEANUP' && data.assignedCleanup !== false
  const completed = steps.filter((x) => x.status === 'COMPLETED').length
  const cleanupWait = cleaning && !cleanAfter && data.cleanupReadyAt ? Math.max(0, data.cleanupReadyAt - now) : 0
  const wait = cleanAfter ? Math.max(0, cleanAfter - now) : cleanupWait
  const readyAt = cleanAfter ?? data.cleanupReadyAt
  const mayClean = can(data, cleanAfter ? 'CLEAN' : 'VACATE')
  const menu =
    !cleaning &&
    pending.length > 0 &&
    ((data.canRecordContact && can(data, 'BED_CONTACT')) ||
      can(data, 'REPORT_ISSUE') ||
      (run && can(data, 'PAUSE_STEP')))
  function submit(action: string, message: string, step?: Step) {
    void control.send(
      data,
      {
        action,
        visitId,
        sessionVersion,
        ...(step ? { stepId: step.id } : {}),
        ...(action === 'START_STEP' && step?.recheck ? { recheck: true } : {}),
        ...(action === 'RESUME_STEP' ? { pauseId: step?.pauseId } : {})
      },
      message
    )
  }
  return (
    <>
      <div className={s.body + ' ' + w.taskBody}>
        {data.sessionStatus === 'RESERVED' && data.bedContact != null && (
          <p className={s.info}>
            Đã dùng {data.bedCode} lúc {time(data.bedContact)} · Chưa bắt đầu điều trị
          </p>
        )}
        {can(data, 'CLEAN') &&
          data.priorCleanups?.map(({ reservationId, bedCode, cleanAfter }) => (
            <div className={w.nextTask} key={reservationId}>
              <strong>Vệ sinh giường cũ · {bedCode}</strong>
              <p>
                Đã chuyển sang {data.bedCode} · Xác nhận sạch từ {time(cleanAfter)}
              </p>
              <Action
                busy={control.busy}
                disabled={!bedCode || now < cleanAfter}
                onClick={() =>
                  ask({
                    title: 'Giường ' + bedCode + ' đã sạch?',
                    message: 'Trả giường cũ để sử dụng lại. Lượt ' + job.patientCode + ' vẫn ở ' + data.bedCode + '.',
                    action: 'Trả giường cũ',
                    run: () =>
                      void control.send(
                        data,
                        { action: 'CLEAN_OLD', visitId, sessionVersion, reservationId },
                        'Đã trả giường ' + bedCode + '.'
                      )
                  })
                }
              >
                Xác nhận sạch {bedCode}
                {now < cleanAfter && ' · ' + duration(cleanAfter - now)}
              </Action>
            </div>
          ))}
        {data.categoryNotice && (
          <p className={s.info}>
            {data.categoryNotice.status === 'DUE'
              ? 'Có nhắc rà nhóm bệnh cho bác sĩ phụ trách.'
              : 'Bác sĩ cần đối chiếu mốc nhóm bệnh.'}
          </p>
        )}
        {cleaning && (
          <section className={w.turnover}>
            <h2>
              {cleanAfter ? 'Vệ sinh giường' : 'Chờ trả giường'} · {data.bedCode}
            </h2>
            {wait > 0 && (
              <time role='timer' aria-label={cleanAfter ? 'Chờ xác nhận sạch' : 'Chờ bắt đầu vệ sinh'}>
                {duration(wait)}
              </time>
            )}
            {readyAt && wait > 0 ? (
              <p>
                {cleanAfter ? 'Xác nhận từ ' : 'Có thể vệ sinh sau '}
                {exactTime(readyAt)}
              </p>
            ) : (
              <p>
                {cleanAfter
                  ? 'Kiểm tra giường trước khi xác nhận.'
                  : 'Chờ người bệnh rời giường trước khi bắt đầu vệ sinh.'}
              </p>
            )}
          </section>
        )}
        <div className={w.tasks}>
          {live.map((step) => (
            <TimerCard key={step.id} step={step} now={now} />
          ))}
          {paused && (
            <p className={s.warning}>
              {paused.method} đã tạm dừng · {status(paused, now)}
            </p>
          )}
          {next && (
            <div className={w.nextTask}>
              <small>{status(next, now)}</small>
              <h2>{title(next)}</h2>
              <p>
                Dự kiến {next.minutes} phút{next.latest ? ' · Bắt đầu trước ' + time(next.latest) : ''}
              </p>
            </div>
          )}
        </div>
        {run && direct && (
          <p className={s.info}>
            {ready(direct, now)
              ? 'Tiếp tục giám sát ' + run.method + ' khi làm ' + direct.method + '.'
              : 'Chưa thể chèn ' + direct.method + '. Kiểm tra lại sau khi thu máy.'}
          </p>
        )}
        {data.awaitingPlan ? (
          <p className={s.info}>
            {live.length ? 'Hoàn tất bước đang làm trước khi phân lại.' : 'Chờ Điều phối phân phần còn lại.'}
          </p>
        ) : cleaning || data.priorCleanups?.length ? null : data.guiding ? (
          <p className={s.info}>Chờ hoàn tất hướng dẫn trước khi bắt đầu công đoạn tiếp theo.</p>
        ) : !pending.length || (!next && !live.length && !paused) ? (
          <p className={s.info}>Chờ công đoạn trước hoặc kiểm tra lại phân công.</p>
        ) : null}
        <details className={w.history} key={cleaning ? 'cleanup' : 'work'}>
          <summary>
            {cleaning ? 'Công đoạn đã xong' : 'Tiến độ'} · {completed}/{steps.length}
            {!cleaning && steps.length > 0 && (
              <progress
                className={w.stepProgress}
                aria-label='Công đoạn đã hoàn tất'
                max={steps.length}
                value={completed}
              />
            )}
          </summary>
          <ol className={w.progress}>
            {steps
              .toSorted((a, b) => a.planned - b.planned)
              .map((step) => (
                <li key={step.id} data-active={active(step) || step === next} data-done={step.status === 'COMPLETED'}>
                  <span>{title(step)}</span>
                  <small>{status(step, now)}</small>
                </li>
              ))}
          </ol>
        </details>
        {data.issues?.map((i) => (
          <p key={i.id} className={s.info}>
            {issueNames[i.category]} · {i.ackAt ? 'Điều phối đã nhận lúc ' + time(i.ackAt) : 'Đã gửi lúc ' + time(i.at)}
          </p>
        ))}
      </div>
      <div className={w.actionBar} aria-label={'Thao tác cho ' + job.patientCode}>
        {cleaning ? (
          <div className={w.cleanup}>
            {!mayClean ? (
              <small>Chưa có quyền xác nhận bước này.</small>
            ) : cleanAfter && wait > 0 ? (
              <small>Chỉ xác nhận khi giường đã sạch.</small>
            ) : null}
            <Action
              busy={control.busy}
              disabled={wait > 0 || !mayClean}
              onClick={() =>
                submit(
                  cleanAfter ? 'CLEAN' : 'VACATE',
                  cleanAfter ? 'Đã xác nhận sạch.' : 'Đã ghi nhận bắt đầu vệ sinh.'
                )
              }
            >
              {cleanAfter ? 'Xác nhận sạch' : 'Đã rời giường · Bắt đầu vệ sinh'}
            </Action>
          </div>
        ) : (
          <>
            {paused?.resumeApproved && can(data, 'RESUME_STEP') && (
              <Action busy={control.busy} onClick={() => submit('RESUME_STEP', 'Đã ghi nhận chạy lại máy.', paused)}>
                Chạy lại máy
              </Action>
            )}
            {next && can(data, 'START_STEP') && (
              <Action
                busy={control.busy}
                aria-label={next.recheck ? 'Kiểm lại và bắt đầu ' + title(next) : 'Bắt đầu ' + label[next.kind]}
                disabled={!!next.earliest && now < next.earliest}
                onClick={() => submit('START_STEP', 'Đã ghi nhận bắt đầu.', next)}
              >
                {next.recheck ? 'Kiểm lại và bắt đầu' : 'Bắt đầu'} {title(next)}
                {next.earliest && now < next.earliest ? ' · ' + duration(next.earliest - now) : ''}
              </Action>
            )}
            {can(data, 'COMPLETE_STEP') &&
              live.map((x, i) => (
                <button
                  key={x.id}
                  disabled={control.busy || !x.canFinish}
                  className={!x.canFinish ? w.blocked : !next && !i ? buttons.primary : ''}
                  aria-label={'Hoàn tất ' + label[x.kind]}
                  onClick={() => {
                    if (x.deadline !== null && now < x.deadline) review({ ...x, scope })
                    else submit('COMPLETE_STEP', 'Đã hoàn tất bước.', x)
                  }}
                >
                  {x.canFinish
                    ? 'Hoàn tất ' + title(x)
                    : 'Chờ hoàn tất ' +
                      (live.find((p) => p.kind === 'DIRECT')?.method ?? 'thủ thuật trực tiếp') +
                      ' để kết thúc máy'}
                </button>
              ))}
            {menu && (
              <button
                className={w.more}
                aria-label='Thêm thao tác'
                title='Thêm thao tác'
                disabled={control.busy}
                onClick={() => open(true)}
              >
                <svg aria-hidden='true' width='22' height='22' viewBox='0 0 22 22' fill='currentColor'>
                  {[4, 11, 18].map((x) => (
                    <circle key={x} cx={x} cy='11' r='1.8' />
                  ))}
                </svg>
              </button>
            )}
          </>
        )}
      </div>
      {early && (
        <Sheet
          title={current && !ahead ? 'Xác nhận hoàn tất' : 'Hoàn tất trước giờ dự kiến?'}
          busy={control.busy}
          dismiss={dismiss}
        >
          <strong>
            {job.patientCode} · {data.bedCode} · {title(early)}
          </strong>
          {current ? (
            <fieldset className={s.fields} disabled={control.busy}>
              <p>
                Đã làm từ {time(current.started)} · Dự kiến {current.minutes} phút. Chỉ xác nhận khi đã hoàn tất thực
                tế.
              </p>
              {ahead && <EarlyCompletionReason kind={current.kind} value={reason} onValue={note} />}
              <Action
                busy={control.busy}
                disabled={!!ahead && !reason.trim()}
                onClick={async () => {
                  if (
                    await control.send(
                      data,
                      {
                        action: 'COMPLETE_STEP',
                        visitId,
                        sessionVersion,
                        stepId: current.id,
                        ...(ahead ? { earlyReason: reason.trim() } : {})
                      },
                      'Đã ghi nhận giờ hoàn tất thực tế.'
                    )
                  )
                    close()
                  else fail(true)
                }}
              >
                Xác nhận hoàn tất
              </Action>
              {error && <p role='alert'>Chưa xác nhận được. Đối chiếu công đoạn và phân công trước khi thử lại.</p>}
            </fieldset>
          ) : (
            <p role='alert'>Công đoạn đã thay đổi. Hãy kiểm tra lại phân công.</p>
          )}
        </Sheet>
      )}
      {modal}
      {show && menu && <Exceptions data={data} job={job} control={control} steps={pending} close={() => open(false)} />}
    </>
  )
}
