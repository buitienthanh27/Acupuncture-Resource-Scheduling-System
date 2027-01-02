import LoadingSkeleton from '../../components/LoadingSkeleton'
import PatientSummaryPanel, { PatientHeading } from '../../components/PatientSummaryPanel'
import { Icon } from '../resources/Art'
import usePatientActivity from '../../hooks/usePatientActivity'
import { participationRoles } from '../../utils/participationRoles'
import PatientImageActions from '../../components/PatientImageActions'
import LocalDateField from '../../components/LocalDateField'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { DeskModal } from '../Confirmation'
import { useConfirmation } from '../../hooks/useConfirmation'
import type { Session } from '../resources/resources'
import type { Job } from '../clinical/types'
import base from '../resources/Resources.module.css'
import {
  arrivalCommand,
  canCheckIn,
  canCompareBook,
  clock,
  commandBody,
  deskPost,
  deskProblem,
  deskRead,
  deskStamp,
  displayDay,
  localDay,
  states,
  type DeskState,
  type Person,
  type Visit
} from './web-desk'
import s from './WebDesk.module.css'

export function PersonPanel({
  person,
  outsideResults,
  user,
  state,
  can,
  busy,
  close,
  onVisit,
  run,
  compare,
  identityUpdated
}: {
  person: Person
  outsideResults?: boolean
  user: Session
  state: DeskState
  can: (action: string) => boolean
  busy: boolean
  close: () => void
  onVisit: (id: string) => void
  run: (command: ReturnType<typeof commandBody>) => Promise<boolean>
  compare: () => void
  identityUpdated: (version: number) => void
}) {
  const [range, showRange] = useState<string>()
  const [newYear, setNewYear] = useState(''),
    [editYear, showYearForm] = useState(false)
  const [numberMode, showNumberForm] = useState<'ADD' | 'CORRECT'>()
  const course = person.course
  const currentVisit = person.currentVisit
  const canEnter = canCheckIn(person, state, can)
  const canPreview = canCompareBook(person, state, can)
  const { ask, modal } = useConfirmation(
    busy,
    JSON.stringify([
      user.id,
      person.id,
      person.version,
      course?.id,
      course?.version,
      currentVisit?.id,
      state.epoch,
      state.configVersion,
      state.windowKey,
      canEnter,
      can('SUPPLEMENT_IDENTITY')
    ])
  )
  function admit() {
    ask({
      title: 'Xác nhận có mặt?',
      message: `${person.displayName} · ${person.internalCode}`,
      action: 'Tiếp nhận',
      run: () => void run(commandBody(state, arrivalCommand(person, state)))
    })
  }
  return (
    <aside tabIndex={-1} className={s.panel} aria-label='Hồ sơ bệnh nhân'>
      <div className={s.panelHeader}>
        <p className={s.context}>Đang xem hồ sơ{outsideResults && ' · Không có trong trang kết quả này'}</p>
        <PatientHeading code={person.internalCode} name={person.displayName}>
          <button disabled={busy} onClick={close} aria-label='Đóng hồ sơ'>
            <Icon name='close' />
          </button>
        </PatientHeading>
      </div>
      <div className={s.panelBody}>
        {currentVisit && can('READ_DETAIL') ? (
          <PatientSummaryPanel
            mode='profile'
            visitId={currentVisit.id}
            code={person.internalCode}
            fallback={<p>Lượt đang mở · {states[currentVisit.status] ?? currentVisit.status}</p>}
          />
        ) : (
          <p>{person.birthDate ? displayDay(person.birthDate) : (person.birthYear ?? 'Chưa rõ năm sinh')}</p>
        )}
        {person.phoneTail && <small>Điện thoại · •••• {person.phoneTail}</small>}
        {currentVisit && can('READ_DETAIL') && (
          <button className={base.primary} disabled={busy} onClick={() => onVisit(currentVisit.id)}>
            Mở lượt đang có
          </button>
        )}
        {!!person.needsBirthYear && <p className={s.subtle}>Có thể bổ sung năm sinh khi xác minh được.</p>}
        {person.needsBirthYear &&
          can('SUPPLEMENT_IDENTITY') &&
          can('LOOKUP') &&
          (editYear ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                ask({
                  title: 'Bổ sung năm sinh?',
                  message: `${person.displayName} · ${person.internalCode}`,
                  action: 'Lưu năm sinh',
                  run: () =>
                    void run(
                      commandBody(state, {
                        action: 'SUPPLEMENT_IDENTITY',
                        patientId: person.id,
                        patientVersion: person.version,
                        identityChecked: true,
                        birthYear: Number(newYear)
                      })
                    ).then((ok) => {
                      if (ok) showYearForm(false)
                    })
                })
              }}
            >
              <label>
                Năm sinh đã xác minh
                <input
                  type='number'
                  required
                  value={newYear}
                  min={1900}
                  max={Number(localDay.format(state.now).slice(0, 4))}
                  onChange={(e) => setNewYear(e.target.value)}
                />
              </label>
              <div className={s.actions}>
                <button type='submit' disabled={busy}>
                  Lưu năm sinh
                </button>
                <button type='button' onClick={() => showYearForm(false)} disabled={busy}>
                  Hủy
                </button>
              </div>
            </form>
          ) : (
            <button type='button' onClick={() => showYearForm(true)} disabled={busy}>
              Bổ sung năm sinh
            </button>
          ))}
        {(!currentVisit || !can('READ_DETAIL')) && course?.progress?.total != null && (
          <p>
            Liệu trình · Đã thực hiện {course.progress.completed}/{course.progress.total} buổi
          </p>
        )}
        {state.imageAccess && person.active && can('LOOKUP') && can('READ_DETAIL') && (
          <PatientImageActions
            key={user.id + ':' + person.id + ':' + person.version + ':' + state.configVersion}
            user={user}
            person={person}
            busy={busy}
          />
        )}
        {person.hasNumber && person.active && can('CORRECT_PATIENT_NUMBER') && can('LOOKUP') && can('READ_DETAIL') && (
          <button disabled={busy} onClick={() => showNumberForm('CORRECT')}>
            Đính chính căn cước
          </button>
        )}
        {person.hasNumber === false &&
          person.active &&
          can('SUPPLEMENT_IDENTITY') &&
          can('LOOKUP') &&
          can('READ_DETAIL') && (
            <button disabled={busy} onClick={() => showNumberForm('ADD')}>
              Bổ sung căn cước
            </button>
          )}
        {canEnter && (
          <div className={s.actions}>
            {canPreview && (
              <button className={base.primary} disabled={busy} onClick={compare}>
                Đối chiếu sổ
              </button>
            )}
            <button className={!canPreview ? base.primary : undefined} disabled={busy} onClick={admit}>
              {canPreview ? 'Tiếp nhận để rà chỉ định' : 'Tiếp nhận'}
            </button>
          </div>
        )}
        {can('LOOKUP') && can('READ_DETAIL') && (
          <div className={s.summary + ' ' + s.historyLinks}>
            <h3>Lịch sử đến</h3>
            <div className={s.actions}>
              {person.days?.map((day) => (
                <button key={day} onClick={() => showRange(day)}>
                  {displayDay(day)}
                </button>
              ))}
              <button onClick={() => showRange('all')}>Xem theo khoảng ngày</button>
            </div>
          </div>
        )}
      </div>
      {range && can('LOOKUP') && can('READ_DETAIL') && (
        <ActivityView
          key={person.id}
          user={user}
          person={person}
          now={state.now}
          range={range}
          close={() => showRange(undefined)}
        />
      )}
      {numberMode &&
        person.active &&
        can('LOOKUP') &&
        can('READ_DETAIL') &&
        can(numberMode === 'CORRECT' ? 'CORRECT_PATIENT_NUMBER' : 'SUPPLEMENT_IDENTITY') && (
          <NumberForm
            correcting={numberMode === 'CORRECT'}
            person={person}
            user={user}
            state={state}
            close={() => showNumberForm(undefined)}
            saved={(version) => {
              showNumberForm(undefined)
              identityUpdated(version)
            }}
          />
        )}
      {modal}
    </aside>
  )
}

function NumberForm({
  person,
  user,
  state,
  correcting,
  close,
  saved
}: {
  person: Person
  user: Session
  state: DeskState
  correcting: boolean
  close: () => void
  saved: (version: number) => void
}) {
  const [number, setNumber] = useState(''),
    [reason, setReason] = useState(''),
    [checked, setChecked] = useState(false)
  const [pending, wait] = useState(false),
    [error, fail] = useState('')
  const inFlight = useRef(false)
  const attempt = useRef<{ key: string; body: ReturnType<typeof commandBody> } | null>(null)
  const ready = /^\d{12}$/.test(number) && (!correcting || !!reason) && checked
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!ready || inFlight.current) return
    inFlight.current = true
    wait(true)
    fail('')
    const current = attempt.current ?? {
      key: crypto.randomUUID(),
      body: commandBody(state, {
        action: correcting ? 'CORRECT_PATIENT_NUMBER' : 'SUPPLEMENT_IDENTITY',
        patientId: person.id,
        patientVersion: person.version,
        identityChecked: true,
        nationalId: number,
        ...(correcting && { reason })
      })
    }
    attempt.current = current
    try {
      const result = await deskPost<{ value: { version: number } }>(user, 'flow', current.body, current.key)
      saved(result.value.version)
    } catch (e) {
      fail(deskProblem(e))
    } finally {
      inFlight.current = false
      wait(false)
    }
  }
  function dismiss() {
    if (!inFlight.current) close()
  }
  return (
    <DeskModal title={correcting ? 'Đính chính số căn cước' : 'Bổ sung số căn cước'} dismiss={dismiss}>
      <p>
        {person.displayName} · {person.internalCode}
      </p>
      <form className={s.dateForm} onSubmit={(e) => void submit(e)}>
        <label>
          Số đúng trên giấy tờ
          <input
            value={number}
            maxLength={12}
            pattern='[0-9]{12}'
            required
            inputMode='numeric'
            autoComplete='off'
            disabled={pending}
            onChange={(e) => {
              setNumber(e.target.value)
              attempt.current = null
            }}
          />
        </label>
        {correcting && (
          <label>
            Lý do
            <select
              value={reason}
              required
              disabled={pending}
              onChange={(e) => {
                setReason(e.target.value)
                attempt.current = null
              }}
            >
              <option value=''>Chọn lý do</option>
              <option value='ENTRY_ERROR'>Sai sót khi nhập</option>
              <option value='DOCUMENT_MISMATCH'>Giấy tờ đã xác minh khác số đang lưu</option>
            </select>
          </label>
        )}
        <label className={s.check}>
          <input type='checkbox' checked={checked} disabled={pending} onChange={(e) => setChecked(e.target.checked)} />{' '}
          Đã đối chiếu người bệnh và giấy tờ
        </label>
        {error && (
          <p className={s.warning} role='alert'>
            {error}
          </p>
        )}
        <div className={s.actions}>
          <button type='button' disabled={pending} onClick={dismiss}>
            Hủy
          </button>
          <button disabled={!ready || pending} type='submit'>
            {pending ? 'Đang lưu…' : correcting ? 'Lưu đính chính' : 'Lưu số căn cước'}
          </button>
        </div>
      </form>
    </DeskModal>
  )
}

export function ActivityView({
  user,
  person,
  now,
  range,
  close,
  visitId
}: {
  person: { id: string; internalCode: string; displayName: string; days?: string[] }
  user: Session
  now: number
  range: string
  close: () => void
  visitId?: string
}) {
  const patientId = person.id
  const start = range === 'all' ? localDay.format(now - 30 * 86400000) : range,
    end = range === 'all' ? localDay.format(now) : range
  const {
    range: { from, to },
    setRange,
    load,
    changed,
    offset,
    result,
    note,
    retry
  } = usePatientActivity(user, patientId, visitId, { from: start, to: end })
  const invalid = !!from && !!to && from > to
  return (
    <DeskModal title={visitId ? 'Chi tiết lượt trong lịch sử' : 'Lịch sử đến và thực hiện'} dismiss={close}>
      <div className={s.activityPerson}>
        <strong>{person.displayName}</strong> · {person.internalCode}
      </div>
      {!visitId && (
        <form
          className={s.dateForm}
          onSubmit={(e) => {
            e.preventDefault()
            if (!invalid && from && to) load()
          }}
        >
          {!!person.days?.length && (
            <div className={s.recent} role='group' aria-label='Ngày đến gần nhất'>
              {person.days.map((day) => (
                <button
                  key={day}
                  type='button'
                  aria-pressed={from === day && to === day && !changed}
                  onClick={() => load({ from: day, to: day })}
                >
                  {displayDay(day)}
                </button>
              ))}
            </div>
          )}
          <div className={s.fields}>
            <label>
              Từ ngày
              <LocalDateField
                type='date'
                required
                value={from}
                max={to}
                onValue={(value) => setRange({ from: value, to })}
              />
            </label>
            <label>
              Đến ngày
              <LocalDateField
                type='date'
                required
                min={from}
                value={to}
                onValue={(value) => setRange({ from, to: value })}
              />
            </label>
          </div>
          {invalid && <span role='alert'>Ngày kết thúc phải từ ngày bắt đầu trở đi.</span>}
          <button type='submit' disabled={!from || !to || invalid || (!changed && !result && !note)}>
            Xem khoảng ngày
          </button>
        </form>
      )}
      <div className={s.activity}>
        {changed ? null : note ? (
          <div role='alert'>
            {note}
            {retry && (
              <button type='button' onClick={retry}>
                Tải lại
              </button>
            )}
          </div>
        ) : !result ? (
          <LoadingSkeleton variant='detail' label='Đang tải lịch sử…' />
        ) : result.items.length === 0 ? (
          <span role='status'>Chưa có lượt trong khoảng đã chọn.</span>
        ) : (
          <ul className={s.history}>
            {result.items.map((row) => (
              <li key={row.visitId}>
                <div className={s.visitHeading}>
                  <strong>
                    {displayDay(row.day)} · {clock.format(row.arrivedAt)}
                  </strong>
                  <span>{row.status === 'COMPLETED' ? 'Đã hoàn tất lượt' : (states[row.status] ?? row.status)}</span>
                </div>
                {row.discharge && (
                  <p className={s.discharge}>
                    <strong>Đợt {row.discharge.courseNo} · Đã ghi ra viện</strong>
                    <span>
                      <time dateTime={new Date(row.discharge.at).toISOString()}>
                        {clock.format(row.discharge.at)} · {displayDay(localDay.format(row.discharge.at))}
                      </time>
                      {row.discharge.by && <> · Người ghi {row.discharge.by}</>}
                    </span>
                  </p>
                )}
                {row.exam && (
                  <p>
                    Người khám {row.exam.name ?? '—'} · {clock.format(row.exam.start)}
                    {row.exam.end ? `–${clock.format(row.exam.end)}` : ''}
                  </p>
                )}
                {row.procedures.map((p) => (
                  <div className={s.execution} key={p.executionId}>
                    <b>{p.name}</b>
                    {p.status === 'INTERRUPTED' && <strong> · Gián đoạn</strong>}
                    {p.participants.map((part, index) => (
                      <div key={index}>
                        <span>
                          {part.name} · {participationRoles[part.role] ?? part.role}
                        </span>
                        <time>
                          {clock.format(part.start)}–{clock.format(part.end)}
                        </time>
                      </div>
                    ))}
                  </div>
                ))}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className={s.pagination}>
        <button onClick={close}>Đóng</button>
        {!visitId && !changed && result && (offset > 0 || result.hasMore) && (
          <>
            <button disabled={!offset} onClick={() => load({ from, to }, offset - 25)}>
              Trang trước
            </button>
            <button disabled={!result.hasMore} onClick={() => load({ from, to }, offset + 25)}>
              Trang sau
            </button>
          </>
        )}
      </div>
    </DeskModal>
  )
}

export function VisitPanel({
  visit,
  user,
  busy,
  can,
  close,
  next,
  reload,
  refresh,
  run
}: {
  visit: { visitId: string; displayName: string; internalCode: string }
  user: Session
  busy: boolean
  can: (action: string) => boolean
  close: () => void
  next: () => void
  reload: Job[] | undefined
  refresh: () => void
  run: (command: ReturnType<typeof commandBody>) => Promise<boolean>
}) {
  const [detail, set] = useState<Visit>(),
    [notice, report] = useState(''),
    [sending, send] = useState(false)
  const [correct, setCorrect] = useState(false),
    [reason, setReason] = useState('')
  const [verification, setVerification] = useState<'FORGOT_BOOK' | 'OUTSIDE_ORDER' | ''>('')
  const [verificationSource, setVerificationSource] = useState('')
  const [systolic, high] = useState(''),
    [diastolic, low] = useState('')
  const [reviewRequired, requireReview] = useState(false)
  const [measurementBase, bindMeasurement] = useState<string>()
  const [dialogBase, bindDialog] = useState<string>()
  const inFlight = useRef(false)
  const measurementKey = useRef<string | null>(null)
  const canVerifyBook = detail?.mayVerifyForgottenBook ?? !!detail?.prior
  const canCompare =
    detail?.state === 'PENDING_ORDER_DETAILS' &&
    !detail.reviewStatus &&
    (!detail.over || detail.overrunApproved) &&
    can('REUSE_ORDER')
  const scope = JSON.stringify([
    user.id,
    visit.visitId,
    detail?.epoch,
    detail?.configVersion,
    detail?.windowKey,
    detail?.visitVersion,
    detail?.state,
    detail?.measured
  ])
  const canMeasure = !!detail && !detail.measured && detail.canMeasure && can('MEASURE')
  useEffect(() => {
    if (canMeasure || !detail) return
    high('')
    low('')
    requireReview(false)
    bindMeasurement(undefined)
    measurementKey.current = null
  }, [canMeasure, detail])
  const canCorrect =
    !!detail &&
    !detail.measured &&
    can('CORRECT_OWN_RECEPTION') &&
    ['WAITING_INITIAL_EXAM', 'PENDING_ORDER_DETAILS', 'PENDING_EXTERNAL'].includes(detail.state)
  const canRequest = !!detail?.mayRequestOrderVerification && !detail.reviewStatus && can('REQUEST_ORDER_VERIFICATION')
  const staleMeasurement = !!measurementBase && measurementBase !== scope && !!(systolic || diastolic || reviewRequired)
  const mismatch =
    !!detail &&
    ((correct && !canCorrect) || (verification && (!canRequest || (verification === 'FORGOT_BOOK' && !canVerifyBook))))
  const changed = dialogBase !== scope
  const invalidated = () => report('Lượt đã thay đổi. Kiểm tra lại trước khi xác nhận.')
  const { ask, modal } = useConfirmation(
    busy || sending,
    JSON.stringify([
      scope,
      detail?.prior?.sourceOrderId,
      detail?.prior?.sourceVersion,
      detail?.prior?.completed,
      detail?.prior?.total,
      detail?.reviewStatus?.id,
      detail?.reviewStatus?.version,
      detail?.reviewStatus?.status,
      canCompare,
      can('DEFER')
    ]),
    invalidated
  )
  useEffect(() => {
    if (!mismatch) return
    setCorrect(false)
    setReason('')
    setVerification('')
    setVerificationSource('')
    report('Lượt đã thay đổi. Kiểm tra lại trước khi xác nhận.')
  }, [mismatch])
  useEffect(() => {
    const controller = new AbortController()
    void deskRead<Visit>(user, 'flow/' + visit.visitId, controller.signal)
      .then((row) => {
        if (controller.signal.aborted) return
        if (row.visitId !== visit.visitId || row.position !== 'RECEPTION') throw new Error('Visit mismatch')
        set(row)
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          set(undefined)
          report(deskProblem(e))
        }
      })
    return () => controller.abort()
  }, [user, visit.visitId, reload])
  async function measure(event: FormEvent) {
    event.preventDefault()
    if (!detail || !canMeasure || staleMeasurement || busy || inFlight.current) return
    inFlight.current = true
    send(true)
    report('')
    measurementKey.current ??= crypto.randomUUID()
    try {
      await deskPost(
        user,
        'visits/' + visit.visitId + '/measurement',
        {
          ...deskStamp(detail),
          version: detail.visitVersion,
          confirmed: true,
          systolic: systolic ? Number(systolic) : undefined,
          diastolic: diastolic ? Number(diastolic) : undefined,
          reviewRequired: reviewRequired || undefined
        },
        measurementKey.current
      )
      set({ ...detail, measured: true })
      next()
    } catch (e) {
      report(deskProblem(e))
    } finally {
      inFlight.current = false
      send(false)
      refresh()
    }
  }
  async function correctReception(event: FormEvent) {
    event.preventDefault()
    if (!detail || !canCorrect || changed || busy || !reason.trim() || inFlight.current) return
    inFlight.current = true
    send(true)
    report('')
    try {
      const body = commandBody(detail, {
        action: 'CORRECT_OWN_RECEPTION',
        visitId: visit.visitId,
        visitVersion: detail.visitVersion,
        reason: reason.trim()
      })
      await deskPost(user, 'flow', body, crypto.randomUUID())
      next()
    } catch (e) {
      report(deskProblem(e))
    } finally {
      inFlight.current = false
      send(false)
      refresh()
    }
  }
  return (
    <aside tabIndex={-1} className={s.panel} aria-label='Chi tiết lượt'>
      <div className={s.panelHeader}>
        <PatientHeading code={visit.internalCode} name={visit.displayName}>
          <button disabled={sending} onClick={close} aria-label='Đóng lượt'>
            <Icon name='close' />
          </button>
        </PatientHeading>
      </div>
      <div className={s.panelBody}>
        {notice && (
          <p role='alert' className={s.warning}>
            {notice}
          </p>
        )}
        {detail ? (
          <>
            {can('READ_DETAIL') && (
              <PatientSummaryPanel
                mode='visit'
                visitId={visit.visitId}
                code={visit.internalCode}
                fallback={<span>{states[detail.state] ?? detail.state}</span>}
              />
            )}
            <p>{detail.measured ? 'Đã đo huyết áp' : 'Chưa xác nhận đo huyết áp'}</p>
            {!!detail.over && detail.total != null && (
              <p className={detail.overrunApproved ? s.subtle : s.warning} role='status'>
                Dự kiến {detail.next}/{detail.total} buổi · Vượt {detail.over}.
                {detail.overrunApproved
                  ? ' Điều phối đã xác nhận cho lượt này.'
                  : ' Chờ Điều phối xác nhận cho lượt này.'}
              </p>
            )}
            {detail.orderVerification && (
              <p className={s.warning} role='status'>
                {detail.orderVerification.kind === 'FORGOT_BOOK'
                  ? 'Quên sổ · Chờ bác sĩ xác minh'
                  : 'Phiếu ngoài · Chờ bác sĩ đối chiếu'}
              </p>
            )}
            {detail.screeningPending && (
              <p className={s.warning} role='status'>
                Chờ bác sĩ phụ trách xác nhận sau khi đo.
              </p>
            )}
            {detail.reviewStatus && (
              <p className={s.subtle}>
                {detail.reviewStatus.status === 'DECLINED'
                  ? 'Bác sĩ không phê duyệt'
                  : detail.reviewStatus.status === 'READY'
                    ? 'Đã duyệt · Chờ ký chỉ định'
                    : 'Chờ xử lý duyệt chuyên môn'}
              </p>
            )}
            {canCompare && detail.needsOrderReview && (
              <p className={s.warning} role='status'>
                Chỉ định cũ cần bác sĩ kiểm tra lại.
              </p>
            )}
            {canCompare && detail.prior && (
              <section className={s.summary} aria-label='Chỉ định trước để đối chiếu'>
                <h3>Chỉ định lần trước</h3>
                <p>{detail.prior.services.filter(Boolean).join(' · ')}</p>
                {detail.prior.total !== null && (
                  <p>
                    Đã thực hiện {detail.prior.completed}/{detail.prior.total} buổi
                  </p>
                )}
                <button
                  disabled={busy || sending}
                  onClick={() => {
                    const prior = detail.prior
                    if (!prior) return
                    ask({
                      title: 'Xác nhận sổ đang khớp?',
                      message: `${visit.displayName} · ${visit.internalCode}. Dùng chỉ định vừa xem cho lượt đã mở.`,
                      action: 'Dùng chỉ định theo sổ',
                      run: () =>
                        void run(
                          commandBody(detail, {
                            action: 'REUSE_ORDER',
                            visitId: visit.visitId,
                            visitVersion: detail.visitVersion,
                            matchedBook: true,
                            sourceOrderId: prior.sourceOrderId,
                            sourceVersion: prior.sourceVersion
                          })
                        )
                    })
                  }}
                >
                  Dùng chỉ định theo sổ
                </button>
              </section>
            )}
            {canMeasure && (
              <form
                className={s.measure}
                onSubmit={(e) => void measure(e)}
                onChange={() => {
                  if (!staleMeasurement) bindMeasurement(scope)
                }}
              >
                <div className={s.fields}>
                  <label>
                    Tâm thu
                    <input
                      type='number'
                      min={1}
                      max={2147483647}
                      value={systolic}
                      onChange={(e) => {
                        high(e.target.value)
                        measurementKey.current = null
                      }}
                    />
                  </label>
                  <label>
                    Tâm trương
                    <input
                      type='number'
                      min={1}
                      max={2147483647}
                      value={diastolic}
                      onChange={(e) => {
                        low(e.target.value)
                        measurementKey.current = null
                      }}
                    />
                  </label>
                </div>
                <small>Hai số đo không bắt buộc.</small>
                <label className={s.check}>
                  <input
                    type='checkbox'
                    checked={reviewRequired}
                    onChange={(e) => {
                      requireReview(e.target.checked)
                      measurementKey.current = null
                    }}
                  />{' '}
                  Cần bác sĩ xem lại
                </label>
                {staleMeasurement && (
                  <p role='alert' className={s.warning}>
                    Lượt đã thay đổi. Kiểm tra lại số đo.
                    <button
                      type='button'
                      disabled={busy || sending}
                      onClick={() => {
                        measurementKey.current = null
                        bindMeasurement(scope)
                      }}
                    >
                      Đã đối chiếu
                    </button>
                  </p>
                )}
                <button disabled={busy || sending || staleMeasurement} className={base.primary}>
                  Xác nhận đã đo
                </button>
              </form>
            )}
            <div className={s.actions}>
              <button disabled={sending} onClick={next}>
                Khách tiếp theo
              </button>
              {canRequest && (
                <button
                  disabled={sending || busy}
                  onClick={() => {
                    bindDialog(scope)
                    setVerification(canVerifyBook ? 'FORGOT_BOOK' : 'OUTSIDE_ORDER')
                    setVerificationSource('')
                  }}
                >
                  Gửi bác sĩ xác minh
                </button>
              )}
              {can('DEFER') &&
                detail.reviewStatus?.status === 'DECLINED' &&
                detail.state === 'PENDING_ORDER_DETAILS' && (
                  <button
                    disabled={sending || busy}
                    onClick={() => {
                      const review = detail.reviewStatus!
                      ask({
                        title: 'Xác nhận người bệnh đã ra về?',
                        message: visit.internalCode + ' · Kết thúc lượt này và giữ kết quả khám.',
                        action: 'Xác nhận đã ra về',
                        run: () =>
                          void run(
                            commandBody(detail, {
                              action: 'REVIEW_DEPARTURE',
                              visitId: visit.visitId,
                              visitVersion: detail.visitVersion,
                              reviewId: review.id,
                              reviewVersion: review.version,
                              confirmed: true
                            })
                          )
                      })
                    }}
                  >
                    Người bệnh đã ra về
                  </button>
                )}
              {can('DEFER') &&
                detail.reviewStatus?.status !== 'DECLINED' &&
                [
                  'WAITING_INITIAL_EXAM',
                  'PENDING_EXTERNAL',
                  'PENDING_ORDER_DETAILS',
                  'QUEUED_FOR_BED',
                  'TEMPORARILY_ABSENT'
                ].includes(detail.state) && (
                  <button
                    disabled={sending || busy}
                    onClick={() =>
                      ask({
                        title: 'Hẹn bệnh nhân sang ca khác?',
                        message: `${visit.displayName} · ${visit.internalCode}. Lượt này sẽ chuyển sang Hẹn quay lại.`,
                        action: 'Xác nhận hẹn lại',
                        run: () =>
                          void run(
                            commandBody(detail, {
                              action: 'DEFER',
                              visitId: visit.visitId,
                              visitVersion: detail.visitVersion
                            })
                          )
                      })
                    }
                  >
                    Hẹn ca khác
                  </button>
                )}
              {canCorrect && (
                <button
                  disabled={busy || sending}
                  onClick={() => {
                    bindDialog(scope)
                    setReason('')
                    setCorrect(true)
                  }}
                >
                  Đánh dấu nhận nhầm
                </button>
              )}
            </div>
          </>
        ) : (
          !notice && <LoadingSkeleton variant='detail' label='Đang tải lượt…' />
        )}
      </div>
      {verification && detail && !mismatch && (
        <DeskModal
          title='Gửi yêu cầu xác minh'
          dismiss={() => {
            if (!busy) setVerification('')
          }}
        >
          <form
            className={s.dateForm}
            onSubmit={(event) => {
              event.preventDefault()
              if (!verificationSource.trim() || busy || sending || changed || !canRequest) return
              void run(
                commandBody(detail, {
                  action: 'REQUEST_ORDER_VERIFICATION',
                  visitId: visit.visitId,
                  visitVersion: detail.visitVersion,
                  kind: verification,
                  source: verificationSource.trim()
                })
              ).then((ok) => {
                if (ok) setVerification('')
              })
            }}
          >
            <label>
              Trường hợp
              <select value={verification} onChange={(e) => setVerification(e.target.value as typeof verification)}>
                {canVerifyBook && <option value='FORGOT_BOOK'>Quên sổ khám</option>}
                <option value='OUTSIDE_ORDER'>Phiếu chỉ định ngoài</option>
              </select>
            </label>
            <label>
              Nguồn đối chiếu
              <input
                required
                maxLength={64}
                value={verificationSource}
                onChange={(e) => setVerificationSource(e.target.value)}
                placeholder={
                  verification === 'FORGOT_BOOK' ? 'Thông tin đã đối chiếu tại quầy' : 'Đơn vị phát hành hoặc mã phiếu'
                }
              />
            </label>
            <div className={s.actions}>
              <button type='button' disabled={busy} onClick={() => setVerification('')}>
                Hủy
              </button>
              {changed && <p role='alert'>Lượt đã đổi. Đóng và mở lại để đối chiếu.</p>}
              <button className={base.primary} disabled={busy || sending || changed || !verificationSource.trim()}>
                Gửi xác minh
              </button>
            </div>
          </form>
        </DeskModal>
      )}
      {correct && detail && !mismatch && (
        <DeskModal
          title='Đánh dấu nhận nhầm'
          dismiss={() => {
            if (!sending) setCorrect(false)
          }}
        >
          <p>Lượt sẽ được gỡ khỏi danh sách có mặt và lưu lại để đối chiếu.</p>
          <form className={s.dateForm} onSubmit={(e) => void correctReception(e)}>
            <label>
              Lý do
              <input value={reason} required maxLength={255} onChange={(e) => setReason(e.target.value)} />
            </label>
            {notice && (
              <p role='alert' className={s.warning}>
                {notice}
              </p>
            )}
            <div className={s.actions}>
              <button type='button' disabled={sending} onClick={() => setCorrect(false)}>
                Hủy
              </button>
              {changed && <p role='alert'>Lượt đã đổi. Đóng và mở lại để đối chiếu.</p>}
              <button disabled={busy || sending || changed || !reason.trim()}>
                {sending ? 'Đang lưu…' : 'Xác nhận nhận nhầm'}
              </button>
            </div>
          </form>
        </DeskModal>
      )}
      {modal}
    </aside>
  )
}
