import LoadingSkeleton from '../../components/LoadingSkeleton'
import PatientSummaryPanel from '../../components/PatientSummaryPanel'
import WorkstationHeader from '../../components/WorkstationHeader'
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useSaveNotice } from '../../hooks/useNotify'
import { useDraft } from '../../hooks/useDraft'
import { useEditorState } from '../account/EditorMemory'
import { completeExit } from '../account/completion-exit'
import { useConfirmation } from '../../hooks/useConfirmation'
import { Icon } from '../resources/Art'
import { ApiError, request } from '../resources/api'
import type { Session } from '../resources/resources'
import base from '../resources/Resources.module.css'
import { Guidance } from './Guidance'
import { CourseRecord, doctorTask } from '../../components/CourseRecord'
import { sendClinical } from '../../apis/clinical.api'
import { Running } from './Workspace'
import IntakeGate from '../../components/IntakeGate'
import useClinicalRead from '../../hooks/useClinicalRead'
import { ShiftHours } from './ShiftHours'
import w from './Work.module.css'
import { Technician, TechnicianExit } from './Technician'
import { canExitWithStep } from './technicianSteps'
import { CompletionExitStatus } from './CompletionExitStatus'
import AssignedQueue from '../../components/AssignedQueue'
import { time } from './types'
import type {
  Action,
  Board,
  Control,
  Detail,
  Job,
  ManualPreview,
  Preview,
  ReviewQueue as Queue,
  Send,
  Stamp,
  Station
} from './types'
import s from './Clinical.module.css'

const Doctor = lazy(() => import('./Doctor').then((m) => ({ default: m.Doctor })))
const Dispatch = lazy(() => import('./Dispatch').then((m) => ({ default: m.Dispatch })))
const ReviewQueue = lazy(() => import('./ReviewQueue').then((m) => ({ default: m.ReviewQueue })))
const PaperCourse = lazy(() => import('./PaperCourse').then((m) => ({ default: m.PaperCourse })))
const MedicalRecords = lazy(() => import('../../pages/MedicalRecords'))

const stalePlanMessage = 'Phương án đã đổi'
const messages: Record<string, string> = {
  INVALID_PROXY: 'Kiểm tra người thực hiện và giờ hoàn tất trước khi ghi thay.',
  INVALID_ACTUAL_TIME: 'Giờ thực tế phải nằm trong khoảng của công đoạn đang thực hiện.',
  NO_EXAM_PAIR: 'Chưa có cặp bàn và bác sĩ phù hợp. Lượt tiếp tục chờ khám. Kiểm tra lịch hoặc đổi lựa chọn.',
  STALE_REVISION: 'Dữ liệu đã thay đổi. Kiểm tra bản mới trước khi xác nhận lại.',
  RECORD_NOT_READY: 'Hồ sơ chưa đủ điều kiện. Kiểm tra quyết định kết thúc và yêu cầu bổ sung.',
  EXECUTION_REVIEW_PENDING: 'Dữ liệu thực hiện đã thay đổi. Kiểm lại trước khi ghi ra viện.',
  CLOSURE_PAPER_PENDING: 'Hồ sơ cần đối chiếu lại giấy kết thúc trước khi ghi.',
  INVALID_CLOSURE: 'Kiểm tra hình thức kết thúc, người ký, ngày ký và nội dung trên bản giấy.',
  REPLY_PENDING: 'Đang chờ bác sĩ bổ sung. Chưa thể gửi thêm yêu cầu.',
  COURSE_WORK_OPEN: 'Đợt còn việc chưa hoàn tất. Đối chiếu lại trước khi xác nhận.',
  WORK_NOT_FOUND: 'Lượt đã đổi người phụ trách hoặc kết thúc. Danh sách đang được cập nhật.',
  EARLY_COMPLETION_REASON: 'Cần ghi lý do nếu hoàn tất trước thời lượng dự kiến.',
  INVALID_STEP: 'Chưa thể thực hiện bước này. Kiểm tra pha máy và thời gian đệm.',
  RECHECK_REQUIRED: 'Điều kiện đã thay đổi. Cần kiểm tra lại chỉ định và phân công.',
  EMPLOYEE_UNAVAILABLE: 'Nhân viên chưa rảnh hoặc không còn đủ năng lực cho toàn bộ pha.',
  INVALID_DATA: 'Kiểm tra dữ liệu, nhóm bệnh chính và cặp thủ thuật được phép.',
  CATEGORY_REVIEW_REQUIRED: 'Cần ghi kết quả rà nhóm trước khi ký đổi nhóm bệnh.',
  CLINICAL_REVIEW_PENDING: 'Cần hoàn tất phần duyệt chuyên môn trước khi ký.',
  REVIEW_ALREADY_OPEN: 'Bản chỉ định này đã ở hàng chờ.',
  REVIEW_NEEDS_NEW_EVIDENCE: 'Bổ sung căn cứ mới trước khi gửi lại.',
  REVIEW_NOT_REQUIRED: 'Bản chỉ định này chưa có nội dung cần gửi duyệt.',
  DIAGNOSIS_REVIEW: 'Kiểm tra kết quả rà chuỗi mã, căn cứ và lý do trước khi ký.',
  SOURCE_REQUIRED: 'Cần bác sĩ đối chiếu phiếu gốc trước khi ký.',
  INVALID_WINDOW: 'Giờ mới phải còn trong ngày và không trùng ca kế tiếp.',
  OUTSIDE_WINDOW: 'Không đủ thời gian trong ca. Kiểm tra lại lịch làm việc.',
  ORDER_PROCEDURE_LIMIT: 'Số mục thủ thuật vượt giới hạn của chính sách hiện hành.',
  PROCEDURE_LIMIT: 'Có thủ thuật đã đạt giới hạn. Cần bác sĩ rà lại chỉ định.',
  COURSE_OVERRUN: 'Lượt vượt số buổi cần xác nhận lại trước khi phân hoặc bắt đầu.',
  HISTORY_REVIEW: 'Cần rà lại lịch sử điều trị trước khi tiếp tục.',
  RECIPIENT_UNAVAILABLE: 'Người nhận không còn sẵn sàng. Kiểm tra lại phân công.',
  ALREADY_MEASURED: 'Lượt này đã ghi nhận đo huyết áp. Kiểm tra dữ liệu mới.',
  GUIDANCE_REQUIRED: 'Lượt đang chờ hoàn tất hướng dẫn.',
  MEASUREMENT_REQUIRED: 'Cần xác nhận đã đo huyết áp trước khi phân giường.',
  PRIORITY_CONFLICT: 'Còn lượt đến trước có thể xếp ngay. Kiểm tra lại thứ tự phục vụ.',
  QUEUE_PRIORITY: 'Thứ tự hàng chờ vừa thay đổi. Vui lòng chọn lại lượt.',
  NOT_ELIGIBLE: 'Lượt chưa đủ điều kiện phân giường.',
  AUTO_SUSPENDED: 'Chờ người được cấp quyền xác nhận tiếp tục sau sự cố.',
  RESOURCE_CONFLICT: 'Giường, máy hoặc nhân viên vừa bận. Kiểm tra lại lịch.',
  BED_AWAITING_CLEANUP: 'Chưa hết thời gian vệ sinh giường.',
  FORBIDDEN: 'Vị trí hiện tại không có quyền thực hiện thao tác này.'
}
export function Clinical({
  user,
  items,
  failed,
  refresh,
  tick,
  locking,
  logout,
  endSession,
  account,
  error,
  changeRole,
  names
}: {
  user: Session
  items: Job[] | undefined
  failed: boolean
  refresh: () => void
  tick: number
  locking: boolean
  logout: () => void
  endSession: () => void
  account: ReactNode
  error: string
  changeRole: (position: string) => void
  names: Record<string, string>
}) {
  const position = user.position!
  const [selection, select] = useEditorState('clinical-visit-' + position, '')
  const [draft, edit] = useEditorState('clinical-dirty-' + position, false)
  const [pending, writing] = useState(false)
  const busy = locking || pending
  const inFlight = useRef(false)
  const [notice, report] = useSaveNotice()
  const [staleReview, setStaleReview] = useState('')
  const { ask, modal } = useConfirmation(busy)
  useDraft(draft, busy)
  useEffect(() => {
    if (!draft && !busy) return
    const leave = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', leave)
    return () => window.removeEventListener('beforeunload', leave)
  }, [draft, busy])
  const board = position === 'DISPATCH'
  const guide = position === 'GUIDE'
  const doctor = position === 'DOCTOR'
  const [shared, showShared] = useState(false)
  const [finishedCount, finish] = useState(0)
  const [paper, showPaper] = useState(false)
  const queue = useClinicalRead<Queue>(user, doctor ? 'clinical-reviews' : '', items, tick, messages)
  const records = position === 'RECORDS'
  const layout = board ? 'dispatch' : doctor ? 'doctor' : records ? 'records' : guide ? 'guide' : 'technician'
  const root = useClinicalRead<Board | Station>(user, 'flow', items, tick, messages)
  const canAssignCheck = board && root?.data?.actions?.includes('ASSIGN_RECORD_CHECK')
  const allowedPaper =
    canAssignCheck ||
    (board && root?.data?.actions?.some((a) => a === 'CLOSE_WITH_PAPER' || a === 'CORRECT_CLOSURE_PAPER'))
  const station = !board ? (root?.data as Station | undefined) : undefined
  const jobs = [...new Map((items ?? []).map((j) => [j.visitId, j])).values()]
  if (!board)
    for (const next of station?.followUp ?? []) {
      if (jobs.some((j) => j.visitId === next.visitId)) continue
      const task =
        doctor && station
          ? doctorTask(station, next.status)
          : next.status === 'OLD_CLEANUP'
            ? { kind: 'PHASE', next: 'Vệ sinh giường cũ' }
            : next.status === 'AWAITING_CLEANUP'
              ? { kind: 'PHASE', next: 'Trả giường' }
              : null
      if (task)
        jobs.push({
          id: next.visitId,
          visitId: next.visitId,
          patientName: next.patientName || next.patientCode,
          patientCode: next.patientCode,
          measured: next.measured === true,
          services: [],
          ...task,
          reminder: false,
          status: next.status,
          version: 0,
          visitVersion: 0
        })
    }
  // The queue groups by visit. Keep a due step visible even when the last step is still planned.
  if (position === 'TECHNICIAN') {
    const rank = (j: Job) =>
      j.pending || j.reminder ? 4 : j.status === 'PAUSED' ? 3 : j.status === 'IN_PROGRESS' ? 2 : 1
    const priority = new Map<string, Job>()
    for (const row of items ?? []) {
      const previous = priority.get(row.visitId)
      if (!previous || rank(row) > rank(previous)) priority.set(row.visitId, row)
    }
    jobs.forEach((job, i) => {
      jobs[i] = priority.get(job.visitId) ?? job
    })
  }
  if (records)
    for (const item of station?.assignedDrafts ?? [])
      jobs.unshift({
        ...item,
        id: item.visitId,
        status: 'REQUESTED',
        next: 'Nhập nháp theo sổ',
        services: [],
        measured: false,
        kind: 'BOOK',
        reminder: false
      })
  const target = jobs.find((j) => j.visitId === selection)
  const isRecord = target?.kind === 'RECORD' || target?.kind === 'BOOK'
  const detail = useClinicalRead<Detail>(
    user,
    board || guide || !target ? '' : 'flow/' + target.visitId,
    items,
    tick,
    messages
  )
  const source =
    target && detail?.data?.visitId === target.visitId && detail.data.position === position ? detail.data : undefined
  // Follow-up items synthesized from the station have no worklist revision (version 0).
  const changedJob =
    !!target &&
    !!source &&
    target.version > 0 &&
    ((target.kind === 'EXAM' && source.examVersion != null && target.version !== source.examVersion) ||
      (target.kind === 'PHASE' && source.sessionVersion != null && target.version !== source.sessionVersion) ||
      (target.kind === 'RECORD' && (target.id !== source.recordId || target.version !== source.recordVersion)) ||
      (target.kind === 'BOOK' && target.version !== source.assistance?.version))
  const missing = selection && !target && !!items && !board
  useEffect(() => {
    if (missing) edit(false)
  }, [missing, edit])
  const preview = useCallback<Preview>(
    (revision, choice, signal) =>
      request<ManualPreview>('flow/manual-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': user.csrfToken, 'X-ClinicFlow-Viewer': user.id },
        body: JSON.stringify({ revision, choice }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(12000)])
      }),
    [user.csrfToken, user.id]
  )
  // The new roster and manual revision arrive together, triggering one read per active view.
  const refreshAll = refresh
  const send: Send = async (source, command, message) => {
    if (busy || inFlight.current) return false
    inFlight.current = true
    writing(true)
    report('')
    setStaleReview('')
    const { action } = command
    try {
      await sendClinical(user, source, command)
      if (action === 'CLEAN' || action === 'SIGN_ORDER') finish((n) => n + 1)
      if (
        [
          'SUBMIT_DRAFT',
          'CLARIFY_DRAFT',
          'SIGN_ORDER',
          'CLEAN',
          'APPROVE_RESUME',
          'APPROVE_DAY',
          'CLOSE_COURSE',
          'SUBMIT_DETAIL',
          'RESOLVE_RECORD_CHECK',
          'DISCHARGE',
          'TRANSFER_RECORD'
        ].includes(action) ||
        (action === 'COMPLETE_RECORD' && command.discharge === true)
      ) {
        select('')
        edit(false)
      }
      if (
        [
          'FINISH_PENDING',
          'SUPPLEMENT',
          'REQUEST_DETAIL',
          'RETURN_CLOSURE_PAPER',
          'REVIEW_CLOSURE_PAPER',
          'REVIEW_EXECUTION'
        ].includes(action)
      )
        edit(false)
      report(message, true)
      return true
    } catch (e) {
      if (e instanceof ApiError && e.code === 'STALE_REVISION' && action === 'ALLOCATE') report(stalePlanMessage)
      else if (e instanceof ApiError && e.code === 'STALE_REVISION' && action === 'DECIDE_CLINICAL_REVIEW')
        setStaleReview('reviewId' in command ? String(command.reviewId) : '')
      else if (e instanceof ApiError && e.status < 500)
        report(messages[e.code] ?? 'Thao tác chưa được chấp nhận. Đối chiếu lại trạng thái hiện tại.')
      // These forms own their pending receipt and retire it only after a fresh read.
      else if (!['INTERRUPT', 'CLOSE_WITH_PAPER', 'CORRECT_CLOSURE_PAPER'].includes(action)) {
        report('Chưa nhận được phản hồi. Hãy kiểm tra trạng thái mới trước khi thực hiện lại.')
      }
      return false
    } finally {
      inFlight.current = false
      writing(false)
      refreshAll()
    }
  }
  function leave(next: () => void) {
    if (busy) return
    if (!draft || missing) return next()
    ask({
      title:
        board && !paper
          ? 'Bỏ phân công đang chọn?'
          : isRecord || paper
            ? 'Bỏ nội dung hồ sơ?'
            : shared
              ? 'Bỏ kết quả đang nhập?'
              : 'Bỏ chỉ định đang nhập?',
      message:
        board && !paper
          ? 'Các lựa chọn và lý do chưa được lưu.'
          : isRecord || paper
            ? 'Nội dung chưa gửi sẽ mất khi rời hồ sơ.'
            : shared
              ? 'Căn cứ và lý do chưa được lưu.'
              : 'Các thay đổi chưa ký sẽ mất khi chuyển khỏi lượt này.',
      action: 'Bỏ thay đổi',
      cancel: 'Tiếp tục nhập',
      danger: true,
      run: () => {
        edit(false)
        next()
      }
    })
  }
  function confirmExit(source: Stamp, command: Action) {
    if (busy || inFlight.current || !leaving) return
    inFlight.current = true
    writing(true)
    void completeExit(user, leaving.key, {
      command,
      expectedRecoveryEpoch: source.epoch,
      expectedConfigVersion: source.configVersion
    }).catch(() => {
      inFlight.current = false
      writing(false)
      report('Chưa thể bảo vệ phiên trên trình duyệt này. Kiểm tra cài đặt lưu trữ.')
    })
  }
  function pick(id: string) {
    if (id !== selection)
      leave(() => {
        select(id)
        report('')
        edit(false)
      })
  }
  const other =
    station?.timers?.filter((t) => t.visitId !== selection && jobs.some((j) => j.visitId === t.visitId)) ?? []
  const stationControl: Control = { busy: busy || !!root?.refreshing, send, refresh: refreshAll }
  // A roster refresh for another visit must not disable a tap on the current one.
  const staleVisit =
    !!detail &&
    (detail.tick !== tick ||
      changedJob ||
      (!!target && !!source && target.visitVersion > 0 && target.visitVersion !== source.visitVersion))
  const controls: Control = { busy: busy || staleVisit, send, refresh: refreshAll }
  const reviewNeedsAttention = shared && staleReview && queue?.data?.items.some((row) => row.id === staleReview)
  const needsRecheck = !!detail?.data && detail.tick === tick && !detail.refreshing && (staleVisit || !source)
  const warning =
    error ||
    notice ||
    (reviewNeedsAttention && 'Yêu cầu đã thay đổi. Kiểm tra bản mới trước khi tiếp tục.') ||
    (failed ? 'Đã ngắt kết nối. Tải lại danh sách để đối chiếu.' : root?.error || detail?.error) ||
    (needsRecheck && 'Lượt đã thay đổi. Cập nhật danh sách để đối chiếu.')
  const title = board ? 'Điều phối điều trị' : names[position]
  const [leaving, setLeaving] = useState<{ detail: Detail; key: string }>()
  const selected =
    position === 'TECHNICIAN' && !isRecord && target && source?.visitId === target.visitId ? source : undefined
  function requestLogout() {
    if (busy) return
    if (draft && !missing) {
      ask({
        title: 'Bỏ thay đổi và đăng xuất?',
        message: 'Nội dung chưa lưu sẽ mất. Các lượt điều trị đang chạy vẫn được giữ nguyên.',
        action: 'Bỏ thay đổi và đăng xuất',
        cancel: 'Tiếp tục nhập',
        danger: true,
        run: endSession
      })
    } else if (selected && !staleVisit && canExitWithStep(selected))
      setLeaving({ detail: selected, key: crypto.randomUUID() })
    else logout()
  }
  const dispatch = board && !paper && root?.data && 'plan' in root.data ? root.data : undefined
  const shiftActions = (
    <>
      {dispatch && <IntakeGate data={dispatch} control={stationControl} />}
      {root?.data && <ShiftHours data={root.data} control={stationControl} />}
      {allowedPaper && (
        <button disabled={busy} onClick={() => leave(() => showPaper(!paper))}>
          {paper ? 'Về Điều phối' : canAssignCheck ? 'Hồ sơ điều trị' : 'Giấy kết thúc đợt'}
        </button>
      )}
    </>
  )
  const reloadButton = (
    <button aria-label='Cập nhật danh sách' disabled={busy} onClick={refreshAll}>
      <Icon name='reload' />
    </button>
  )
  const stalePlan = dispatch && warning === stalePlanMessage
  return (
    <div className={base.shell + ' ' + s.shell} data-doctor={doctor} data-position={position}>
      <WorkstationHeader
        user={user}
        names={names}
        busy={busy}
        switchTo={(p) => leave(() => changeRole(p))}
        logout={requestLogout}
      >
        {dispatch && (
          <section className={s.shift}>
            <h1>{title}</h1>
            <span>{dispatch.accepting ? 'Đang nhận bệnh' : 'Ngừng nhận'}</span>
            <small>
              {time(dispatch.start)} – {time(dispatch.end)} · Ngừng nhận {time(dispatch.cutoff)}
            </small>
          </section>
        )}
      </WorkstationHeader>
      {leaving && (
        <TechnicianExit
          original={leaving.detail}
          referenceKey={leaving.key}
          data={selected}
          patientCode={target?.patientCode}
          busy={busy}
          stale={staleVisit}
          cancel={() => setLeaving(undefined)}
          refresh={refreshAll}
          confirm={confirmExit}
          logout={() => {
            setLeaving(undefined)
            endSession()
          }}
        />
      )}
      <main data-clinical-workspace className={s.main} data-dispatch={!!dispatch}>
        {!dispatch && (
          <div className={s.toolbar}>
            <h1>{title}</h1>
            {board && root?.data && 'plan' in root.data && (
              <span className={s.chip}>{root.data.accepting ? 'Đang nhận bệnh' : 'Ngừng nhận'}</span>
            )}
            {shiftActions}
            {doctor && queue?.data && (queue.data.enabled || queue.data.verificationEnabled) && !shared && (
              <button className={s.queueButton} disabled={busy} onClick={() => leave(() => showShared(true))}>
                Hàng chờ duyệt · {queue.data.items.length + (queue.data.verifications?.length ?? 0)}
              </button>
            )}
            {reloadButton}
          </div>
        )}
        {position === 'TECHNICIAN' && <CompletionExitStatus user={user} busy={busy} />}
        {other.length > 0 && station && <Running timers={other} server={station.now} select={pick} disabled={busy} />}
        {warning && !stalePlan && (
          <div className={s.warning} role='alert'>
            {warning}
            <button
              onClick={() => {
                report('')
                setStaleReview('')
                refreshAll()
              }}
            >
              Tải lại
            </button>
          </div>
        )}
        <Suspense fallback={<LoadingSkeleton layout={layout} label='Đang mở công việc…' />}>
          {!items || (!root && !jobs.length) ? (
            !failed && <LoadingSkeleton layout={layout} variant='list' label='Đang tải danh sách công việc…' />
          ) : doctor && shared ? (
            queue?.data && (queue.data.enabled || queue.data.verificationEnabled) ? (
              <ReviewQueue
                queue={queue.data}
                viewer={user.id}
                refreshing={queue.refreshing}
                control={{ busy, send, refresh: refreshAll }}
                back={() => showShared(false)}
                leave={leave}
                draft={edit}
              />
            ) : (
              <div className={s.empty}>
                {queue?.error ? (
                  <p>{queue.error}</p>
                ) : (
                  <LoadingSkeleton variant='compact' label='Đang kiểm tra quyền duyệt…' />
                )}
                <button onClick={() => showShared(false)}>Về Bàn khám</button>
              </div>
            )
          ) : guide ? (
            station ? (
              <Guidance jobs={jobs} source={station} control={stationControl} />
            ) : (
              !root?.error && <LoadingSkeleton variant='list' label='Đang tải…' />
            )
          ) : allowedPaper && paper ? (
            <PaperCourse
              canAssignCheck={!!canAssignCheck}
              jobs={jobs}
              viewer={user.id}
              control={stationControl}
              draft={edit}
              leave={leave}
            />
          ) : board ? (
            root?.data && 'plan' in root.data ? (
              <Dispatch
                tools={reloadButton}
                shiftActions={shiftActions}
                stale={!!stalePlan}
                blocked={!!stalePlan || !!error || !!root.error || failed}
                onRecheck={() => {
                  report('')
                  refreshAll()
                }}
                viewer={user.id}
                recorder={user.displayName || 'Tài khoản đang trực'}
                data={root.data}
                jobs={items}
                control={stationControl}
                preview={preview}
                draft={edit}
              />
            ) : (
              !root?.error && <LoadingSkeleton layout='dispatch' variant='list' label='Đang kiểm tra nguồn lực…' />
            )
          ) : records ? (
            <Suspense fallback={<LoadingSkeleton variant='detail' label='Đang tải hồ sơ…' />}>
              <MedicalRecords
                {...(station?.canListEntryDays ? { entryRefresh: station.now } : {})}
                jobs={jobs}
                selected={selection}
                target={target}
                source={source}
                csrfToken={user.csrfToken}
                detailError={!!detail?.error || needsRecheck}
                viewer={user.id}
                busy={busy}
                control={controls}
                draft={edit}
                pick={pick}
              />
            </Suspense>
          ) : (
            <div className={s.split + ' ' + w.columns + (doctor ? ' ' + w.doctorColumns : '')} data-selected={!!target}>
              <AssignedQueue
                key={position + finishedCount}
                returnToList={finishedCount > 0}
                station={station}
                jobs={jobs}
                doctor={doctor}
                target={target}
                busy={busy}
                pick={pick}
              />
              <section className={s.panel}>
                {!target ? (
                  <div className={s.empty}>
                    <Icon name={doctor ? 'work' : 'bed'} />
                    <h2>{missing ? 'Lượt không còn trong danh sách' : 'Chọn một lượt'}</h2>
                    <p>
                      {missing
                        ? 'Kiểm tra lại phân công trước khi tiếp tục.'
                        : 'Chọn người bệnh để xem thông tin và bước tiếp theo.'}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className={s.head + ' ' + s.doctorHeader}>
                      <button className={s.back} onClick={() => pick('')}>
                        Quay lại
                      </button>
                      <div className={s.doctorIdentity}>
                        <h2>{target.patientName}</h2>
                        <small>{target.patientCode}</small>
                        <span className={s.chip}>{source?.deskCode || source?.bedCode || target.next}</span>
                      </div>
                      {source?.visitId === target.visitId && (
                        <PatientSummaryPanel visitId={target.visitId} code={target.patientCode} />
                      )}
                    </div>
                    {source && source.visitId === target.visitId ? (
                      isRecord ? (
                        <CourseRecord
                          key={[
                            target.visitId,
                            source.recordId,
                            source.recordVersion,
                            source.query?.id,
                            source.courseVersion,
                            source.closure?.requestReason,
                            source.closure?.reviewedAt
                          ].join(':')}
                          job={target}
                          data={source}
                          viewer={user.id}
                          draft={edit}
                          control={controls}
                        />
                      ) : doctor ? (
                        <Suspense fallback={<LoadingSkeleton variant='form' label='Đang mở Bàn khám…' />}>
                          <Doctor
                            key={target.id + ':' + target.visitId}
                            data={source}
                            job={target}
                            control={controls}
                            draft={edit}
                          />
                        </Suspense>
                      ) : (
                        <Technician job={target} key={target.visitId} data={source} control={controls} />
                      )
                    ) : (
                      !detail?.error &&
                      !needsRecheck && <LoadingSkeleton variant='detail' label='Đang đối chiếu lượt…' />
                    )}
                  </>
                )}
              </section>
            </div>
          )}
        </Suspense>
      </main>
      {account}
      {modal}
    </div>
  )
}
