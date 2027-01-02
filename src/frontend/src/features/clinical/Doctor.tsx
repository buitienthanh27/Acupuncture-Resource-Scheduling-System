import focusNextField, { desktopFocusAllowed } from '../../utils/focusNextField'
import BookTransfer from '../../components/BookTransfer'
import BookFields, { OrderScope, SessionCount } from '../../components/BookFields'
import OrderSigningPreview, { signingAction } from '../../components/OrderSigningPreview'
import type { Duration } from '../../types/order-draft.type'
import SecondaryDiagnoses from '../../components/SecondaryDiagnoses'
import OrderFollowUp from '../../components/OrderFollowUp'
import SearchSelect from '../../components/SearchSelect'
import TemplatePicker from '../../components/TemplatePicker'
import { useLayoutEffect, useMemo, useState, useRef } from 'react'
import RecordDiffViewer, { type DiffField } from '../../components/RecordDiffViewer'
import { Action, Sheet } from './Workspace'
import w from './Work.module.css'
import { useEditorState } from '../account/EditorMemory'
import { useConfirmation } from '../../hooks/useConfirmation'
import { Icon } from '../resources/Art'
import b from '../resources/Resources.module.css'
import { can, time, type Control, type Detail, type Job, type Options } from './types'
import s from './Clinical.module.css'

type Props = { data: Detail; job: Job; control: Control; draft: (active: boolean) => void }

function resolveTemplate(options: Options, groupId: string, packageId: string) {
  const template = options.templates?.find((t) => t.groupId === groupId)
  const methods = template?.available ? template.procedures.map((id) => options.methods.find((m) => m.id === id)) : []
  const ids = methods.flatMap((m) => (m ? [m.procedureId] : []))
  const applicable = ids.length > 0 && ids.length === methods.length
  const matches = applicable
    ? options.packages.filter(
        (p) => p.available && p.procedureIds.length === ids.length && ids.every((id, i) => id === p.procedureIds[i])
      )
    : []
  const match = matches.find((p) => p.id === packageId) ?? (matches.length === 1 ? matches[0] : undefined)
  return { template, methods, ids, applicable, match }
}
const assessmentDraft = { source: '', reason: '' }
type AssessmentDraft = typeof assessmentDraft
const readyAssessment = (value: AssessmentDraft) => !!(value.source.trim() && value.reason.trim())
const cleanAssessment = (value: AssessmentDraft) => ({ source: value.source.trim(), reason: value.reason.trim() })

export function AssessmentFields({
  subject,
  value,
  change
}: {
  subject: string
  value: AssessmentDraft
  change: (value: AssessmentDraft) => void
}) {
  return (
    <>
      <label>
        Căn cứ rà {subject}
        <input value={value.source} maxLength={120} onChange={(e) => change({ ...value, source: e.target.value })} />
      </label>
      <label>
        Lý do rà {subject}
        <textarea
          value={value.reason}
          rows={2}
          maxLength={500}
          onChange={(e) => change({ ...value, reason: e.target.value })}
        />
      </label>
    </>
  )
}

function Screening({ data, control, job }: Props) {
  const { ask, modal } = useConfirmation(control.busy, [data.visitId, job.visitVersion, data.visitVersion].join(':'))
  const bp = data.pressure
  return (
    <div className={w.vitals}>
      <span>
        {data.returning ? 'Quay lại' : data.returning === false ? 'Khám lần đầu' : 'Lượt khám'}
        {data.total != null ? ' · ' + data.completed + '/' + data.total + ' buổi' : ''}
      </span>
      <Icon name={data.measured ? 'ready' : 'history'} />
      <strong>
        {!data.measured
          ? 'Chưa xác nhận đo huyết áp'
          : bp?.systolic != null || bp?.diastolic != null
            ? 'Huyết áp ' + (bp.systolic ?? '—') + '/' + (bp.diastolic ?? '—') + ' mmHg'
            : 'Đã xác nhận đo huyết áp · Không có trị số'}
      </strong>
      {data.measured && bp?.at && <small>{time(bp.at)}</small>}
      {data.screeningPending && (
        <>
          <strong>Chờ bác sĩ xác nhận sau khi đo</strong>
          {can(data, 'SIGN_ORDER') && (
            <button
              disabled={control.busy}
              onClick={() =>
                ask({
                  title: 'Xác nhận đã xử lý sau đo?',
                  message: 'Xác nhận theo đánh giá của bác sĩ phụ trách lượt này.',
                  action: 'Xác nhận đã xử lý',
                  run: () =>
                    void control.send(
                      data,
                      { action: 'RESOLVE_SCREENING', visitId: data.visitId, visitVersion: data.visitVersion },
                      'Đã ghi nhận xử lý sau đo.'
                    )
                })
              }
            >
              Xác nhận đã xử lý
            </button>
          )}
        </>
      )}
      {!data.measured && data.canMeasure ? (
        <button
          disabled={control.busy}
          onClick={() =>
            ask({
              title: 'Xác nhận đã đo huyết áp?',
              message: job.patientName + ' · ' + job.patientCode + ' — Chỉ xác nhận khi đã đo ở lượt này.',
              action: 'Đã đo',
              run: () =>
                void control.send(
                  data,
                  { action: 'MEASURE', visitId: data.visitId, version: data.visitVersion, confirmed: true },
                  'Đã ghi nhận đo huyết áp.'
                )
            })
          }
        >
          Xác nhận đã đo
        </button>
      ) : (
        !data.measured && <small>Chờ nhân viên có quyền đo.</small>
      )}
      {modal}
    </div>
  )
}

function ApproveMachine({ control, data, draft, job }: Props) {
  const [source, reference] = useState('')
  const step = data.steps?.find((p) => p.pauseId)
  const { ask, modal } = useConfirmation(
    control.busy,
    [data.visitId, data.sessionVersion, step?.id, step?.pauseId].join(':')
  )
  if (!step || !can(data, 'APPROVE_RESUME')) return <div className={s.empty}>Chưa thể duyệt bước này.</div>
  if (step.resumeApproved) return <p className={s.info}>Đã duyệt. Chờ người thực hiện xác nhận chạy lại máy.</p>
  if (step.canApproveResume === false)
    return (
      <div className={s.fields}>
        <h3>{step.method} · Máy đang dừng</h3>
        <p className={s.info} role='status'>
          Người đã thực hiện công đoạn này không thể tự duyệt chạy lại.
        </p>
      </div>
    )
  return (
    <div className={s.body}>
      <div className={s.fields}>
        <h3>{step.method} · Máy đang dừng</h3>
        <p>Kiểm tra lại người bệnh và thiết bị trước khi duyệt. Nhân viên được giao sẽ xác nhận lúc chạy lại.</p>
        <label>
          Căn cứ cho phép chạy lại
          <input
            value={source}
            maxLength={120}
            onChange={(e) => {
              reference(e.target.value)
              draft(!!e.target.value)
            }}
          />
        </label>
        <button
          className={b.primary}
          disabled={control.busy || !source.trim()}
          onClick={() =>
            ask({
              title: 'Duyệt chạy lại máy?',
              message: job.patientCode + ' · ' + step.method + ' · ' + source.trim(),
              action: 'Duyệt chạy lại',
              run: () =>
                void control.send(
                  data,
                  {
                    action: 'APPROVE_RESUME',
                    visitId: data.visitId,
                    sessionVersion: data.sessionVersion,
                    pauseId: step.pauseId,
                    stepId: step.id,
                    source: source.trim()
                  },
                  'Đã duyệt chạy lại máy.'
                )
            })
          }
        >
          Duyệt chạy lại máy
        </button>
      </div>
      {modal}
    </div>
  )
}

export function Doctor(props: Props) {
  const { data, control } = props
  const [startedHere, setStartedHere] = useState(false)
  const day = data.dayLimit
  if (
    data.state === 'QUEUED_FOR_BED' &&
    !data.screeningPending &&
    day &&
    day.used >= day.allowed &&
    can(data, 'APPROVE_DAY')
  )
    return <OrderFollowUp {...props} day={day} />
  if (data.orderVersion != null && data.methods && can(data, 'SIGN_ORDER')) return <OrderFollowUp {...props} />
  if (data.steps) return <ApproveMachine {...props} />
  if (data.state === 'WAITING_INITIAL_EXAM')
    return (
      <div className={s.body}>
        <Screening {...props} />
        <div className={s.start}>
          <Icon name='work' />
          <h2>{data.deskId ? 'Sẵn sàng khám' : 'Chờ phân bàn khám'}</h2>
          <p>
            {data.deskId
              ? 'Bắt đầu khi người bệnh đã có mặt tại bàn.'
              : 'Điều phối cần ghép bàn và bác sĩ cho lượt này.'}
          </p>
          {data.deskId && can(data, 'START_EXAM') && (
            <button
              className={b.primary}
              disabled={control.busy}
              onClick={() =>
                void control
                  .send(
                    data,
                    {
                      action: 'START_EXAM',
                      visitId: data.visitId,
                      visitVersion: data.visitVersion,
                      examVersion: data.examVersion
                    },
                    'Đã bắt đầu khám.'
                  )
                  .then(setStartedHere)
              }
            >
              Bắt đầu khám <Icon name='arrow' />
            </button>
          )}
        </div>
      </div>
    )
  if (!data.options)
    return data.screeningPending ? (
      <div className={s.body}>
        <Screening {...props} />
      </div>
    ) : (
      <p className={s.empty}>Lượt đã chuyển bước. Hãy kiểm tra danh sách mới.</p>
    )
  return <Prescription startedHere={startedHere} key={data.state} {...props} options={data.options} />
}

function SheetOrFields({
  children,
  editing,
  busy,
  close,
  canFinish
}: {
  children: React.ReactNode
  editing: boolean
  busy: boolean
  close: () => void
  canFinish: boolean
}) {
  return editing ? (
    <Sheet
      title='Điều chỉnh liệu trình'
      busy={busy}
      dismiss={close}
      footer={
        <Action busy={busy} disabled={!canFinish} onClick={close}>
          Xong
        </Action>
      }
    >
      <fieldset className={s.fields} disabled={busy}>
        {children}
      </fieldset>
    </Sheet>
  ) : (
    <>{children}</>
  )
}

function Prescription(props: Props & { options: Options; startedHere: boolean }) {
  const { control, data, options, job, draft } = props
  const { send, busy } = control
  const visitRevision = JSON.stringify([
    data.epoch,
    data.visitId,
    data.visitVersion,
    data.examVersion,
    options.historyRevision
  ])
  const [scope, setScope] = useState<{ id: string; version: number; duration: Duration } | null>(null)
  const chooseScope = (value: Duration | '') =>
    setScope(
      data.orderBase && value ? { id: data.orderBase.orderId, version: data.orderBase.version, duration: value } : null
    )
  const duration =
    scope && scope.id === data.orderBase?.orderId && scope.version === data.orderBase.version ? scope.duration : ''
  const [appliedDraft, acceptDraft] = useState(0)
  const book = data.bookDraft
  const needBook =
    book &&
    book.status !== 'RECALLED' &&
    (book.status !== 'SUBMITTED' || appliedDraft !== book.version || book.configVersion !== data.configVersion)
  const scopeLabel = duration === 'VISIT' ? 'Chỉ buổi này' : 'Từ buổi này đến hết đợt'
  const { ask, modal } = useConfirmation(
    busy,
    JSON.stringify([
      book?.version,
      data.orderBase,
      visitRevision,
      job.visitVersion,
      job.version,
      data.configVersion,
      data.clinicalReview?.id,
      data.clinicalReview?.version
    ])
  )
  // The existing session provider forgets these values on expiry, role change or logout.
  // Never restore a signature choice, even if the doctor and the assignment still match.
  const [form, setForm, restored] = useEditorState('rx-' + data.visitId + '-' + data.state + '-' + data.examVersion, {
    applied: '',
    result: '',
    diagnosis: '',
    secondaryDiagnosisIds: [] as string[],
    primary: '',
    packageId: '',
    source: '',
    total: data.total?.toString() ?? '',
    ids: [] as string[],
    revision: data.configVersion,
    visitRevision,
    recordCategory: false,
    categoryEvidence: assessmentDraft,
    diagnosisEvidence: assessmentDraft
  })
  const { result, diagnosis, secondaryDiagnosisIds, primary, packageId, source, total, ids, revision } = form
  const update = (change: Partial<typeof form>) => {
    draft(true)
    setForm((old) => ({ ...old, ...change }))
  }
  const [rule, approve] = useState('')
  const [reviewNote, setReviewNote] = useState('')
  const [editing, edit] = useState(false)
  const noteField = useRef<HTMLTextAreaElement>(null)
  const sessionField = useRef<HTMLInputElement>(null)
  const codeField = useRef<HTMLLabelElement>(null)
  const sourceField = useRef<HTMLInputElement>(null)
  const treatment = useRef<HTMLElement>(null)
  const scopeField = useRef<HTMLDivElement>(null)
  const { template, methods: templateMethods, applicable } = resolveTemplate(options, primary, packageId)
  const templateChanged = !!form.applied && (form.applied !== template?.id || !applicable)
  const codes = options.diagnoses.filter((d) => template?.diagnoses.includes(d.id))
  function chooseCode(id: string) {
    update({
      diagnosis: id,
      secondaryDiagnosisIds: secondaryDiagnosisIds.filter((other) => other !== id),
      diagnosisEvidence: assessmentDraft
    })
  }
  function applyTemplate(group = primary) {
    const { template, ids: suggested, match, applicable } = resolveTemplate(options, group, packageId)
    if (
      !template ||
      !applicable ||
      !fresh ||
      busy ||
      (group !== primary && !quickChoices.some((c) => c.id === template.id))
    )
      return
    const run = () => {
      update({
        applied: template.id,
        packageId: match?.id ?? '',
        ids: suggested,
        total: String(data.total ?? template.sessions ?? match?.defaultSessions ?? ''),
        ...(group !== primary ? { primary: group, recordCategory: false, categoryEvidence: assessmentDraft } : {})
      })
      approve('')
    }
    if (ids.length)
      ask({
        title: 'Áp dụng mẫu liệu trình?',
        message:
          'Mẫu ' +
          selectedGroup?.name +
          ' · v' +
          template.version +
          '. Thay danh sách thủ thuật' +
          (data.total == null ? ' và số buổi đề xuất.' : '. Giữ số buổi của đợt.'),
        action: 'Áp dụng mẫu',
        run
      })
    else run()
  }
  const selected = options.packages.find((p) => p.id === packageId)
  const matchesPackage =
    selected?.procedureIds.length === ids.length && selected.procedureIds.every((id, index) => id === ids[index])
  const limit = options.maxOrderProcedures
  const exceedsLimit = limit != null && ids.length > limit
  const invalidTotal = !Number.isSafeInteger(+total) || +total < 1
  const list = ids.map((id) => options.methods.find((m) => m.procedureId === id)!)
  const comparison: DiffField[] = []
  if (selected) {
    for (const method of options.methods) {
      const inPackage = selected.procedureIds.includes(method.procedureId)
      const inDraft = ids.includes(method.procedureId)
      if (!inPackage && !inDraft) continue
      const label = inPackage && inDraft ? 'Giữ thủ thuật' : inDraft ? 'Thêm thủ thuật' : 'Bỏ thủ thuật'
      comparison.push({
        id: method.procedureId,
        label,
        before: inPackage ? method.name : null,
        after: inDraft ? method.name : null
      })
    }
  }
  const changeCount = comparison.filter((field) => field.before !== field.after).length
  const { between, transition } = options.buffers
  const choices = (selected?.phaseOptions[primary] ?? []).flatMap((p) => {
    const [a, b] = p.runWithDirect
    const index = ids.indexOf(a)
    const machine = list[index],
      direct = list[index + 1]
    if (!machine || !direct || direct.procedureId !== b) return []
    const fits = direct.totalMinutes + Math.max(transition, between) <= (machine.steps[1]?.durationMinutes ?? 0)
    return [{ ...p, machine, direct, fits }]
  })
  const pair = choices.find((p) => p.overlapRuleId === rule) ?? choices.find((p) => p.fits) ?? choices[0]
  const fits = !!pair?.fits
  const enabled = !!pair && rule === pair.overlapRuleId
  const synced = data.visitVersion === job.visitVersion && data.examVersion === job.version
  const fresh = revision === data.configVersion && synced && form.visitRevision === visitRevision
  const initial = data.state === 'IN_INITIAL_EXAM'
  const entered = useRef(false)
  useLayoutEffect(() => {
    if (!initial || !props.startedHere || !fresh || entered.current) return
    entered.current = true
    if (
      !restored &&
      !result &&
      !data.screeningPending &&
      desktopFocusAllowed() &&
      document.activeElement === document.body
    ) {
      noteField.current?.focus()
    }
  }, [initial, props.startedHere, fresh, restored, result, data.screeningPending])
  const input = { visitId: data.visitId, visitVersion: data.visitVersion, examVersion: data.examVersion }
  const selectedCode = options.diagnoses.find((d) => d.id === diagnosis)
  const secondaryCodes = options.diagnoses.filter((d) => secondaryDiagnosisIds.includes(d.id))
  const selectedGroup = options.primaryGroups.find((g) => g.id === primary)
  const categoryNotice = options.categoryNotices?.find((notice) => notice.categoryId === selectedGroup?.id)
  const currentCategory = options.primaryGroups.find((g) => g.id === options.currentCategoryId)
  const changingCategory = !!(
    selectedGroup &&
    options.currentCategoryId &&
    selectedGroup.id !== options.currentCategoryId
  )
  const canRecordSameGroup = !!categoryNotice && selectedGroup?.id === options.currentCategoryId
  const wantsCategory = changingCategory || (canRecordSameGroup && form.recordCategory)
  const needsDiagnosis = options.reviewRequired
  const canAssessCategory = !!data.mayReviewCategory
  const canAssessDiagnosis = !!data.mayReviewDiagnosis
  const review = data.clinicalReview
  const baseBlocked =
    !!needBook ||
    (!!data.orderBase && !duration) ||
    busy ||
    !fresh ||
    !selectedCode ||
    secondaryCodes.length !== secondaryDiagnosisIds.length ||
    (!!primary && !selectedGroup) ||
    (!!packageId && !selected) ||
    templateChanged ||
    !ids.length ||
    exceedsLimit ||
    !list.every(Boolean) ||
    !source.trim() ||
    (initial && !result.trim()) ||
    invalidTotal ||
    !can(data, 'SIGN_ORDER')
  const blocked =
    baseBlocked ||
    !!review ||
    (wantsCategory && (!canAssessCategory || !readyAssessment(form.categoryEvidence))) ||
    (needsDiagnosis && (!canAssessDiagnosis || !readyAssessment(form.diagnosisEvidence)))
  const prescription = {
    ...input,
    ...(book ? { draftVersion: book.version } : {}),
    ...(data.orderBase && duration ? { orderScope: { ...data.orderBase, duration } } : {}),
    historyRevision: options.historyRevision,
    diagnosisId: diagnosis,
    source: source.trim(),
    ...(secondaryDiagnosisIds.length ? { secondaryDiagnosisIds } : {}),
    packageId: packageId || null,
    ...(form.applied ? { templateId: form.applied } : {}),
    total: +total,
    procedures: ids,
    ...(initial ? { result: result.trim() } : {}),
    ...(primary ? { primaryGroupId: primary } : {}),
    ...(enabled ? { overlapRuleId: rule, runWithDirect: pair.runWithDirect } : {})
  }
  const changesRequested = review?.status === 'RETURNED' || review?.status === 'DECLINED'
  const reviewFresh = review?.draft.historyRevision === options.historyRevision
  const reviseSent = changesRequested && reviewFresh && review
  const offerReview = (needsDiagnosis || changingCategory || canRecordSameGroup) && (!reviewFresh || changesRequested)
  const reviewFirst = offerReview && blocked && !baseBlocked && !changesRequested && !(enabled && !fits)
  // A shortcut may move focus or open the existing editor, never fill a field or sign.
  const shortcut =
    !fresh || review || needBook || data.orderBase || templateChanged || !can(data, 'SIGN_ORDER')
      ? null
      : initial && !result.trim()
        ? { label: 'Nhập nhận định', go: () => noteField.current?.focus() }
        : !selectedCode
          ? { label: 'Chọn mã bệnh', go: () => codeField.current?.control?.click() }
          : !source.trim()
            ? { label: 'Nhập căn cứ', go: () => sourceField.current?.focus() }
            : !ids.length || invalidTotal || exceedsLimit
              ? {
                  label: exceedsLimit ? 'Bớt thủ thuật' : !ids.length ? 'Chọn thủ thuật' : 'Nhập số buổi',
                  go: () => {
                    if ((selected || form.applied) && (!ids.length || exceedsLimit)) return edit(true)
                    const field = treatment.current?.querySelector<HTMLElement>(
                      ids.length && !exceedsLimit ? 'input[type=number]' : 'button:enabled, select:enabled'
                    )
                    field?.focus()
                    field?.scrollIntoView({ block: 'center' })
                  }
                }
              : null
  function sendReview(previous = false) {
    if (
      previous
        ? !reviseSent || !reviewNote.trim()
        : baseBlocked || (enabled && !fits) || (changesRequested && !reviewNote.trim())
    )
      return
    const draftToSend = previous && reviseSent ? reviseSent.draft : prescription
    ask({
      title: 'Gửi duyệt chuyên môn?',
      message: 'Bác sĩ đủ quyền sẽ nhận phần cần rà. Lượt tiếp tục chờ ký chỉ định.',
      action: 'Gửi duyệt',
      run: async () => {
        if (
          await send(
            data,
            {
              ...draftToSend,
              action: 'OPEN_CLINICAL_REVIEW',
              ...(reviewNote.trim() ? { note: reviewNote.trim() } : {})
            },
            'Đã gửi hàng chờ duyệt.'
          )
        ) {
          setReviewNote('')
          draft(false)
        }
      }
    })
  }
  function signReviewed() {
    if (!review || review.status !== 'READY' || review.draft.historyRevision !== options.historyRevision) return
    const rx = review.draft
    const group = options.primaryGroups.find((g) => g.id === rx.primaryGroupId)?.name
    const code = options.diagnoses.find((d) => d.id === rx.diagnosisId)?.code ?? 'Cần đối chiếu'
    const extra =
      rx.secondaryDiagnosisIds?.map((id) => options.diagnoses.find((d) => d.id === id)?.code ?? 'Cần đối chiếu') ?? []
    const order = rx.procedures ?? options.packages.find((p) => p.id === rx.packageId)?.procedureIds ?? []
    const methods = order.map(
      (id) => options.methods.find((m) => m.procedureId === id) ?? { id, name: 'Thủ thuật cần đối chiếu' }
    )
    const signedScope = rx.orderScope?.duration
    ask({
      title: signedScope ? signingAction(signedScope) + '?' : 'Ký bản chỉ định đã duyệt?',
      message: job.patientName + ' · ' + job.patientCode,
      details: (
        <OrderSigningPreview
          {...(group ? { group } : {})}
          primary={code}
          secondary={extra}
          total={rx.total}
          methods={methods}
          combined={rx.runWithDirect}
          duration={signedScope ?? ''}
        />
      ),
      action: signedScope ? signingAction(signedScope) : 'Ký bản đã duyệt',
      run: () =>
        void send(
          data,
          { ...rx, action: 'SIGN_ORDER', reviewId: review.id, reviewVersion: review.version },
          'Đã ký bản chỉ định đã duyệt.'
        )
    })
  }
  function sign() {
    if (blocked || (enabled && !fits)) return
    const label = selectedCode!
    const groupAction = changingCategory ? 'Ký và đổi nhóm' : 'Ký và giữ nhóm'
    const groupDecision = changingCategory
      ? (currentCategory?.name ?? 'Nhóm hiện tại') + ' → ' + selectedGroup?.name
      : 'Giữ nhóm ' + selectedGroup?.name
    const action = wantsCategory && !duration ? groupAction : signingAction(duration)
    ask({
      title: duration ? action + '?' : wantsCategory ? groupAction + '?' : 'Ký chỉ định điều trị?',
      message: job.patientName + ' · ' + job.patientCode,
      details: (
        <OrderSigningPreview
          {...(selectedGroup ? { group: selectedGroup.name } : {})}
          primary={label.code}
          secondary={secondaryCodes.map((d) => d.code)}
          total={+total}
          methods={list}
          combined={enabled ? pair.runWithDirect : undefined}
          duration={duration}
          reviews={[...(wantsCategory ? [groupDecision] : []), ...(needsDiagnosis ? ['Ghi kết quả rà chuỗi mã'] : [])]}
        />
      ),
      action,
      run: () =>
        void send(
          data,
          {
            ...prescription,
            action: 'SIGN_ORDER',
            ...(wantsCategory
              ? {
                  categoryReview: {
                    expectedGroupId: options.currentCategoryId,
                    ...cleanAssessment(form.categoryEvidence)
                  }
                }
              : {}),
            ...(needsDiagnosis
              ? {
                  review: {
                    decision: label.code === options.lastCode ? 'CONTINUE' : 'ADJUST',
                    ...cleanAssessment(form.diagnosisEvidence)
                  }
                }
              : {})
          },
          data.measured ? 'Đã ký và chuyển sang chờ phân giường.' : 'Đã ký. Chờ xác nhận đo huyết áp.'
        )
    })
  }
  const templateAction = template && form.applied !== template.id && (
    <div key={template.id} className={w.template}>
      <div className={w.templatePreview}>
        <strong>
          Mẫu {selectedGroup?.name} · v{template.version}
        </strong>
        {applicable ? (
          <small>
            {templateMethods.map((m) => m?.name).join(' → ')}
            {data.total != null
              ? ' · Giữ ' + data.total + ' buổi'
              : template.sessions
                ? ' · ' + template.sessions + ' buổi'
                : ''}
          </small>
        ) : (
          <small role='status'>Cần kiểm lại phiên bản thủ thuật.</small>
        )}
      </div>
      {applicable && (
        <button disabled={!fresh || busy} onClick={() => applyTemplate()}>
          Áp dụng mẫu
        </button>
      )}
    </div>
  )
  const offerTemplates =
    initial &&
    fresh &&
    !busy &&
    !review &&
    !needBook &&
    !data.orderBase &&
    !primary &&
    !packageId &&
    !ids.length &&
    !form.applied &&
    !editing &&
    !total &&
    data.total == null &&
    can(data, 'SIGN_ORDER')
  const quickChoices = useMemo(() => {
    if (!offerTemplates) return []
    const groups = new Map(options.primaryGroups.map((g) => [g.id, g.name]))
    return (options.templates ?? []).flatMap((t) => {
      const group = groups.get(t.groupId)
      if (!group || !t.available) return []
      const { template, methods, applicable, match } = resolveTemplate(options, t.groupId, '')
      if (template !== t || !applicable) return []
      const count = t.sessions ?? match?.defaultSessions
      return [
        {
          id: t.id,
          groupId: t.groupId,
          group,
          version: t.version,
          description: methods.map((m) => m?.name).join(' → ') + (count ? ' · ' + count + ' buổi' : '')
        }
      ]
    })
  }, [offerTemplates, options])
  const suggestedCode =
    form.applied &&
    !templateChanged &&
    !diagnosis &&
    fresh &&
    !busy &&
    !review &&
    !needBook &&
    can(data, 'SIGN_ORDER') &&
    codes.length === 1 &&
    codes[0] &&
    !secondaryDiagnosisIds.includes(codes[0].id)
      ? codes[0]
      : null
  return (
    <>
      <div className={s.body + ' ' + w.doctorBody}>
        <div className={w.examTop}>
          <Screening {...props} />
          {restored && fresh && (result || source || packageId) && (
            <p className={s.info} role='status'>
              Đã khôi phục nháp. Kiểm tra lại chỉ định và chọn lại cách kết hợp trước khi ký.
            </p>
          )}
          {!synced ? (
            <div className={s.warning} role='status'>
              Đang đối chiếu phiên bản lượt khám.
            </div>
          ) : revision !== data.configVersion || templateChanged ? (
            <div className={s.warning} role='alert'>
              {templateChanged
                ? 'Mẫu đã đổi hoặc ngừng áp dụng. Rà lại chỉ định trước khi ký.'
                : 'Dữ liệu đã thay đổi. Rà lại thông tin trước khi ký.'}
              <button
                onClick={() => {
                  update({
                    revision: data.configVersion,
                    primary: '',
                    diagnosis: '',
                    secondaryDiagnosisIds: [],
                    packageId: '',
                    applied: '',
                    ids: [],
                    recordCategory: false,
                    categoryEvidence: assessmentDraft,
                    diagnosisEvidence: assessmentDraft
                  })
                  approve('')
                  control.refresh()
                }}
              >
                Chọn lại danh mục
              </button>
            </div>
          ) : (
            !fresh && (
              <div className={s.warning} role='alert'>
                Lượt khám đã thay đổi. Đối chiếu lại trước khi tiếp tục.
                <button disabled={busy} onClick={() => update({ visitRevision })}>
                  Đã đối chiếu lượt khám
                </button>
              </div>
            )
          )}
          <BookTransfer
            {...props}
            fresh={fresh}
            applied={appliedDraft === book?.version}
            entry={{
              procedures: ids,
              ...(packageId ? { packageId } : {}),
              ...(diagnosis ? { diagnosisId: diagnosis } : {}),
              ...(primary ? { primaryGroupId: primary } : {}),
              ...(source.trim() ? { source: source.trim() } : {}),
              ...(!invalidTotal ? { total: +total } : {})
            }}
            apply={(e, version, scope) => {
              update({
                diagnosis: e.diagnosisId ?? '',
                secondaryDiagnosisIds: secondaryDiagnosisIds.filter((id) => id !== e.diagnosisId),
                primary: e.primaryGroupId ?? '',
                source: e.source ?? '',
                packageId: e.packageId ?? '',
                total: String(data.total ?? e.total ?? ''),
                ids: e.procedures,
                applied: '',
                recordCategory: false,
                categoryEvidence: assessmentDraft,
                diagnosisEvidence: assessmentDraft
              })
              approve('')
              chooseScope(scope)
              acceptDraft(version)
              if (scope)
                requestAnimationFrame(() =>
                  scopeField.current?.querySelector<HTMLInputElement>('input:checked')?.focus()
                )
            }}
          />
        </div>
        {needsDiagnosis && !canAssessDiagnosis && !review && (
          <p className={s.warning}>Cần gửi bác sĩ được cấp quyền rà chuỗi mã bệnh.</p>
        )}
        {review && (
          <section className={s.reviewFields} aria-label='Trạng thái yêu cầu duyệt'>
            <h3>
              {review.status === 'READY'
                ? 'Đã duyệt · Chờ bác sĩ phụ trách ký'
                : review.status === 'RETURNED'
                  ? 'Cần bổ sung căn cứ'
                  : review.status === 'DECLINED'
                    ? 'Không phê duyệt'
                    : 'Đang chờ duyệt'}
            </h3>
            {review.response && <p>{review.response}</p>}
            {review.status === 'OPEN' && (
              <p>
                {[review.needsCategory ? 'Rà nhóm bệnh' : null, review.needsDiagnosis ? 'Rà chuỗi mã' : null]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            {review.draft.historyRevision !== options.historyRevision && (
              <p className={s.warning}>Lịch sử hoặc cấu hình đã đổi. Kiểm tra rồi gửi bản mới.</p>
            )}
            {review.status !== 'READY' && (
              <button
                onClick={() => {
                  const r = review.draft
                  update({
                    result: r.result ?? '',
                    diagnosis: r.diagnosisId,
                    secondaryDiagnosisIds: r.secondaryDiagnosisIds ?? [],
                    primary: r.primaryGroupId ?? '',
                    packageId: r.packageId ?? '',
                    source: r.source,
                    total: String(r.total),
                    ids: r.procedures ?? options.packages.find((p) => p.id === r.packageId)?.procedureIds ?? [],
                    applied: r.templateId ?? ''
                  })
                  approve('')
                }}
              >
                Mở nội dung đã gửi
              </button>
            )}
            {changesRequested && (
              <label>
                Căn cứ bổ sung
                <textarea
                  value={reviewNote}
                  maxLength={500}
                  onChange={(e) => {
                    setReviewNote(e.target.value)
                    draft(true)
                  }}
                />
              </label>
            )}
          </section>
        )}
        <div className={w.prescription}>
          <section className={s.fields}>
            <h3>{initial ? 'Kết quả khám' : 'Bổ sung chỉ định'}</h3>
            {initial && (
              <label>
                Nhận định của bác sĩ
                <textarea
                  ref={noteField}
                  rows={3}
                  maxLength={500}
                  value={result}
                  placeholder='Ghi nhận kết quả khám thực tế'
                  onChange={(e) => update({ result: e.target.value })}
                />
              </label>
            )}
            <div className={w.fieldPair}>
              <div className={s.fields}>
                <label>
                  Nhóm bệnh chính
                  <SearchSelect
                    value={primary}
                    onChange={(e) => {
                      update({
                        primary: e.target.value,
                        applied: '',
                        recordCategory: false,
                        categoryEvidence: assessmentDraft
                      })
                      approve('')
                    }}
                  >
                    <option value=''>Chưa chọn · Chỉ làm tuần tự</option>
                    {options.primaryGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </SearchSelect>
                </label>
                {categoryNotice && (
                  <p className={s.warning} role='status'>
                    {categoryNotice.status === 'DUE'
                      ? `Rà nhóm ${selectedGroup?.name} · Ngày ${categoryNotice.day}. Mốc xác nhận ${categoryNotice.origin?.split('-').reverse().join('/')}.`
                      : `Nhóm ${selectedGroup?.name} cần đối chiếu mốc xác nhận. Kiểm tra ngày ghi nhóm trong hồ sơ trước.`}
                  </p>
                )}
                {canRecordSameGroup && canAssessCategory && (
                  <label className={s.reviewToggle}>
                    <input
                      type='checkbox'
                      checked={form.recordCategory}
                      onChange={(e) => update({ recordCategory: e.target.checked })}
                    />
                    Ghi kết quả tiếp tục nhóm bệnh
                  </label>
                )}
                {changingCategory && !canAssessCategory && !review && (
                  <p className={s.warning}>Đổi nhóm bệnh cần bác sĩ có quyền rà nhóm.</p>
                )}
                {wantsCategory && canAssessCategory && !review && (
                  <section className={s.reviewFields} aria-label='Kết quả rà nhóm bệnh'>
                    <h3>
                      {changingCategory
                        ? `Đổi ${currentCategory?.name ?? 'nhóm đã xác nhận'} sang ${selectedGroup?.name}`
                        : `Tiếp tục nhóm ${selectedGroup?.name}`}
                    </h3>
                    <AssessmentFields
                      subject='nhóm bệnh'
                      value={form.categoryEvidence}
                      change={(categoryEvidence) => update({ categoryEvidence })}
                    />
                  </section>
                )}
              </div>
              <div className={s.fields}>
                <label ref={codeField}>
                  Mã bệnh
                  <SearchSelect value={diagnosis} onChange={(e) => chooseCode(e.target.value)}>
                    <option value=''>Chọn mã đã đối chiếu</option>
                    {codes.length > 0 && (
                      <optgroup label='Gợi ý từ mẫu'>
                        {codes.map((d) => (
                          <option value={d.id} key={d.id}>
                            {d.code} · {d.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {options.diagnoses
                      .filter((d) => !codes.includes(d))
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.code} · {d.name}
                        </option>
                      ))}
                  </SearchSelect>
                </label>
                {suggestedCode && (
                  <button
                    type='button'
                    className={w.pickCode}
                    onClick={() => {
                      chooseCode(suggestedCode.id)
                      if (data.total == null) focusNextField(sessionField)
                      else if (!source) focusNextField(sourceField)
                    }}
                  >
                    Chọn mã {suggestedCode.code} · {suggestedCode.name}
                  </button>
                )}
                <SecondaryDiagnoses
                  codes={options.diagnoses}
                  primaryId={diagnosis}
                  ids={secondaryDiagnosisIds}
                  suggested={template?.diagnoses ?? []}
                  change={(secondaryDiagnosisIds) => update({ secondaryDiagnosisIds })}
                />
                {needsDiagnosis && canAssessDiagnosis && !review && (
                  <section className={s.reviewFields} aria-label='Kết quả rà chuỗi mã'>
                    <h3>Rà chuỗi mã bệnh</h3>
                    <p>
                      {selectedCode
                        ? selectedCode.code === options.lastCode
                          ? `Tiếp tục mã ${selectedCode.code}`
                          : `Đổi từ ${options.lastCode ?? 'mã đã ghi nhận'} sang ${selectedCode.code}`
                        : 'Chọn mã đã đối chiếu để ghi kết quả.'}
                    </p>
                    <AssessmentFields
                      subject='chuỗi mã'
                      value={form.diagnosisEvidence}
                      change={(diagnosisEvidence) => update({ diagnosisEvidence })}
                    />
                  </section>
                )}
              </div>
            </div>
            {initial && template && template.fields.length > 0 && (
              <details className={w.history} key={template.id}>
                <summary>Gợi ý ghi nhận định · {template.fields.length}</summary>
                <div className={w.quick}>
                  {template.fields.map((field) => (
                    <button
                      key={field}
                      onClick={() => {
                        const next = (result ? result + '\n' : '') + field + ' — '
                        if (next.length <= 500) {
                          update({ result: next })
                          noteField.current?.focus()
                        }
                      }}
                      disabled={result.length + field.length + 4 > 500}
                    >
                      + {field}
                    </button>
                  ))}
                </div>
              </details>
            )}
            <label>
              Căn cứ chỉ định
              <input
                ref={sourceField}
                value={source}
                maxLength={120}
                onChange={(e) => update({ source: e.target.value })}
                placeholder='Sổ khám hoặc kết quả đã đối chiếu'
              />
            </label>
            {options.previous?.source && options.previous.code === selectedCode?.code && !source && (
              <button onClick={() => update({ source: options.previous!.source })}>
                Dùng lại căn cứ đã đối chiếu · {options.previous.source}
              </button>
            )}
            {options.timeline.length > 0 && (
              <details className={w.history}>
                <summary>Lịch sử khám · {options.timeline.length} lượt</summary>
                {options.timeline.map((row, i) => (
                  <p key={i}>
                    {new Date(row.completedAt).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} ·{' '}
                    {row.primaryCode}
                  </p>
                ))}
              </details>
            )}
          </section>
          <section ref={treatment} className={`${s.fields} ${w.treatment}`}>
            <div className={w.treatmentHead}>
              <h3>Liệu trình điều trị</h3>
              {(selected || form.applied) && <button onClick={() => edit(true)}>Điều chỉnh liệu trình</button>}
            </div>
            <TemplatePicker
              choices={quickChoices}
              choose={(id) => {
                const choice = quickChoices.find((c) => c.id === id)
                if (!choice) return
                applyTemplate(choice.groupId)
                if (!diagnosis) codeField.current?.control?.focus()
              }}
            />
            {!selected && !form.applied && !editing && templateAction}
            {((!selected && !form.applied) || editing) && (
              <SheetOrFields
                editing={editing}
                busy={busy}
                close={() => edit(false)}
                canFinish={!exceedsLimit && !invalidTotal}
              >
                {editing && templateAction}
                <BookFields
                  catalog={options}
                  packageId={packageId}
                  ids={ids}
                  total={total}
                  fixed={data.total != null}
                  limit={limit ?? null}
                  editing
                  change={(nextPackage, ids, total) => {
                    if (
                      initial &&
                      fresh &&
                      !editing &&
                      nextPackage &&
                      nextPackage !== packageId &&
                      data.total == null
                    ) {
                      focusNextField(sessionField)
                    }
                    update({
                      packageId: nextPackage,
                      ids,
                      total,
                      ...(nextPackage === packageId ? {} : { applied: '' })
                    })
                    approve('')
                  }}
                />
              </SheetOrFields>
            )}
            {(selected || form.applied) && (
              <>
                {!editing && exceedsLimit && (
                  <p className={s.warning} role='alert'>
                    Vượt giới hạn {ids.length - limit!} thủ thuật. Mở điều chỉnh để bỏ bớt.
                  </p>
                )}
                <div className={w.packageRow}>
                  <div className={w.summary}>
                    {template && !templateChanged && form.applied === template.id && (
                      <small>
                        Đã áp dụng mẫu {selectedGroup?.name} · v{template.version}
                      </small>
                    )}
                    {selected && !matchesPackage && form.applied !== template?.id && (
                      <small>Gói tham chiếu · {selected.name}</small>
                    )}
                    <strong>
                      {selected && matchesPackage ? selected.name : ids.length + ' mục thủ thuật'}
                      {data.total != null && ' · ' + total + ' buổi'}
                    </strong>
                  </div>
                  {data.total == null && !editing && (
                    <SessionCount
                      inputRef={sessionField}
                      onNext={() => sourceField.current?.focus()}
                      total={total}
                      packageId={packageId}
                      fixed={false}
                      onChange={(value) => update({ total: value })}
                    />
                  )}
                </div>
                <ol className={w.methods}>
                  {list.map(
                    (m) =>
                      m && (
                        <li key={m.id}>
                          {m.name}
                          <small>{m.totalMinutes} phút</small>
                        </li>
                      )
                  )}
                </ol>
                {!ids.length && <p className={s.warning}>Thêm ít nhất một thủ thuật trước khi ký.</p>}
                {selected?.conditions.some((c) => !c.allowed) && (
                  <p className={s.warning}>Gói gốc có thủ thuật chạm giới hạn. Kiểm tra lại các mục trên lượt.</p>
                )}
                {ids.length < 2 ? null : choices.length > 1 ? (
                  <label>
                    Kết hợp khi máy chạy
                    <select value={enabled ? rule : ''} onChange={(e) => approve(e.target.value)}>
                      <option value=''>Thực hiện tuần tự</option>
                      {choices.map((choice) => (
                        <option key={choice.overlapRuleId} value={choice.overlapRuleId} disabled={!choice.fits}>
                          {choice.direct.name} trong lúc chạy {choice.machine.name}
                          {choice.fits ? '' : ' · Không đủ thời gian'}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : pair && fits ? (
                  <div className={s.permit}>
                    <label>
                      <input
                        type='checkbox'
                        checked={enabled}
                        onChange={(e) => approve(e.target.checked ? pair.overlapRuleId : '')}
                      />
                      Cho phép chồng thủ thuật
                    </label>
                    <small>
                      {pair.direct.name} khi {pair.machine.name} đang chạy máy.{' '}
                      {enabled ? 'Đã chọn cho lượt này.' : 'Mặc định thực hiện tuần tự.'}
                    </small>
                  </div>
                ) : data.orderBase ? (
                  <small>Tuần tự · {pair ? 'Không đủ thời gian chèn' : 'Chưa có cặp phù hợp'}</small>
                ) : (
                  <p className={s.info}>
                    {!primary
                      ? 'Chọn nhóm bệnh chính để kiểm tra cặp.'
                      : pair
                        ? 'Không đủ thời gian chạy máy kể cả đệm.'
                        : 'Nhóm bệnh và thứ tự này chưa có cặp được phép.'}{' '}
                    Xếp tuần tự.
                  </p>
                )}
              </>
            )}
            {data.orderBase && !review && !needBook && (
              <div ref={scopeField}>
                <OrderScope
                  value={duration}
                  change={(v) => {
                    chooseScope(v)
                    draft(true)
                  }}
                />
              </div>
            )}
          </section>
        </div>
        {changeCount > 0 && (
          <details className={w.history}>
            <summary>So với gói tham chiếu · {changeCount} mục thay đổi</summary>
            {source.trim() && <p>Căn cứ chỉ định · {source.trim()}</p>}
            <RecordDiffViewer
              title='Thủ thuật thay đổi'
              fields={comparison}
              beforeLabel='Trong gói'
              afterLabel='Trong nháp chưa ký'
            />
          </details>
        )}
      </div>
      <footer className={s.foot + ' ' + w.doctorFoot}>
        {initial && can(data, 'FINISH_PENDING') && (
          <button
            disabled={busy || !fresh || !result.trim()}
            onClick={() =>
              ask({
                title: 'Kết thúc khám, bổ sung sau?',
                message:
                  'Lưu nhận định, trả bàn và chuyển lượt sang chờ bổ sung. ' +
                  (book && book.status !== 'RECALLED' ? 'Giữ yêu cầu theo sổ.' : 'Phần chỉ định chưa ký sẽ bị bỏ.'),
                action: 'Trả bàn',
                run: () =>
                  void send(
                    data,
                    { action: 'FINISH_PENDING', ...input, result: result.trim() },
                    'Đã trả bàn. Lượt đang chờ bổ sung.'
                  )
              })
            }
          >
            Lưu kết quả và trả bàn
          </button>
        )}
        {reviseSent && (
          <button disabled={busy || !fresh || !reviewNote.trim()} onClick={() => sendReview(true)}>
            Gửi lại để duyệt
          </button>
        )}
        {offerReview && (
          <button
            className={reviewFirst ? b.primary : undefined}
            disabled={baseBlocked || (enabled && !fits) || (changesRequested && !reviewNote.trim())}
            onClick={() => sendReview()}
          >
            {review ? 'Gửi bản chỉnh sửa' : 'Gửi duyệt chuyên môn'}
          </button>
        )}
        <div className={w.signActions}>
          {data.orderBase &&
            !needBook &&
            !review &&
            (duration ? (
              <span>{scopeLabel}</span>
            ) : (
              <button type='button' onClick={() => scopeField.current?.querySelector('input')?.focus()}>
                Chọn phạm vi
              </button>
            ))}
          {shortcut ? (
            <Action key='focus' busy={busy} onClick={shortcut.go}>
              {shortcut.label} <Icon name='arrow' />
            </Action>
          ) : review?.status === 'READY' ? (
            <Action busy={busy} disabled={!fresh || !reviewFresh} onClick={signReviewed}>
              <Icon name='ready' />
              Ký bản đã duyệt
            </Action>
          ) : (
            <Action
              key='sign'
              className={reviewFirst ? w.secondarySign : ''}
              busy={busy}
              disabled={blocked || (enabled && !fits)}
              onClick={sign}
            >
              <Icon name='ready' />
              {enabled ? 'Ký chỉ định kết hợp' : 'Ký chỉ định'}
            </Action>
          )}
        </div>
      </footer>
      {modal}
    </>
  )
}
