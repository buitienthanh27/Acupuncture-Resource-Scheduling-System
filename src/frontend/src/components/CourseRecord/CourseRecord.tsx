import LoadingSkeleton from '../../components/LoadingSkeleton'
import { Icon } from '../../features/resources/Art'
import ChoiceBar from '../ChoiceBar'
import focusNextField from '../../utils/focusNextField'
import SearchSelect from '../SearchSelect'
import { useEffect, useRef, useState } from 'react'
import { useEditorState } from '../../features/account/EditorMemory'
import { useConfirmation } from '../../hooks/useConfirmation'
import ExecutionReview from '../ExecutionReview'
import medicalRecordApi from '../../apis/medical-record.api'
import { Action, Sheet } from '../../features/clinical/Workspace'
import { ClosureDetails, ClosureFields, ClosureWait, closureLabel, dateLabel } from '../CourseClosure'
import { ClosureReview, RecordSummary, RecordTimeline } from './RecordSummary'
import { can, type Action as Command, type Control, type Detail, type Job } from '../../features/clinical/types'
import type { ClosureOutcome, RecordRecipient } from '../../types/medical-record.type'
import s from '../../features/clinical/Clinical.module.css'
import r from './CourseRecord.module.css'

const when = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })

type Props = { job: Job; data: Detail; control: Control; viewer: string; draft: (changed: boolean) => void }

export function CourseRecord({ job, data, viewer, control, draft }: Props) {
  const { busy, send } = control
  const {
    visitId,
    visitVersion,
    courseId,
    courseVersion,
    recordId,
    recordVersion,
    query,
    decision,
    verified,
    closure,
    discharged
  } = data
  const key = ['course', viewer, data.position, visitId, recordId, recordVersion, courseVersion, query?.id].join('-')
  const { ask, modal } = useConfirmation(busy, JSON.stringify([key, visitVersion, data.closureBlock, data.recipients]))
  const mayFinish = data.total !== null && data.completed >= data.total
  const [form, update] = useEditorState(key, {
    text: '',
    item: '',
    recipient: '',
    returning: false,
    paper: false,
    outcome: '' as ClosureOutcome | '',
    destination: ''
  })
  const [handoff, transfer] = useState(false)
  const dirty = !!(form.item || form.text || form.recipient || form.destination || form.outcome)
  useEffect(() => {
    draft(dirty)
  }, [dirty, draft])
  const assigned =
    (data.position === 'RECORDS' || (data.position === 'DOCTOR' && data.mayCompleteRecord)) &&
    recordId === job.id &&
    recordVersion === job.version
  const waiting = query?.reply === null
  const ownReply = assigned && waiting && data.mayCloseCourse && can(data, 'SUBMIT_DETAIL')
  const doctor = data.position === 'DOCTOR' && (!assigned || !!ownReply)
  const closing = doctor && ['COMPLETED', 'INTERRUPTED'].includes(job.status)
  const replying = doctor && (job.status === 'DETAIL_REQUESTED' || !!ownReply)
  const patient = job.patientName + ' · ' + job.patientCode
  const recipient = data.recipients?.find((person) => person.id === form.recipient)
  const paperPending = !!closure && (!!closure.requestReason || (closure.revision > 1 && closure.reviewedAt === null))
  const pending = data.recordHistory?.reviews.filter((item) => item.reviewedAt === null) ?? []
  const current = pending[0]
  const reviewExecution =
    current &&
    assigned &&
    verified &&
    data.mayCompleteRecord &&
    can(data, 'READ_DETAIL') &&
    can(data, 'COMPLETE_RECORD')
  const mid = data.midCourse === true
  const checking = assigned && !current && !verified && !waiting && !paperPending && (!!decision || mid)
  const resolve = checking && mid && data.mayCompleteRecord && can(data, 'COMPLETE_RECORD')
  const requestMore =
    checking && (mid || data.position === 'RECORDS') && data.mayCompleteRecord && can(data, 'REQUEST_DETAIL')
  const complete = checking && !mid && !data.workOpen && data.mayCompleteRecord && can(data, 'COMPLETE_RECORD')
  const mayDischarge = data.mayRecordDischarge && can(data, 'DISCHARGE')
  const discharge =
    assigned &&
    !data.workOpen &&
    !current &&
    verified &&
    decision &&
    !waiting &&
    !discharged &&
    !paperPending &&
    mayDischarge
  const completeAndDischarge = complete && mayDischarge
  const canTransfer =
    assigned &&
    data.position === 'RECORDS' &&
    data.mayCompleteRecord &&
    can(data, 'REFERRAL_TARGETS') &&
    can(data, 'TRANSFER_RECORD')
  const returnPaper =
    assigned &&
    data.mayCompleteRecord &&
    can(data, 'COMPLETE_RECORD') &&
    closure?.source === 'SIGNED_PAPER' &&
    !closure.requestReason &&
    (!discharged || paperPending)
  const reviewPaper = returnPaper && paperPending
  const returning = form.returning && (form.paper ? returnPaper : requestMore)
  const field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (returning && !mid) field.current?.focus()
  }, [returning, mid])
  const text = form.text.trim()
  const ref = { visitId, courseId, visitVersion }
  const record = { ...ref, recordId, recordVersion }
  const completeRecord = {
    ...record,
    action: 'COMPLETE_RECORD',
    confirmed: true,
    ...(query ? { queryId: query.id } : {})
  }
  function confirm(title: string, message: string, action: string, command: Command, success: string) {
    ask({ title, message: patient + '. ' + message, action, run: () => void send(data, command, success) })
  }
  const confirmCompletion = () =>
    confirm(
      'Hoàn thiện hồ sơ?',
      'Xác nhận đã đối chiếu đủ hồ sơ. Hồ sơ sẽ chờ ghi ra viện.',
      'Xác nhận hoàn thiện',
      completeRecord,
      'Đã hoàn thiện hồ sơ.'
    )
  function cancelRequest() {
    const run = () => update({ ...form, item: '', text: '', recipient: '', returning: false, paper: false })
    if (!dirty) return run()
    ask({
      title: 'Bỏ yêu cầu bổ sung?',
      message: 'Lý do đang nhập sẽ bị xóa.',
      action: 'Bỏ yêu cầu',
      cancel: 'Tiếp tục nhập',
      danger: true,
      run
    })
  }
  if (
    !courseId ||
    !['COMPLETED', 'INTERRUPTED'].includes(data.state) ||
    (!doctor && !assigned) ||
    (doctor &&
      (!data.mayCloseCourse ||
        (closing
          ? !courseVersion || !can(data, 'CLOSE_COURSE')
          : !replying || !waiting || !can(data, 'SUBMIT_DETAIL'))))
  ) {
    return (
      <p role='status' className={s.empty}>
        Đang đối chiếu lại công việc. Nếu chưa cập nhật, hãy tải lại danh sách.
      </p>
    )
  }
  return (
    <>
      <div className={s.body}>
        <div className={r.content + ' ' + (!doctor ? r.reviewContent : '')}>
          {!doctor && current && (
            <ExecutionReview
              key={current.id}
              review={current}
              count={pending.length}
              total={data.recordHistory?.reviews.length ?? 0}
            />
          )}
          {!doctor && !returning && (
            <p className={r.nextStep} role='status'>
              {mid
                ? waiting
                  ? 'Chờ bác sĩ đã ký bổ sung.'
                  : query
                    ? 'Kiểm lại nội dung bác sĩ gửi.'
                    : 'Đối chiếu buổi điều trị với giấy gốc.'
                : !decision
                  ? 'Cần bác sĩ kết thúc đợt trước khi rà soát hồ sơ.'
                  : current
                    ? !reviewExecution
                      ? 'Cần người có quyền hoàn thiện hồ sơ kiểm lại phần thực hiện.'
                      : discharged
                        ? 'Đã ra viện. Giữ nguyên người và thời điểm ghi ra viện.'
                        : 'Kiểm từng thay đổi trước khi ghi ra viện. Giữ lời nhắc xuất lại báo cáo.'
                    : paperPending
                      ? discharged
                        ? 'Đợt đã ra viện. Kiểm phần sửa theo giấy gốc. Mốc và người ghi ra viện được giữ.'
                        : closure?.requestReason
                          ? 'Chờ Điều phối gửi bản đã sửa.'
                          : 'Kiểm phần sửa trước khi hoàn thiện hoặc ghi ra viện.'
                      : waiting
                        ? 'Đang chờ bác sĩ đã ký gửi lại. Hồ sơ chưa thể hoàn thiện.'
                        : data.workOpen
                          ? 'Còn việc chưa hoàn tất trong đợt. Đối chiếu lượt khám, điều trị, vệ sinh và tài nguyên trước khi xác nhận.'
                          : discharged
                            ? 'Đã ghi ra viện.'
                            : verified
                              ? discharge
                                ? 'Đối chiếu quyết định chuyên môn trước khi ghi ra viện.'
                                : 'Hồ sơ đã hoàn thiện. Chờ người có quyền ghi ra viện.'
                              : complete
                                ? 'Đối chiếu hồ sơ giấy và các buổi đã thực hiện trước khi xác nhận.'
                                : 'Bạn chưa có quyền hoàn thiện hồ sơ.'}
            </p>
          )}
          {mid && data.checkDay && <strong>Buổi {dateLabel(data.checkDay)} · Đợt đang mở</strong>}
          {doctor ? (
            <div className={s.strip}>
              <strong>{closing ? 'Đã kết thúc lượt này' : 'Cần bổ sung'}</strong>
              <span>
                Đã thực hiện{' '}
                <b>
                  {data.completed}
                  {data.total !== null ? ' / ' + data.total : ''} buổi
                </b>
              </span>
            </div>
          ) : current ? (
            <details>
              <summary>Thông tin đợt điều trị</summary>
              <RecordSummary data={data} paperPending={paperPending} waiting={waiting} />
            </details>
          ) : (
            <RecordSummary data={data} paperPending={paperPending} waiting={waiting} />
          )}
          {mid && !returning && data.checkDetails && (
            <dl className={r.facts}>
              <div>
                <dt>Người ký chỉ định</dt>
                <dd>{data.checkDetails.signer ?? '—'}</dd>
              </div>
              <div>
                <dt>Bắt đầu thực tế</dt>
                <dd>{data.checkDetails.start ? when.format(data.checkDetails.start) : '—'}</dd>
              </div>
              <div>
                <dt>Kết thúc thực tế</dt>
                <dd>{data.checkDetails.end ? when.format(data.checkDetails.end) : '—'}</dd>
              </div>
            </dl>
          )}
          {decision &&
            (doctor ? (
              <section>
                <h3>Quyết định kết thúc đợt</h3>
                {closure ? (
                  <>
                    <ClosureDetails value={closure} />
                    <p>
                      {closure.source === 'SIGNED_PAPER' ? 'Theo giấy bác sĩ ký' : 'Bác sĩ ghi trực tiếp'}
                      {' · ' + closure.recorder + ' · ' + when.format(closure.recordedAt)}
                    </p>
                  </>
                ) : (
                  <p>{decision}</p>
                )}
              </section>
            ) : (
              <ClosureReview closure={closure ?? null} decision={decision} />
            ))}
          {closure?.requestReason && (
            <section className={r.exchange}>
              <h3>Yêu cầu Điều phối đối chiếu lại</h3>
              <p>{closure.requestReason}</p>
            </section>
          )}
          {query && (
            <section className={r.exchange} aria-label='Trao đổi gần nhất'>
              <h3>Yêu cầu bổ sung</h3>
              <p>{query.reason}</p>
              {query.reply && (
                <>
                  <h3>Bác sĩ đã bổ sung</h3>
                  <p>{query.reply}</p>
                </>
              )}
            </section>
          )}
          {closing && data.closureBlock && <ClosureWait reason={data.closureBlock} />}
          {closing && !data.closureBlock && (
            <>
              <ClosureFields
                outcome={form.outcome}
                destination={form.destination}
                busy={busy}
                mayComplete={mayFinish}
                change={(outcome, destination) => update({ ...form, outcome, destination })}
              />
              <RecipientField
                people={data.recipients ?? []}
                value={recipient?.id ?? ''}
                busy={busy}
                choose={(id) => {
                  update({ ...form, recipient: id })
                  if (id && form.outcome && !form.text) focusNextField(field)
                }}
              />
              {form.recipient && !recipient && <p role='alert'>Người nhận không còn khả dụng. Chọn lại người nhận.</p>}
            </>
          )}
          {returning && mid && (
            <label>
              Mục cần kiểm
              <select
                autoFocus
                required
                disabled={busy}
                value={form.item}
                onChange={(e) => update({ ...form, item: e.target.value })}
              >
                <option value=''>Chọn mục</option>
                {['Chỉ định', 'Kết quả thực hiện', 'Thời gian', 'Thông tin trên giấy'].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          )}
          {((closing && !data.closureBlock) || replying || returning) && (
            <label>
              {closing
                ? 'Căn cứ kết thúc đợt'
                : replying
                  ? 'Nội dung bổ sung'
                  : form.paper
                    ? 'Thông tin trên giấy cần sửa và lý do'
                    : mid
                      ? 'Lý do yêu cầu'
                      : 'Mục còn thiếu và lý do'}
              <textarea
                ref={field}
                rows={4}
                disabled={busy}
                required
                maxLength={closing ? 255 : returning && mid ? 470 : 500}
                value={form.text}
                onChange={(e) => update({ ...form, text: e.target.value })}
              />
            </label>
          )}
          {!doctor && <RecordTimeline data={data} />}
        </div>
      </div>
      {(closing ||
        replying ||
        requestMore ||
        resolve ||
        complete ||
        discharge ||
        returnPaper ||
        reviewExecution ||
        canTransfer) && (
        <footer
          className={[s.foot, !doctor && r.actionBar, mid && !returning && r.midActions].filter(Boolean).join(' ')}
          aria-label={doctor ? 'Thao tác tại bàn khám' : 'Thao tác hồ sơ'}
        >
          {canTransfer && !returning && (
            <button className={r.transfer} aria-label='Bàn giao hồ sơ' disabled={busy} onClick={() => transfer(true)}>
              <Icon name='swap' />
              <span>Bàn giao</span>
            </button>
          )}
          {closing && data.closureBlock && (
            <button type='button' disabled={busy} onClick={control.refresh}>
              Kiểm tra lại đợt
            </button>
          )}
          {closing && !data.closureBlock && (
            <Action
              busy={busy}
              disabled={!recipient || !text || !form.outcome}
              onClick={() =>
                recipient &&
                form.outcome &&
                confirm(
                  'Kết thúc đợt điều trị?',
                  closureLabel(form.outcome, form.destination) +
                    '. Giao hồ sơ cho ' +
                    recipient.name +
                    '. Chưa ghi ra viện.',
                  'Kết thúc và giao hồ sơ',
                  {
                    ...ref,
                    action: 'CLOSE_COURSE',
                    courseVersion,
                    recordRecipient: recipient.id,
                    decision: text,
                    outcome: form.outcome,
                    ...(form.destination.trim() ? { destination: form.destination.trim() } : {})
                  },
                  'Đã kết thúc đợt và giao hồ sơ.'
                )
              }
            >
              Kết thúc và giao hồ sơ
            </Action>
          )}
          {replying && query && (
            <Action
              busy={busy}
              disabled={!text}
              onClick={() =>
                confirm(
                  'Gửi lại hồ sơ?',
                  'Người phụ trách sẽ nhận nội dung bổ sung để đối chiếu.',
                  'Gửi bổ sung',
                  { ...ref, action: 'SUBMIT_DETAIL', queryId: query.id, reply: text },
                  'Đã gửi lại hồ sơ.'
                )
              }
            >
              Gửi bổ sung
            </Action>
          )}
          {returning ? (
            <>
              <button disabled={busy} onClick={cancelRequest}>
                Hủy
              </button>
              <Action
                busy={busy}
                disabled={!text || !!(mid && !form.item)}
                onClick={() =>
                  form.paper && closure
                    ? confirm(
                        'Yêu cầu sửa?',
                        'Điều phối sẽ đối chiếu bản gốc. Hồ sơ chờ bản sửa.',
                        'Gửi yêu cầu',
                        { ...record, action: 'RETURN_CLOSURE_PAPER', revision: closure.revision, reason: text },
                        'Đã chuyển yêu cầu đính chính.'
                      )
                    : confirm(
                        'Yêu cầu bổ sung?',
                        'Chuyển lý do đến bác sĩ đã ký. Hồ sơ sẽ chờ phản hồi.',
                        'Gửi yêu cầu',
                        { ...record, action: 'REQUEST_DETAIL', reason: text, ...(mid ? { item: form.item } : {}) },
                        'Đã chuyển yêu cầu đến bác sĩ.'
                      )
                }
              >
                Gửi yêu cầu
              </Action>
            </>
          ) : (
            <>
              {requestMore && (
                <button
                  aria-label='Yêu cầu bổ sung'
                  className={r.moreInfo}
                  disabled={busy}
                  onClick={() => update({ ...form, text: '', returning: true, paper: false })}
                >
                  <span>Yêu cầu bổ sung</span>
                  <span>Bổ sung</span>
                </button>
              )}
              {resolve && (
                <Action
                  busy={busy}
                  onClick={() =>
                    confirm(
                      'Đã kiểm buổi điều trị?',
                      'Đóng việc kiểm này. Đợt điều trị vẫn mở.',
                      'Xác nhận đã kiểm',
                      {
                        ...record,
                        action: 'RESOLVE_RECORD_CHECK',
                        confirmed: true,
                        ...(query ? { queryId: query.id } : {})
                      },
                      'Đã kiểm buổi điều trị.'
                    )
                  }
                >
                  Đã kiểm buổi
                </Action>
              )}
              {returnPaper && (
                <button disabled={busy} onClick={() => update({ ...form, text: '', returning: true, paper: true })}>
                  Yêu cầu sửa
                </button>
              )}
              {reviewPaper && closure && (
                <Action
                  busy={busy}
                  onClick={() =>
                    confirm(
                      'Đã kiểm phần đính chính?',
                      'Xác nhận phần thay đổi khớp bản giấy gốc. Giữ các mốc ra viện đã ghi.',
                      'Xác nhận đã kiểm',
                      { ...record, action: 'REVIEW_CLOSURE_PAPER', revision: closure.revision, confirmed: true },
                      'Đã kiểm phần đính chính.'
                    )
                  }
                >
                  Xác nhận bản sửa
                </Action>
              )}
              {reviewExecution && (
                <Action
                  busy={busy}
                  onClick={() =>
                    confirm(
                      'Đã đối chiếu phần thực hiện?',
                      current.procedure +
                        ' · ' +
                        when.format(current.corrected.start) +
                        '. Xác nhận thay đổi khớp căn cứ. Giữ nguyên các mốc đã ghi.',
                      'Xác nhận đã kiểm',
                      { ...record, action: 'REVIEW_EXECUTION', reviewId: current.id, confirmed: true },
                      'Đã đối chiếu thủ thuật.'
                    )
                  }
                >
                  Đã đối chiếu thủ thuật
                </Action>
              )}
              {complete &&
                (!completeAndDischarge ? (
                  <Action busy={busy} onClick={confirmCompletion}>
                    Hoàn thiện hồ sơ
                  </Action>
                ) : (
                  <>
                    <button disabled={busy} onClick={confirmCompletion}>
                      Chỉ hoàn thiện
                    </button>
                    <Action
                      busy={busy}
                      onClick={() =>
                        confirm(
                          'Hoàn thiện và ghi ra viện?',
                          'Xác nhận đã đối chiếu đủ hồ sơ, các buổi thực hiện và quyết định ra viện. Hồ sơ sẽ rời danh sách.',
                          'Xác nhận hoàn thiện và ra viện',
                          { ...completeRecord, discharge: true },
                          'Đã hoàn thiện hồ sơ và ghi ra viện.'
                        )
                      }
                    >
                      Hoàn thiện và ghi ra viện
                    </Action>
                  </>
                ))}
              {discharge && (
                <Action
                  busy={busy}
                  onClick={() =>
                    confirm(
                      'Ghi nhận ra viện?',
                      'Ghi ra viện theo quyết định đã đối chiếu. Hồ sơ sẽ rời danh sách.',
                      'Xác nhận ra viện',
                      { ...record, action: 'DISCHARGE', confirmed: true },
                      'Đã ghi nhận ra viện.'
                    )
                  }
                >
                  Ghi nhận ra viện
                </Action>
              )}
            </>
          )}
        </footer>
      )}
      {handoff && canTransfer && (
        <Transfer
          key={[key, data.epoch, visitVersion].join(':')}
          data={data}
          patient={patient}
          viewer={viewer}
          control={control}
          dismiss={() => transfer(false)}
        />
      )}
      {modal}
    </>
  )
}

function RecipientField({
  people,
  value,
  busy,
  choose
}: {
  people: RecordRecipient[]
  value: string
  busy: boolean
  choose: (id: string) => void
}) {
  const label = 'Người nhận hồ sơ'
  if (!people.length) return <p role='status'>Chưa có người đủ quyền nhận hồ sơ.</p>
  if (people.length <= 3) {
    return (
      <section className={r.closeRecipient}>
        <strong>{label}</strong>
        <ChoiceBar
          label={label}
          layout='situation'
          items={people.map(({ id, name }) => ({ id, label: name }))}
          value={value}
          choose={choose}
          busy={busy}
        />
      </section>
    )
  }
  return (
    <label>
      {label}
      <SearchSelect value={value} disabled={busy} onChange={(e) => choose(e.target.value)}>
        <option value=''>Chọn người phụ trách</option>
        {people.map((person) => (
          <option value={person.id} key={person.id}>
            {person.name}
          </option>
        ))}
      </SearchSelect>
    </label>
  )
}

function Transfer({
  data,
  patient,
  viewer,
  control,
  dismiss
}: Pick<Props, 'data' | 'viewer' | 'control'> & { patient: string; dismiss: () => void }) {
  const { ask, modal } = useConfirmation(
    control.busy,
    [data.configVersion, data.epoch, data.recordId, data.recordVersion].join(':')
  )
  const [targets, set] = useState<RecordRecipient[]>()
  const [error, fail] = useState(false)
  const [attempt, retry] = useState(0)
  const [id, choose] = useState('')
  useEffect(() => {
    const signal = new AbortController()
    void medicalRecordApi
      .getTransferTargets(viewer, signal.signal)
      .then((targets) => {
        if (!signal.signal.aborted) set(targets)
      })
      .catch(() => {
        if (!signal.signal.aborted) fail(true)
      })
    return () => signal.abort()
  }, [viewer, attempt])
  const target = targets?.find((t) => t.id === id)
  function review(person: RecordRecipient) {
    ask({
      title: 'Chuyển hồ sơ cho ' + person.name + '?',
      message: patient + '. Bạn sẽ mất quyền xem hồ sơ này sau khi chuyển.',
      action: 'Xác nhận bàn giao',
      run: () =>
        void control.send(
          data,
          {
            action: 'TRANSFER_RECORD',
            visitId: data.visitId,
            visitVersion: data.visitVersion,
            current: { id: data.recordId, version: data.recordVersion },
            recipientId: person.id
          },
          'Đã bàn giao hồ sơ.'
        )
    })
  }
  return (
    <Sheet title='Bàn giao hồ sơ' dismiss={dismiss} busy={control.busy}>
      <strong>{patient}</strong>
      {error ? (
        <div role='alert'>
          Chưa tải được người nhận.{' '}
          <button
            onClick={() => {
              fail(false)
              retry((n) => n + 1)
            }}
          >
            Thử lại
          </button>
        </div>
      ) : !targets ? (
        <LoadingSkeleton variant='compact' label='Đang tải người nhận…' />
      ) : !targets.length ? (
        <p>Chưa có người khác đủ quyền nhận hồ sơ.</p>
      ) : targets.length <= 4 ? (
        <div className={r.recipients} role='group' aria-label='Người nhận bàn giao'>
          <h3>Chọn người nhận</h3>
          {targets.map((t) => (
            <button type='button' key={t.id} disabled={control.busy} onClick={() => review(t)}>
              {t.name}
              <span aria-hidden='true'>→</span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <label>
            Người nhận bàn giao
            <SearchSelect value={id} disabled={control.busy} onChange={(e) => choose(e.target.value)}>
              <option value=''>Chọn người nhận</option>
              {targets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </SearchSelect>
          </label>
          <Action busy={control.busy} disabled={!target} onClick={() => target && review(target)}>
            Chuyển hồ sơ
          </Action>
        </>
      )}
      {modal}
    </Sheet>
  )
}
