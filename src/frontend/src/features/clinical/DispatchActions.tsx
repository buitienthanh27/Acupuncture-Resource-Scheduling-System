import LoadingSkeleton from '../../components/LoadingSkeleton'
import SearchSelect from '../../components/SearchSelect'
import { unavailableChoices } from './dispatchLabels'
import { useEffect, useState } from 'react'
import { useEditorState } from '../account/EditorMemory'
import { useConfirmation } from '../../hooks/useConfirmation'
import type { Ask } from '../Confirmation'
import { ApiError } from '../resources/api'
import { Action, Sheet } from './Workspace'
import {
  can,
  label,
  time,
  type Board,
  type Control,
  type ManualChoice,
  type ManualPreview,
  type Plan,
  type Preview
} from './types'
import s from './Clinical.module.css'
import w from './DispatchActions.module.css'

type Props = { data: Board; control: Control }
export function DispatchMode({ data, control, plan }: { plan: Plan } & Props) {
  const { ask, modal } = useConfirmation(
    control.busy,
    [plan.revision, plan.mode, plan.autoPaused, data.mayChangeMode, data.mayResumeAuto].join(':')
  )
  const auto = plan.mode === 'AUTO_ASSIGN'
  const pause = auto && plan.autoPaused
  function change(resume = false) {
    const mode = auto ? 'RECOMMEND_ONLY' : 'AUTO_ASSIGN'
    ask({
      title: resume ? 'Tiếp tục tự động sau sự cố?' : auto ? 'Chuyển sang Gợi ý?' : 'Bật phân công tự động?',
      message: resume
        ? 'Xác nhận đã đối chiếu giường, máy và người đang làm. Máy chủ sẽ kiểm lại hàng chờ trước khi phân.'
        : auto
          ? 'Áp dụng cho toàn phòng khám. Phân công đã ghi vẫn giữ nguyên. Các lượt mới sẽ chờ duyệt.'
          : plan.autoPaused
            ? 'Áp dụng cho toàn phòng khám. Sau sự cố vẫn cần người có quyền xác nhận tiếp tục.'
            : 'Máy chủ sẽ tự phân các lượt đủ điều kiện cho toàn phòng khám, kể cả khi đóng trình duyệt. Nhân viên vẫn xác nhận bắt đầu từng công đoạn.',
      action: resume ? 'Xác nhận tiếp tục' : auto ? 'Chuyển sang Gợi ý' : 'Bật tự động',
      run: () =>
        void control.send(
          data,
          resume
            ? { action: 'RESUME_AUTO', revision: plan.revision }
            : { action: 'DISPATCH_MODE', mode, revision: plan.revision },
          resume ? 'Đã cho phép tiếp tục tự động.' : auto ? 'Đã chuyển sang Gợi ý.' : 'Đã chuyển sang Tự động.'
        )
    })
  }
  return (
    <>
      {data.mayChangeMode ? (
        <div role='group' aria-label='Chế độ phân công' className={w.mode}>
          <button aria-pressed={!auto} disabled={!auto || control.busy} onClick={() => change()}>
            Gợi ý
          </button>
          <button aria-pressed={auto} disabled={auto || control.busy} onClick={() => change()}>
            Tự động
          </button>
        </div>
      ) : (
        <strong className={w.readonly} aria-label='Chế độ phân công'>
          {auto ? 'Tự động' : 'Gợi ý'}
        </strong>
      )}
      {pause &&
        (data.mayResumeAuto ? (
          <button className={w.resume} data-action='resume' disabled={control.busy} onClick={() => change(true)}>
            Tiếp tục sau sự cố
          </button>
        ) : (
          <strong className={w.resume}>Tạm ngưng · Chờ xác nhận</strong>
        ))}
      {modal}
    </>
  )
}

const errors: Record<string, string> = {
  PRIORITY_CONFLICT: 'Có lượt đến trước đủ điều kiện. Phân lượt đó trước, rồi tính lại.',
  UNPROVEN_PRIORITY: 'Chưa xác minh được thứ tự phục vụ. Vui lòng tính lại.',
  NOT_ELIGIBLE: 'Kiểm tra đo huyết áp, hướng dẫn và chỉ định của lượt này.',
  RESOURCE_CONFLICT: 'Chưa xếp được với lựa chọn này. Kiểm tra giường, máy, năng lực và giờ làm.',
  STALE_REVISION: 'Lịch đã thay đổi. Cập nhật bảng trước khi phân.',
  FORBIDDEN: 'Bạn không còn quyền phân giường.'
}
type Selection = { choice: ManualChoice; revision: string }
type Calculation = { selection: Selection; value?: ManualPreview; error?: string }

function useManualPreview(selection: Selection, enabled: boolean, preview: Preview) {
  const [result, store] = useState<Calculation>()
  useEffect(() => {
    if (!enabled) return
    const cancel = new AbortController()
    const timer = setTimeout(() => {
      void preview(selection.revision, selection.choice, cancel.signal)
        .then((value) => {
          if (value.plan.visit !== selection.choice.visit || value.plan.bed !== selection.choice.bed)
            throw new Error('Manual preview mismatch')
          if (!cancel.signal.aborted) store({ selection, value })
        })
        .catch((e) => {
          if (!cancel.signal.aborted)
            store({
              selection,
              error: (e instanceof ApiError && errors[e.code]) || 'Chưa tính được lịch. Kiểm tra kết nối và thử lại.'
            })
        })
    }, 140)
    return () => {
      clearTimeout(timer)
      cancel.abort()
    }
  }, [selection, enabled, preview])
  return enabled && result?.selection === selection ? result : null
}

export function ManualAssignment({
  data,
  control,
  visit,
  caption,
  preview,
  close,
  draft
}: Props & {
  visit: string
  caption: string
  preview: Preview
  close: () => void
  draft: (dirty: boolean) => void
}) {
  const { plan } = data
  const option = plan?.options.find((o) => o.visit === visit)
  const patient = data.visits.find((v) => v.visitId === visit)
  const staff = data.technicians.filter((t) => !option?.doctor || data.doctors.some((d) => d.id === t.id))
  const beds = data.beds
    .filter((b) => b.admin === 'ACTIVE' && b.state === 'READY')
    .sort((a, b) => a.zone.localeCompare(b.zone, 'vi') || a.code.localeCompare(b.code, 'vi', { numeric: true }))
  const [selection, set, restored] = useEditorState<Selection>('dispatch-choice-' + visit, {
    revision: plan?.revision ?? '',
    choice: {
      visit,
      bed: plan?.immediate.find((p) => p.visit === visit)?.bed ?? '',
      employee: null,
      monitor: null,
      machine: null,
      mover: null,
      closer: null
    }
  })
  const [reason, describe] = useEditorState('dispatch-reason-' + visit, '')
  const [dirty, mark] = useEditorState('dispatch-edited-' + visit, false)
  const [recovered, review] = useState(restored)
  const [failed, fail] = useState(false)
  const { choice } = selection
  const { ask, modal } = useConfirmation(
    control.busy,
    [plan?.revision, plan?.proposal, can(data, 'ALLOCATE')].join(':')
  )
  const stale = selection.revision !== plan?.revision
  const bed = beds.find((x) => x.id === choice.bed)
  const machines = data.machines.filter((m) => option?.machines.includes(m.id))
  const missing = !!option?.machineRequired && !machines.length
  const invalid = option && unavailableChoices(choice, option, data.technicians, staff, machines)
  const enabled =
    !recovered && !!bed && !!option && !missing && !stale && !invalid && !!patient && can(data, 'ALLOCATE')
  const result = useManualPreview(selection, enabled, preview)
  const proposal = result?.value
  const participant = (id: string) => data.staff.find((t) => t.id === id)?.name ?? 'Cần đối chiếu nhân viên'
  function change(changes: Partial<ManualChoice>) {
    mark(true)
    draft(true)
    fail(false)
    review(false)
    set({ choice: { ...choice, ...changes }, revision: plan?.revision ?? '' })
  }
  function leave() {
    draft(false)
    close()
  }
  function dismiss() {
    if (!dirty) return leave()
    ask({
      title: 'Bỏ phân công đang chọn?',
      message: 'Các lựa chọn và lý do chưa được lưu.',
      action: 'Bỏ thay đổi',
      danger: true,
      cancel: 'Tiếp tục nhập',
      run: leave
    })
  }
  const steps = proposal && (
    <ol className={w.steps}>
      {proposal.plan.parts.map((p, i) => (
        <li key={i}>
          <strong>
            {patient?.itemNames[p.item]} · {label[p.kind]}
          </strong>
          <div>
            {time(p.start)} – {time(p.end)} · {participant(p.employee)}{' '}
            {data.machines.find((m) => m.id === p.equipment)?.code}
          </div>
        </li>
      ))}
    </ol>
  )
  function confirm(reviewPlan: Ask) {
    if (!proposal || !bed || !reason.trim() || !enabled) return
    reviewPlan({
      title: 'Phân thủ công một lượt?',
      message: caption + ' · ' + bed.zone + ' / ' + bed.code,
      details: steps,
      action: 'Xác nhận phân công',
      run: () =>
        void (async () => {
          const ok = await control.send(
            data,
            {
              action: 'MANUAL',
              revision: selection.revision,
              choice,
              proposal: proposal.proposal,
              reason: reason.trim()
            },
            'Đã phân thủ công. Chờ nhân viên bắt đầu.'
          )
          if (ok) leave()
          else fail(true)
        })()
    })
  }
  function person(key: 'employee' | 'monitor' | 'closer' | 'mover', title: string) {
    return (
      <label>
        {title}
        <SearchSelect value={choice[key] ?? ''} onChange={(e) => change({ [key]: e.target.value || null })}>
          <option value=''>Chọn người phù hợp theo lịch</option>
          {(key === 'employee' ? staff : data.technicians).map((t) => (
            <option key={t.id} value={t.id} data-search={t.code}>
              {t.name}
            </option>
          ))}
        </SearchSelect>
      </label>
    )
  }
  return (
    <Sheet title='Phân thủ công' dismiss={dismiss} busy={control.busy}>
      <div className={w.patient}>
        <strong>{caption}</strong>
        <small>{patient?.methods.join(' · ')}</small>
      </div>
      {!option || !patient || !can(data, 'ALLOCATE') ? (
        <p role='alert' className={s.warning}>
          Lượt không còn chờ phân hoặc quyền đã thay đổi. Kiểm tra lại bảng.
        </p>
      ) : (
        <>
          <fieldset disabled={control.busy} className={w.fields}>
            <label>
              Phòng và giường
              <SearchSelect value={bed?.id ?? ''} onChange={(e) => change({ bed: e.target.value, machine: null })}>
                <option value=''>{beds.length ? 'Chọn giường trống' : 'Chưa có giường trống'}</option>
                {beds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.zone} / {b.code}
                  </option>
                ))}
              </SearchSelect>
            </label>
            {person('employee', option.doctor ? 'Bác sĩ trực tiếp' : 'Người thực hiện')}
            {option.machineRequired && !missing && (
              <label>
                Máy điều trị
                <SearchSelect
                  value={choice.machine ?? ''}
                  onChange={(e) => change({ machine: e.target.value || null, mover: null })}
                >
                  <option value=''>Chọn máy phù hợp theo lịch</option>
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.code} · {m.name}
                    </option>
                  ))}
                </SearchSelect>
              </label>
            )}
            {(option.monitor || option.closer || option.machineRequired) && (
              <details>
                <summary>Phân người theo công đoạn</summary>
                {option.monitor && person('monitor', 'Giám sát máy')}
                {option.closer && person('closer', 'Thu máy')}
                {option.machineRequired && person('mover', 'Di chuyển máy nếu cần')}
              </details>
            )}
          </fieldset>
          <div aria-live='polite' className={w.preview}>
            {invalid ? (
              <>
                <p role='alert'>Nhân viên hoặc máy đã chọn không còn phù hợp.</p>
                <button disabled={control.busy} onClick={() => change(invalid)}>
                  Bỏ lựa chọn không hợp lệ
                </button>
              </>
            ) : recovered || stale || failed ? (
              <>
                <p>
                  {recovered ? 'Đã khôi phục nháp.' : stale ? 'Lịch đã thay đổi.' : 'Chưa xác nhận được kết quả.'} Kiểm
                  tra lại trước khi phân.
                </p>
                <button
                  onClick={() => {
                    control.refresh()
                    change({})
                  }}
                  disabled={control.busy}
                >
                  Tính lại
                </button>
              </>
            ) : missing ? (
              'Thiếu máy phù hợp đang hoạt động.'
            ) : !bed ? (
              'Chọn giường để kiểm tra lịch.'
            ) : !result ? (
              <LoadingSkeleton variant='compact' label='Đang kiểm tra lịch…' />
            ) : result.error ? (
              <>
                <p>{result.error}</p>
                <button onClick={() => change({})}>Thử lại</button>
              </>
            ) : (
              proposal && (
                <>
                  <strong>Dự kiến trả giường lúc {time(proposal.plan.release)}</strong>
                  {steps}
                </>
              )
            )}
          </div>
          <label>
            Lý do phân thủ công
            <textarea
              required
              maxLength={500}
              rows={2}
              disabled={control.busy}
              value={reason}
              onChange={(e) => {
                describe(e.target.value)
                draft(true)
                mark(true)
              }}
            />
          </label>
          <ReviewPlan
            key={JSON.stringify([plan?.revision, proposal?.proposal, enabled, patient?.version, data.epoch])}
            disabled={!proposal || failed || !reason.trim()}
            busy={control.busy}
            confirm={confirm}
          />
        </>
      )}
      {modal}
    </Sheet>
  )
}

// Expire just the confirmation when the plan changes. Keep the operator's choices and reason for review.
function ReviewPlan({ disabled, busy, confirm }: { disabled: boolean; busy: boolean; confirm: (ask: Ask) => void }) {
  const { ask, modal } = useConfirmation(busy)
  return (
    <>
      <Action className={w.submit} disabled={disabled} busy={busy} onClick={() => confirm(ask)}>
        Xem lại phân công
      </Action>
      {modal}
    </>
  )
}
