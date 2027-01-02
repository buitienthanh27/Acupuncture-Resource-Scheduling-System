import useCompactDispatch from '../../hooks/useCompactDispatch'
import useSurfaceTransition from '../../hooks/useSurfaceTransition'
import AllocationReview from '../../components/AllocationReview'
import PatientSummaryPanel from '../../components/PatientSummaryPanel'
import SearchSelect from '../../components/SearchSelect'
import DispatchGaps, { TimeBudget } from '../../components/DispatchGaps'
import useDispatchGaps from '../../hooks/useDispatchGaps'
import WorkPreferences from '../../components/WorkPreferences'
import StaffingReason from '../../components/StaffingReason'
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { dispatchLabels } from './dispatchLabels'
import { useEditorState } from '../account/EditorMemory'
import { useConfirmation } from '../../hooks/useConfirmation'
import { navigateResults } from '../../utils/navigateResults'
import { Icon } from '../resources/Art'
import w from './Work.module.css'
import { GuideAssignment } from './Guidance'
import { CourseOverrun } from './CourseOverrun'
import { IssuePanel } from './IssuePanel'
import { ProxyCompletion } from './ProxyCompletion'
import VisitInterruption from '../../components/VisitInterruption'
import { Action, Sheet } from './Workspace'
import RemainderPlan from '../../components/RemainderPlan'
import DispatchBed, { treatmentEnd } from '../../components/DispatchBed'
import b from '../resources/Resources.module.css'
import {
  can,
  issueNames,
  keyText,
  label,
  exactTime,
  time,
  type Board,
  type BoardVisit,
  type Control,
  type Job,
  type Placement
} from './types'
import { DispatchMode, ManualAssignment } from './DispatchActions'
import type { Preview } from './types'
import { Timeline } from './Timeline'
import s from './Clinical.module.css'
import { bucket } from './dispatchQueue'

const groupIcons = ['users', 'audit', 'work', 'bed', 'ready'] as const
const groups = ['Chờ khám', 'Chờ xác minh', 'Chờ đo / bác sĩ', 'Chờ phân giường', 'Đã giữ giường']
const compactGroups = ['Khám', 'Xác minh', 'Đo / BS', 'Chờ giường', 'Đã giữ']
const screens = ['Bảng điều phối', 'Lịch tài nguyên', 'Phòng thủ thuật']
const reasons: Record<string, string> = {
  MISSING_DEVICE: 'Thiếu máy phù hợp',
  DOCTOR_NEEDED: 'Chưa xếp được · Cần bác sĩ trực tiếp',
  CLINICAL_HOLD: 'Cần kiểm tra chỉ định',
  NO_SLOT: 'Chưa có chỗ trong lịch dự kiến',
  MISSING: 'Thiếu dữ kiện',
  OVER_LIMIT: 'Vượt số buổi',
  WAIT_REVIEW: 'Chờ xét lại'
}
function cleanup(v: BoardVisit) {
  if (v.sessionStatus !== 'AWAITING_CLEANUP') return null
  return v.cleanupStage === 'CLEANING'
    ? 'Đang vệ sinh'
    : v.cleanupStage === 'VACATED'
      ? 'Chờ vệ sinh'
      : v.cleanupStage === 'WAITING'
        ? 'Chờ trả giường'
        : 'Cần kiểm tra giường'
}
function next(v: BoardVisit, board: Board) {
  if (v.transferState) return v.transferState === 'MOVING' ? 'Đang chuyển' : 'Đã giữ chỗ'
  if (v.awaitingPlan) return 'Cần phân lại'
  const stage = cleanup(v)
  if (stage) return (v.treatmentOutcome?.startsWith('INTERRUPTED') ? 'Đã dừng · ' : '') + stage
  if (v.state === 'TEMPORARILY_ABSENT') return 'Tạm vắng'
  if (v.overrun && !v.overrun.approved) return 'Chờ xác nhận vượt số buổi'
  if (v.state === 'WAITING_INITIAL_EXAM') return v.desk ? 'Đã giao bàn và bác sĩ' : 'Chờ ghép bàn và bác sĩ'
  if (v.state === 'PENDING_ORDER_DETAILS') return 'Chờ bổ sung chỉ định'
  if (v.state === 'PENDING_EXTERNAL') return 'Chờ xác minh'
  if (v.state === 'IN_TREATMENT') return 'Đang điều trị'
  if (v.state === 'ALLOCATED') return 'Chờ bắt đầu'
  if (!v.measured) return 'Chờ đo huyết áp'
  if (v.screeningPending) return 'Đã đo · Chờ bác sĩ xác nhận'
  if (v.guiding) return 'Chờ hướng dẫn xong'
  const plan = board.plan
  if (plan?.immediate.some((p) => p.visit === v.visitId)) return 'Có thể phân ngay'
  const future = plan?.future.find((p) => p.visit === v.visitId)
  if (future) return 'Dự kiến ' + time(future.start)
  const estimate = plan?.releaseForecast?.find((p) => p.visit === v.visitId)
  if (estimate) return 'Ước tính ' + time(estimate.start) + ' · chưa giữ'
  const short = plan?.shortfalls.find((p) => p.visit === v.visitId)
  if (short) return 'Thiếu ít nhất ' + short.minimumMissingMinutes + ' phút'
  const reason = plan?.skipped.find((p) => p.visit === v.visitId)?.reason
  if (
    reason === 'NO_SLOT' &&
    !board.beds.some((x) => x.admin === 'ACTIVE' && x.state === 'READY' && !x.transferUntil)
  ) {
    return board.beds.some((x) => x.admin === 'ACTIVE') ? 'Chờ giường trống' : 'Chưa có giường hoạt động'
  }
  if (reason === 'NO_SLOT' && plan?.termination && plan.termination !== 'BEST_FOUND')
    return 'Chưa tìm thấy trong giới hạn tính'
  return reasons[reason ?? ''] ?? 'Chưa có phương án'
}

function Assignment({ v, data, control }: { v: BoardVisit; data: Board; control: Control }) {
  const [examinerId, person] = useState(v.doctor ?? ''),
    [deskId, desk] = useState(v.desk ?? '')
  const examiner = data.doctors.find((d) => d.id === examinerId)
  const assigned = data.doctors.find((d) => d.id === v.doctor)
  const assignedDesk = data.desks.find((d) => d.id === v.desk)
  const chosenDesk = data.desks.find((d) => d.id === deskId)
  const allowed = can(data, 'ASSIGN_EXAM') && !!v.examVersion
  const { ask, modal } = useConfirmation(
    control.busy,
    JSON.stringify([
      allowed,
      data.epoch,
      data.configVersion,
      v.visitId,
      v.version,
      v.examVersion,
      assigned?.id,
      assignedDesk?.id,
      examiner?.id,
      examiner?.name,
      examiner?.accepting,
      chosenDesk?.id,
      chosenDesk?.code
    ])
  )
  if (!allowed) return null
  const invalid = (!!examinerId && (!examiner || examiner.accepting === false)) || (!!deskId && !chosenDesk)
  return (
    <div className={w.examAssignment}>
      {assigned && assignedDesk && (
        <small>
          Đã giao · {assigned.name} · {assignedDesk.code}
        </small>
      )}
      <div className={w.examiner}>
        <SearchSelect aria-label='Bác sĩ khám' value={examinerId} onChange={(e) => person(e.target.value)}>
          <option value=''>Tự tìm bác sĩ</option>
          {data.doctors.map((d) => (
            <option key={d.id} value={d.id} data-search={d.code} disabled={d.accepting === false}>
              {d.name}
              {d.accepting === false ? ' · Không nhận khám' : ''}
            </option>
          ))}
        </SearchSelect>
        <span aria-hidden='true'>{examiner ? examiner.name : examinerId ? 'Chọn lại bác sĩ' : 'Tự tìm bác sĩ'}</span>
      </div>
      <SearchSelect aria-label='Bàn khám' value={deskId} onChange={(e) => desk(e.target.value)}>
        <option value=''>Tự tìm bàn</option>
        {data.desks.map((d) => (
          <option key={d.id} value={d.id}>
            {d.code}
          </option>
        ))}
      </SearchSelect>
      <button
        className={b.primary}
        disabled={control.busy || invalid}
        onClick={() => {
          const run = () =>
            void control.send(
              data,
              {
                action: 'ASSIGN_EXAM',
                visitId: v.visitId,
                visitVersion: v.version,
                examVersion: v.examVersion,
                ...(examinerId ? { examinerId } : {}),
                ...(deskId ? { deskId } : {})
              },
              'Đã giao lượt khám.'
            )
          if (v.desk)
            ask({
              title: 'Đổi phân công khám?',
              message: (examiner?.name ?? 'Tự tìm bác sĩ') + ' · ' + (chosenDesk?.code ?? 'Tự tìm bàn'),
              action: 'Đổi phân công',
              run
            })
          else run()
        }}
      >
        {v.desk ? 'Đổi phân công' : 'Giao khám'}
      </button>
      {invalid && <small role='alert'>Chọn lại bác sĩ hoặc bàn đang nhận khám.</small>}
      {modal}
    </div>
  )
}

export function Dispatch({
  viewer,
  recorder,
  data: board,
  jobs,
  control,
  preview,
  draft,
  tools,
  shiftActions,
  stale,
  blocked,
  onRecheck
}: {
  tools?: React.ReactNode
  shiftActions?: React.ReactNode
  stale?: boolean
  blocked?: boolean
  onRecheck?: () => void
  viewer: string
  recorder: string
  data: Board
  jobs: Job[]
  control: Control
  preview: Preview
  draft: (v: boolean) => void
}) {
  const data = useMemo(() => ({ ...board, ...dispatchLabels(board) }), [board])
  const [screen, tab] = useState(0),
    [filter, group] = useState(3),
    [query, search] = useState(''),
    [room, zone] = useState('')
  const [selection, choose] = useState(''),
    [axis, scale] = useState('bed')
  const compact = useCompactDispatch()
  const mobile = useCompactDispatch(true)
  const expiry = Math.min(...data.beds.map((b) => b.transferUntil ?? Infinity))
  const refreshTransfer = useEffectEvent(() => control.refresh())
  useEffect(() => {
    const delay = expiry - data.now
    if (!Number.isFinite(delay) || delay > 2147483500) return
    const timer = window.setTimeout(() => refreshTransfer(), Math.max(0, delay) + 100)
    return () => window.clearTimeout(timer)
  }, [expiry, data.now])
  const [map, showMap] = useState(false)
  const [extra, showExtra] = useState(false)
  const stage = useSurfaceTransition<HTMLDivElement>(screen, 'tab')
  const results = useSurfaceTransition<HTMLDivElement>(filter, 'filter')
  const mapHeading = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef(false)
  const [manual, setManual] = useEditorState('dispatch-manual-visit', '')
  const [drawer, open] = useState<'visit' | 'guide' | 'gaps' | 'alerts' | 'absent' | 'due' | 'tasks' | null>(null)
  const manageTasks = can(data, 'WORK_PREFERENCES') && !!data.tasks
  const [proxyStep, chooseProxy] = useState<string | null>(null)
  const inspect = useCallback((id: string) => {
    choose(id)
    open('visit')
  }, [])
  useEffect(() => {
    if (map && screen === 0 && pendingFocus.current) {
      pendingFocus.current = false
      mapHeading.current?.focus({ preventScroll: true })
      const bed = stage.current?.querySelector('button[aria-current=true]')
      if (bed) bed.scrollIntoView({ block: 'nearest' })
      else mapHeading.current?.scrollIntoView({ block: 'nearest' })
      return
    }
    if (screen !== 1 && selection)
      stage.current?.querySelector('button[aria-current=true]')?.scrollIntoView({ block: 'nearest' })
  }, [selection, screen, room, map, stage])
  function select(id: string) {
    choose(id)
    if (!id || !stage.current) return
    if (selection === id) {
      open('visit')
      return
    }
    if (screen === 0 && compact) {
      pendingFocus.current = selection !== id
      showMap(true)
    } else if (window.matchMedia('(max-width:760px)').matches) stage.current.scrollIntoView({ block: 'start' })
  }
  const { plan } = data
  const byId = new Map(jobs.filter((j) => j.kind === 'VISIT').map((j) => [j.visitId, j]))
  const reminders = new Set(jobs.filter((j) => j.reminder).map((j) => j.visitId))
  const all = data.visits.filter((v) => byId.has(v.visitId))
  const absent = all.filter((v) => v.state === 'TEMPORARILY_ABSENT')
  const waiting = all.filter((v) => bucket(v) >= 0)
  const plans = [...(plan?.immediate ?? []), ...(plan?.future ?? [])]
  const proposal = (v: BoardVisit) => plans.find((p) => p.visit === v.visitId)
  const bed = (id: string | null) => data.beds.find((x) => x.id === id)
  const name = useCallback(
    (id: string) => data.staff.find((x) => x.id === id)?.name ?? (id ? 'Cần đối chiếu nhân viên' : 'Chưa giao'),
    [data.staff]
  )
  const caption = (id: string) => {
    const j = byId.get(id)
    return j ? j.patientCode + ' · ' + j.patientName : 'Đang cập nhật'
  }
  const beds = data.beds
    .filter((x) => !room || x.zone === room)
    .sort((a, b) => a.zone.localeCompare(b.zone, 'vi') || a.code.localeCompare(b.code, 'vi', { numeric: true }))
  const emptyBeds = beds.filter((x) => x.admin === 'ACTIVE' && x.state === 'READY').length
  const reservedBeds = beds.filter((x) => x.state === 'RESERVED' || x.transferUntil).length
  const occupiedBeds = beds.filter((x) => x.state === 'IN_TREATMENT').length
  const matches = (v: BoardVisit) => keyText([caption(v.visitId), ...v.methods].join(' ')).includes(keyText(query))
  const queue = waiting.filter((v) => bucket(v) === filter && matches(v))
  const active = all.find((v) => v.visitId === selection)
  const { ask, modal } = useConfirmation(
    control.busy,
    JSON.stringify([
      data.epoch,
      data.configVersion,
      active?.visitId,
      active?.version,
      active?.state,
      active?.reviewStatus,
      can(data, 'DEFER')
    ])
  )
  const guideEligible = active?.state === 'QUEUED_FOR_BED' && active.methods.length > 0 && can(data, 'REFERRAL_TARGETS')
  const firstGuide = guideEligible && !active.guiding && !active.guidanceDone && can(data, 'ASSIGN_GUIDE')
  const immediate = plan?.immediate ?? []
  const ready =
    immediate.length > 0 &&
    immediate.every((p) => {
      const v = all.find((x) => x.visitId === p.visit)
      return v && v.measured && !v.screeningPending && !v.guiding && v.version === byId.get(p.visit)?.visitVersion
    })
  const hasOverlap = (p: Placement) =>
    p.parts.some(
      (d) =>
        d.kind === 'DIRECT' && p.parts.some((r) => r.kind === 'MACHINE_RUN' && d.start >= r.start && d.end <= r.end)
    )
  const location = (id: string | null) => [bed(id)?.zone, bed(id)?.code].filter(Boolean).join(' / ')
  const resource = (id: string | null) => data.machines.find((m) => m.id === id)?.code
  const resources = (p: Placement) =>
    [location(p.bed), ...new Set(p.parts.map((part) => resource(part.equipment))), team(p.parts)]
      .filter(Boolean)
      .join(' · ')
  const phaseName = (p: { kind: string; equipment: string | null }) =>
    [label[p.kind] ?? p.kind, resource(p.equipment)].filter(Boolean).join(' · ')
  const mayAllocate = !!plan && (plan.mode !== 'AUTO_ASSIGN' || plan.autoPaused) && can(data, 'ALLOCATE')
  const [changed, flagChange] = useState(false)
  const invalid = !!stale || changed
  const recheck = () => {
    flagChange(false)
    if (onRecheck) onRecheck()
    else control.refresh()
  }
  const scope = JSON.stringify([data.epoch, data.configVersion, plan?.revision, plan?.proposal, mayAllocate, ready])
  const { ask: review, modal: reviewModal } = useConfirmation(control.busy || !!blocked, scope, () => flagChange(true))
  function allocate(single?: Placement) {
    if (!ready || !mayAllocate || invalid || blocked || !plan) return
    if (single && (immediate.length < 2 || single !== immediate[0])) return
    const rows = single ? [single] : immediate
    review({
      title: single ? 'Phân riêng giường ' + bed(single.bed)?.code + '?' : 'Phân ' + immediate.length + ' lượt ngay?',
      message: single
        ? 'Chỉ giữ giường cho lượt này. Các lượt khác vẫn chờ và được tính lại.'
        : 'Chỉ giữ giường và phân công, chưa bắt đầu điều trị.' +
          (plan.future.length ? ' Còn ' + plan.future.length + ' lượt dự kiến sau.' : ''),
      details: (
        <AllocationReview
          rows={rows}
          visits={all}
          caption={caption}
          location={location}
          phaseName={phaseName}
          name={name}
        />
      ),
      action: single ? 'Xác nhận phân riêng' : 'Xác nhận phân giường',
      run: () =>
        void control.send(
          data,
          {
            action: 'ALLOCATE',
            revision: plan.revision,
            proposal: plan.proposal,
            ...(single ? { singleVisit: single.visit } : {})
          },
          'Đã phân ' + rows.length + ' lượt.'
        )
    })
  }
  const { openings, longest } = useDispatchGaps(screen === 1 ? plan?.gap?.slots : undefined, data.beds, room)
  const blockedCount = queue.filter(
    (v) => [1, 2].includes(bucket(v)) || v.guiding || (bucket(v) === 3 && !proposal(v))
  ).length
  const current = active && proposal(active)
  const [showQueue, toggleQueue] = useState(false)
  const archived = data.outstanding.filter((v) => !all.some((a) => a.visitId === v.visitId))
  const alerts = all.filter((v) => v.issues.some((i) => !i.ackAt))
  const alertCount = alerts.length + archived.length
  const selectedPlan =
    current ??
    (!active && immediate.length === 1 && filter === 3 && queue.some((v) => v.visitId === immediate[0]?.visit)
      ? immediate[0]
      : undefined)
  const team = (items: { employee: string }[]) => [...new Set(items.map((x) => x.employee))].map(name).join(', ')
  // Keep the proposed bed next to its action in the single-column mobile view.
  const pinnedBed =
    mobile && screen === 0 && map && selectedPlan ? beds.find((x) => x.id === selectedPlan.bed) : undefined
  const visibleBeds = pinnedBed ? [pinnedBed, ...beds.filter((x) => x !== pinnedBed)] : beds
  const target = active?.visitId ?? selectedPlan?.visit
  const categoryNotice = plan?.categoryNotices?.find((n) => n.visitId === target)
  const details = current?.parts.map((p) => ({ ...p, method: active?.itemNames[p.item] })) ?? active?.phases ?? []
  const employees = new Set(details.map((x) => x.employee))
  const end = current ? treatmentEnd(current) : null
  const tail = current && end !== null ? Math.round((current.release - end) / 60000) : 0
  const count = queue.filter((v) => immediate.some((p) => p.visit === v.visitId)).length
  const later = queue.filter((v) => plan?.future.some((p) => p.visit === v.visitId)).length
  const estimates = new Set(plan?.releaseForecast?.map((p) => p.visit))
  const projected = queue.filter((v) => estimates.has(v.visitId)).length
  const unplaced = blockedCount - projected
  const allWait =
    filter === 3 &&
    blockedCount === queue.length &&
    queue.every((v) => estimates.has(v.visitId) || next(v, data) === 'Chờ giường trống')
  const split = compact && screen === 0 ? (map ? 'map' : 'queue') : undefined
  const planAlert = invalid && (
    <div className={w.stale} role='alert'>
      <Icon name='alert' />
      Phương án đã đổi
      <button onClick={recheck} disabled={control.busy}>
        Xem lại
      </button>
    </div>
  )
  const groupAction = mayAllocate && immediate.length > 1 && (
    <Action
      busy={control.busy}
      className={w.allocation}
      disabled={!ready || invalid || blocked}
      onClick={() => allocate()}
    >
      <Icon name='users' />
      Phân cả {immediate.length} lượt
    </Action>
  )
  return (
    <>
      <div className={s.nav}>
        <div className={w.tabs}>
          {screens.map((t, i) => (
            <button
              key={t}
              aria-pressed={screen === i}
              onClick={() => {
                tab(i)
                showExtra(false)
              }}
            >
              {t}
            </button>
          ))}
          <i aria-hidden='true' style={{ transform: 'translateX(' + screen * 100 + '%)' }} />
        </div>
        {plan && <DispatchMode plan={plan} data={data} control={control} />}
        {(manageTasks || !!absent.length || (mobile && shiftActions)) && (
          <>
            <button className={w.more} aria-expanded={extra} onClick={() => showExtra(!extra)}>
              Thêm{absent.length ? ' · ' + absent.length : ''}
            </button>
            <div className={w.extras} data-open={extra}>
              {mobile && shiftActions}
              {manageTasks && <button onClick={() => open('tasks')}>Nhận việc</button>}
              {!!absent.length && <button onClick={() => open('absent')}>Tạm vắng · {absent.length}</button>}
            </div>
          </>
        )}
        {!!alertCount && (
          <button className={w.alerts} onClick={() => open('alerts')}>
            Cần nhận · {alertCount} lượt
          </button>
        )}
        {tools && (
          <section className={w.tools}>
            {!mobile && shiftActions}
            {tools}
          </section>
        )}
      </div>
      {drawer === 'tasks' && manageTasks && (
        <WorkPreferences key={data.windowKey} data={data} control={control} close={() => open(null)} />
      )}
      {screen === 1 && (
        <button className={w.toggle} aria-expanded={showQueue} onClick={() => toggleQueue(!showQueue)}>
          {showQueue ? 'Ẩn hàng chờ' : 'Hàng chờ · ' + waiting.length + ' lượt'}
        </button>
      )}
      {split && (
        <div className={w.panes} role='group' aria-label='Khu vực điều phối'>
          <button aria-pressed={!map} onClick={() => showMap(false)}>
            Hàng chờ · {waiting.length}
          </button>
          <button aria-pressed={map} onClick={() => showMap(true)}>
            Sơ đồ · {beds.length} giường
          </button>
        </div>
      )}
      {split === 'queue' && planAlert}
      <div
        data-pane={split}
        className={s.metrics + (screen === 1 && !showQueue ? ' ' + w.fold : '')}
        aria-label='Năm nhóm đang chờ'
      >
        {groups.map((t, i) => {
          const n = waiting.filter((v) => bucket(v) === i).length
          return (
            <button
              data-zero={n === 0}
              aria-label={t + ' ' + n}
              key={t}
              aria-pressed={filter === i}
              onClick={() => {
                if (i === filter) return
                group(i)
                search('')
                choose('')
              }}
            >
              <Icon name={groupIcons[i]!} />
              <span className={w.wideLabel}>{t}</span>
              <span className={w.shortLabel}>{compactGroups[i]}</span>
              <strong key={n}>{n}</strong>
            </button>
          )
        })}
      </div>
      <div data-pane={split} className={s.board + ' ' + w.dispatch}>
        <section
          className={s.list + (screen === 1 && !showQueue ? ' ' + w.fold : '')}
          aria-label='Hàng chờ'
          onKeyDown={navigateResults}
        >
          <div className={s.head}>
            <div>
              <h2>
                {groups[filter]} · {queue.length}
              </h2>
              {filter === 3 && !!queue.length && (
                <small>
                  {[
                    count && count + ' phân ngay',
                    later && later + ' dự kiến',
                    projected && projected + ' ước tính',
                    unplaced > 0 && unplaced + (allWait ? ' chờ giường' : ' chưa xếp')
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              )}
            </div>
            {!!reminders.size && (
              <button className={w.dueButton} onClick={() => open('due')}>
                <Icon name='alert' />
                {reminders.size} cần kiểm tra
              </button>
            )}
          </div>
          <input
            className={s.search}
            data-lookup
            type='search'
            aria-label='Tìm trong hàng chờ'
            value={query}
            placeholder='Tên, mã hoặc thủ thuật'
            onChange={(e) => {
              search(e.target.value)
              choose('')
            }}
          />
          <div className={s.scroll} ref={results}>
            {queue.map((v) => {
              const p = proposal(v)
              const place = p && bed(p.bed)
              const hint =
                place && p && immediate.includes(p) && !v.guiding ? place.code + ' · ' + time(p.start) : next(v, data)
              return (
                <div className={s.queueItem} key={v.visitId}>
                  <button
                    data-open-result
                    className={s.row}
                    aria-current={v === active}
                    onClick={() => select(v.visitId)}
                  >
                    <span className={s.patientLine}>
                      <strong>{byId.get(v.visitId)?.patientName}</strong>
                      <small>{Math.max(0, Math.floor((data.now - v.since) / 60000))} phút</small>
                    </span>
                    <span>{[byId.get(v.visitId)?.patientCode, ...v.methods].join(' · ')}</span>
                    <span className={w.hint}>{hint}</span>
                  </button>
                  <button
                    className={s.inspect}
                    aria-label={'Chi tiết lượt của ' + byId.get(v.visitId)?.patientName}
                    aria-description={byId.get(v.visitId)?.patientCode}
                    title='Mở chi tiết lượt'
                    onClick={() => inspect(v.visitId)}
                  >
                    <Icon name='arrow' />
                  </button>
                </div>
              )
            })}
            {!queue.length && (
              <p className={s.empty}>{query ? 'Không tìm thấy lượt phù hợp.' : 'Chưa có lượt trong nhóm này.'}</p>
            )}
          </div>
        </section>
        <section className={s.panel}>
          <div ref={mapHeading} tabIndex={-1} className={s.head + (screen === 1 ? ' ' + s.scheduleHead : '')}>
            {invalid ? (
              split !== 'queue' && planAlert
            ) : (
              <div className={w.mapTitle}>
                <h2>{screen === 1 ? 'Lịch trong ca' : screen === 2 ? 'Phòng thủ thuật' : 'Sơ đồ giường'}</h2>
                {screen !== 1 && (
                  <small>
                    Trống {emptyBeds} · Đã giữ {reservedBeds} · Đang điều trị {occupiedBeds}
                  </small>
                )}
              </div>
            )}
            {groupAction}
            <SearchSelect aria-label='Lọc phòng' value={room} onChange={(e) => zone(e.target.value)}>
              <option value=''>Tất cả phòng</option>
              {[...new Set(data.beds.map((x) => x.zone).filter(Boolean))].sort().map((x) => (
                <option key={x}>{x}</option>
              ))}
            </SearchSelect>
            {screen === 1 && (
              <select aria-label='Trục thời gian' value={axis} onChange={(e) => scale(e.target.value)}>
                <option value='bed'>Giường</option>
                <option value='staff'>Nhân viên</option>
                <option value='machine'>Máy</option>
              </select>
            )}
            {screen === 1 && (
              <button onClick={() => open('gaps')}>Khoảng trống{longest ? ' · ' + longest + ' phút' : ''}</button>
            )}
          </div>
          <div className={w.stage} ref={stage}>
            {screen === 1 ? (
              <Timeline
                data={data}
                beds={beds}
                all={all}
                plans={plans}
                caption={caption}
                axis={axis}
                select={inspect}
                selection={selection}
              />
            ) : (
              <div className={w.bedGrid}>
                {visibleBeds.map((x) => {
                  const occupied = all.find((v) => v.bed === x.id)
                  const stage = occupied && cleanup(occupied)
                  const suggestion = occupied
                    ? undefined
                    : (immediate.find((p) => p.bed === x.id) ?? (current?.bed === x.id ? current : undefined))
                  const id = occupied?.visitId || (suggestion ? suggestion.visit : '')
                  const job = byId.get(id)
                  return (
                    <DispatchBed
                      key={x.id}
                      bed={x}
                      visit={occupied}
                      proposal={suggestion}
                      future={!!suggestion && !immediate.includes(suggestion)}
                      selected={!!id && id === selection}
                      patient={job?.patientName}
                      code={job?.patientCode}
                      methods={all.find((v) => v.visitId === id)?.methods.join(' · ')}
                      employeeName={name}
                      staff={team(occupied?.phases ?? suggestion?.parts ?? [])}
                      server={data.now}
                      stage={stage ?? null}
                      reminder={reminders.has(id)}
                      showRoom={screen === 2}
                      machine={data.machines.find((m) => m.location === x.id)}
                      inspect={inspect}
                    />
                  )
                })}
                {!beds.length && <p className={s.empty}>Chưa có giường trong phòng này.</p>}
              </div>
            )}
          </div>
          <footer
            className={w.reviewBar}
            data-empty={!active && !selectedPlan}
            data-revision={plan?.revision}
            aria-busy={control.busy}
          >
            {active?.state === 'WAITING_INITIAL_EXAM' ? (
              <>
                <strong>{caption(active.visitId)}</strong>
                <Assignment key={selection + active.examVersion} v={active} data={data} control={control} />
                {active.overrun && <button onClick={() => inspect(active.visitId)}>Xem chi tiết</button>}
              </>
            ) : (
              <>
                {selectedPlan ? (
                  <div className={w.proposal}>
                    <button
                      type='button'
                      aria-label='Xem chi tiết'
                      aria-description={caption(selectedPlan.visit)}
                      title='Xem chi tiết'
                      onClick={() => inspect(selectedPlan.visit)}
                    >
                      <strong>{caption(selectedPlan.visit)}</strong>
                      <Icon name='arrow' />
                      <span>{resources(selectedPlan)}</span>
                      <small>
                        {mayAllocate && immediate.includes(selectedPlan) && selectedPlan !== immediate[0]
                          ? 'Phân riêng sau lượt ưu tiên'
                          : immediate.includes(selectedPlan)
                            ? 'Đề xuất ngay'
                            : 'Dự kiến · chưa giữ'}{' '}
                        ·{' '}
                        <time>
                          {time(selectedPlan.start)} – {time(treatmentEnd(selectedPlan))}
                        </time>{' '}
                        · Trả giường dự kiến {time(selectedPlan.release)}
                        {hasOverlap(selectedPlan) ? ' · Kết hợp' : ''}
                        {plan?.termination === 'CANDIDATE_LIMIT' ? ' · Đã giới hạn tìm kiếm' : ''}
                      </small>
                    </button>
                  </div>
                ) : (
                  <div>
                    <strong>
                      {active
                        ? caption(selection)
                        : plan
                          ? immediate.length
                            ? immediate.length + ' lượt có thể phân ngay'
                            : 'Chưa có lượt phân ngay'
                          : 'Kiểm tra ca và chính sách'}
                    </strong>
                    <small>
                      {active
                        ? estimates.has(active.visitId)
                          ? next(active, data) + ' · nếu trả giường và vệ sinh đúng giờ'
                          : next(active, data)
                        : plan
                          ? 'Tính lúc ' +
                            time(plan.asOf) +
                            (plan.future.length
                              ? ' · ' + plan.future.length + ' lượt xếp sau'
                              : estimates.size
                                ? ' · Ước tính nếu trả giường và vệ sinh đúng giờ'
                                : '')
                          : ''}
                    </small>
                  </div>
                )}
                {active && !selectedPlan && <button onClick={() => inspect(active.visitId)}>Xem chi tiết</button>}
                {firstGuide && (
                  <button disabled={control.busy} onClick={() => open('guide')}>
                    Giao hướng dẫn
                  </button>
                )}
                {can(data, 'ALLOCATE') && target && plan?.options.some((o) => o.visit === target) && (
                  <button
                    disabled={control.busy || invalid || blocked}
                    aria-description={caption(target)}
                    onClick={() => setManual(target)}
                  >
                    Phân thủ công
                  </button>
                )}
                {mayAllocate && immediate.length > 1 && current && current === immediate[0] && (
                  <Action busy={control.busy} disabled={!ready || invalid || blocked} onClick={() => allocate(current)}>
                    Phân riêng {bed(current.bed)?.code}
                  </Action>
                )}
                {mayAllocate && immediate.length === 1 && selectedPlan && selectedPlan === immediate[0] && (
                  <Action busy={control.busy} disabled={!ready || invalid || blocked} onClick={() => allocate()}>
                    Phân giường {bed(selectedPlan.bed)?.code}
                  </Action>
                )}
              </>
            )}
          </footer>
        </section>
      </div>
      {manual && (
        <ManualAssignment
          key={manual}
          data={data}
          visit={manual}
          caption={caption(manual)}
          control={control}
          preview={preview}
          draft={draft}
          close={() => setManual('')}
        />
      )}
      {(drawer === 'due' || drawer === 'absent') && (
        <Sheet title={drawer === 'due' ? 'Đến hạn kiểm tra' : 'Tạm vắng'} dismiss={() => open(null)}>
          {(drawer === 'due' ? all.filter((v) => reminders.has(v.visitId)) : absent).map((v) => (
            <button key={v.visitId} onClick={() => inspect(v.visitId)}>
              {caption(v.visitId)} {location(v.bed)}
            </button>
          ))}
        </Sheet>
      )}
      {drawer === 'alerts' && (
        <Sheet title='Báo cáo từ kỹ thuật viên' busy={control.busy} dismiss={() => open(null)}>
          {alerts.map((v) => (
            <button key={v.visitId} onClick={() => inspect(v.visitId)}>
              {location(v.bed)} · {caption(v.visitId)} · {v.issues.filter((i) => !i.ackAt).length} báo cáo
            </button>
          ))}
          {archived.map((v) => (
            <section className={w.issue} key={v.visitId}>
              <strong>{v.bedCode} · Đã kết thúc điều trị</strong>
              {v.issues.map((i) => (
                <div className={w.slot} key={i.id}>
                  <strong>
                    {issueNames[i.category]} ·{' '}
                    {new Date(i.at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} · {time(i.at)}
                  </strong>
                  <p>{i.reason}</p>
                  {can(data, 'ACK_ISSUE') && (
                    <Action
                      busy={control.busy}
                      onClick={() =>
                        void control.send(
                          data,
                          { visitId: v.visitId, sessionVersion: v.sessionVersion, action: 'ACK_ISSUE', issueId: i.id },
                          'Đã nhận báo cáo.'
                        )
                      }
                    >
                      Nhận xử lý
                    </Action>
                  )}
                </div>
              ))}
            </section>
          ))}
          {!alertCount && <p>Đã nhận hết báo cáo.</p>}
        </Sheet>
      )}
      {drawer === 'gaps' && (
        <Sheet title='Khoảng có thể xếp' dismiss={() => open(null)}>
          <DispatchGaps data={data} openings={openings} room={room} />
        </Sheet>
      )}
      {drawer === 'guide' && (
        <Sheet title='Giao hướng dẫn' dismiss={() => open(null)} busy={control.busy}>
          {active && firstGuide ? (
            <GuideAssignment
              key={active.visitId}
              quick
              board={data}
              visit={active}
              viewer={viewer}
              caption={caption(active.visitId)}
              control={control}
              done={() => open(null)}
            />
          ) : (
            <p role='alert'>Lượt hoặc quyền đã thay đổi. Kiểm tra lại hàng chờ.</p>
          )}
        </Sheet>
      )}
      {drawer === 'visit' && (
        <Sheet title={active ? caption(selection) : 'Lượt đã thay đổi'} dismiss={() => open(null)} busy={control.busy}>
          {!active ? (
            <p>Kiểm tra lại danh sách hiện tại.</p>
          ) : (
            <>
              <div className={s.line}>
                <strong>
                  {[location(current?.bed ?? active.bed), next(active, data)].filter(Boolean).join(' · ')}
                </strong>
                {can(data, 'READ_DETAIL') && (
                  <PatientSummaryPanel visitId={active.visitId} code={byId.get(active.visitId)?.patientCode ?? ''} />
                )}
              </div>
              {active.awaitingPlan && can(data, 'READ_DETAIL') && (
                <RemainderPlan
                  key={active.visitId}
                  viewer={viewer}
                  board={data}
                  visit={active}
                  patient={caption(active.visitId)}
                  control={control}
                  blocked={!!blocked}
                />
              )}
              {plan && <TimeBudget plan={plan} visit={active.visitId} />}
              <CourseOverrun
                key={active.visitId + '/' + active.overrun?.courseVersion}
                visit={active}
                data={data}
                control={control}
                caption={caption(active.visitId)}
              />
              {categoryNotice && (
                <p className={s.info}>
                  {categoryNotice.status === 'DUE'
                    ? 'Nhắc bác sĩ rà nhóm bệnh · Ngày ' + categoryNotice.day
                    : 'Bác sĩ cần đối chiếu mốc nhóm bệnh.'}
                </p>
              )}
              {active.reviewStatus && (
                <p className={s.info}>
                  {active.reviewStatus.status === 'DECLINED'
                    ? 'Bác sĩ không phê duyệt'
                    : active.reviewStatus.status === 'READY'
                      ? 'Đã duyệt · Chờ ký chỉ định'
                      : 'Chờ xử lý duyệt chuyên môn'}
                </p>
              )}
              {active.reviewStatus?.status === 'DECLINED' &&
                active.state === 'PENDING_ORDER_DETAILS' &&
                can(data, 'DEFER') && (
                  <button
                    disabled={control.busy}
                    onClick={() => {
                      const review = active.reviewStatus!
                      ask({
                        title: 'Xác nhận người bệnh đã ra về?',
                        message: caption(active.visitId) + ' · Kết thúc lượt này và giữ kết quả khám.',
                        action: 'Xác nhận đã ra về',
                        run: () =>
                          void control.send(
                            data,
                            {
                              action: 'REVIEW_DEPARTURE',
                              visitId: active.visitId,
                              visitVersion: active.version,
                              reviewId: review.id,
                              reviewVersion: review.version,
                              confirmed: true
                            },
                            'Đã ghi nhận người bệnh ra về.'
                          )
                      })
                    }}
                  >
                    Người bệnh đã ra về
                  </button>
                )}
              {(guideEligible || active.guiding || active.guidanceDone) && can(data, 'REFERRAL_TARGETS') && (
                <GuideAssignment
                  key={'guide/' + active.visitId}
                  board={data}
                  visit={active}
                  viewer={viewer}
                  caption={caption(active.visitId)}
                  control={control}
                  done={() => open(null)}
                />
              )}
              {active.issues.toReversed().map((i) => (
                <IssuePanel
                  key={i.id}
                  data={data}
                  control={control}
                  v={active}
                  patient={caption(active.visitId)}
                  issue={i}
                />
              ))}
              <VisitInterruption
                key={'interrupt/' + active.visitId}
                data={data}
                visit={active}
                control={control}
                patient={caption(active.visitId)}
              >
                {current && (
                  <span>
                    Điều trị dự kiến {time(current.start)} – {time(end)} · Dự kiến trả giường {time(current.release)}
                  </span>
                )}
                {current && plan && <StaffingReason plan={plan} placement={current} />}
                {active.signedPair && (
                  <p className={s.info}>
                    {current
                      ? hasOverlap(current)
                        ? 'Kết hợp trong pha máy'
                        : 'Phương án tuần tự'
                      : 'Có chỉ định kết hợp'}
                  </p>
                )}
                {employees.size === 1 && <strong>{name(details[0]!.employee)}</strong>}
                {details
                  .toSorted((a, b) => a.start - b.start)
                  .map((p, i) => (
                    <div key={'id' in p ? p.id : i} className={w.slot}>
                      <strong>
                        {p.method} · {phaseName(p)}
                      </strong>
                      <small>
                        Kế hoạch · {time('plannedStart' in p ? p.plannedStart : p.start)} –{' '}
                        {time('plannedEnd' in p ? p.plannedEnd : p.end)}
                        {employees.size > 1 ? ' · ' + name(p.employee) : ''}
                      </small>
                      {'actualStart' in p && p.actualStart !== null && (
                        <span>
                          Thực tế · {exactTime(p.actualStart)} –{' '}
                          {p.actualEnd ? exactTime(p.actualEnd) : p.status === 'PAUSED' ? 'Tạm dừng' : 'Đang làm'}
                          {p.actualEnd && p.actualEnd > p.actualStart && p.actualEnd - p.actualStart < 1000
                            ? ' · Dưới 1 giây'
                            : ''}
                          {p.actualEnd && p.actualEnd - p.actualStart < p.plannedEnd - p.plannedStart
                            ? ' · Hoàn tất sớm'
                            : ''}
                        </span>
                      )}
                      {'id' in p &&
                        p.status === 'IN_PROGRESS' &&
                        active.sessionStatus === 'IN_PROGRESS' &&
                        data.mayConfirmForOther &&
                        can(data, 'PROXY_COMPLETE') &&
                        !(
                          p.kind === 'MACHINE_RUN' &&
                          active.phases.some((x) => x.kind === 'DIRECT' && ['IN_PROGRESS', 'PAUSED'].includes(x.status))
                        ) && (
                          <div>
                            <button
                              disabled={control.busy}
                              aria-label={'Ghi thay ' + p.method + ' · ' + phaseName(p)}
                              onClick={() => chooseProxy(p.id)}
                            >
                              Ghi thay
                            </button>
                          </div>
                        )}
                    </div>
                  ))}
                {tail > 0 && <small>Đệm cuối lượt · {tail} phút</small>}
              </VisitInterruption>
              {proxyStep && data.mayConfirmForOther && can(data, 'PROXY_COMPLETE') && (
                <ProxyCompletion
                  key={active.visitId + '/' + proxyStep}
                  data={data}
                  visit={active}
                  stepId={proxyStep}
                  viewer={viewer}
                  recorder={recorder}
                  caption={caption(active.visitId)}
                  location={location(active.bed)}
                  control={control}
                  close={() => chooseProxy(null)}
                />
              )}
            </>
          )}
        </Sheet>
      )}
      {modal}
      {reviewModal}
    </>
  )
}
