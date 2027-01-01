import PatientQrReader from '../../components/PatientQrReader'
import type { ScanPreview } from '../../types/patientIdentity.type'
import LoadingSkeleton from '../../components/LoadingSkeleton'
import { navigateResults } from '../../utils/navigateResults'
import WorkstationHeader from '../../components/WorkstationHeader'
import BookCheckIn from '../../components/BookCheckIn'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatedTabs, EmptyState } from '../../shared/ui/Workspace'
import { useSaveNotice } from '../../hooks/useNotify'
import { useConfirmation } from '../../hooks/useConfirmation'
import { useDraft } from '../../hooks/useDraft'
import { useEditorState } from '../account/EditorMemory'
import type { Job } from '../clinical/types'
import { ApiError } from '../resources/api'
import type { Session } from '../resources/resources'
import base from '../resources/Resources.module.css'
import workspace from '../clinical/Clinical.module.css'
import { WebPatientForm } from './WebPatientForm'
import { CourseTracking } from './CourseTracking'
import { ActivityView, PersonPanel, VisitPanel } from './WebDeskDetails'
import {
  arrivalCommand,
  canCompareBook,
  clock,
  commandBody,
  deskPost,
  deskProblem,
  deskRead,
  displayDay,
  localDay,
  states,
  type Arrival,
  type DeskState,
  type Directory,
  type Outcome,
  type Person,
  type Submission,
  type Today,
  type TodayFilter
} from './web-desk'
import s from './WebDesk.module.css'

type Tab = 'desk' | 'people' | 'today' | 'tracking'
type HistorySelection = {
  id: string
  internalCode: string
  displayName: string
  day: string
  days?: string[]
  visitId?: string
}
const filters: Record<TodayFilter, string> = {
  OPEN: 'Chưa xong',
  COMPLETED: 'Hoàn tất',
  LEFT: 'Đã rời',
  RETURNING: 'Hẹn quay lại',
  ALL: 'Tất cả'
}

export function WebDesk({
  user,
  items,
  failed,
  refresh,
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
  locking: boolean
  logout: () => void
  endSession: () => void
  account: ReactNode
  error: string
  changeRole: (position: string) => void
  names: Record<string, string>
}) {
  const [state, station] = useState<DeskState>(),
    [stationError, failStation] = useState('')
  const [tab, setTab] = useEditorState<Tab>('patients-tab', 'desk')
  const [term, search] = useState('')
  const [directory, listed] = useState<Directory & { term: string; afterCode: string | undefined; canRead: boolean }>(),
    [cursor, setCursor] = useState<string[]>([])
  const [fetchError, failFetch] = useState(''),
    [refreshCount, reload] = useState(0)
  const [todayPage, setToday] = useState<Today & { filter: TodayFilter; offset: number }>()
  const [filter, setFilter] = useEditorState<TodayFilter>('patients-today-filter', 'OPEN')
  const [offset, setOffset] = useState(0)
  const [history, openHistory] = useState<HistorySelection>()
  const [comparison, compare] = useState<{ person: Person; state: DeskState; fromList: boolean }>()
  const [person, pick] = useState<Person>(),
    [visit, openVisit] = useState<{ visitId: string; displayName: string; internalCode: string }>()
  const [create, setCreate] = useEditorState('patients-create-open', false)
  const [scanning, scan] = useState(false)
  const [preview, fill] = useState<ScanPreview>()
  useEffect(() => {
    if (!create) fill(undefined)
  }, [create])
  useEffect(() => {
    if (!state?.qr || stationError) scan(false)
  }, [state?.qr, stationError])
  const [writing, setWriting] = useState(false),
    [pending, uncertain] = useState<Submission>()
  const [canRetry, setCanRetry] = useState(false)
  const [message, report] = useSaveNotice(),
    [saved, showSaved] = useState<{ visitId: string; label: string; internalCode: string }>()
  const [focusSearch, returnFocus] = useState(0)
  const resultsRef = useRef<HTMLElement>(null)
  const openedBy = useRef<HTMLButtonElement | null>(null)
  const ignoreScan = useRef(false)
  const searchRef = useRef<HTMLInputElement>(null),
    writeLock = useRef(false)
  const { ask, modal } = useConfirmation(writing || locking)
  const can = (action: string) =>
    !!state &&
    (state.actions?.includes(action) ??
      !['CORRECT_OWN_RECEPTION', 'SUPPLEMENT_IDENTITY', 'CORRECT_PATIENT_NUMBER'].includes(action))
  useDraft(!!pending, writing)
  useEffect(() => {
    const controller = new AbortController()
    void deskRead<DeskState>(user, 'flow', controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) {
          station(value)
          if (value.actions && !value.actions.includes('READ_DETAIL')) {
            setToday(undefined)
            openVisit(undefined)
            openHistory(undefined)
          }
          if (value.actions && !value.actions.includes('LOOKUP')) {
            listed(undefined)
            pick(undefined)
            openHistory(undefined)
          }
          failStation('')
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          if (e instanceof ApiError && [401, 403].includes(e.status)) {
            station(undefined)
            listed(undefined)
            setToday(undefined)
            pick(undefined)
            openVisit(undefined)
            showSaved(undefined)
            openHistory(undefined)
            setCreate(false)
            uncertain(undefined)
            setCanRetry(false)
            search('')
            setCursor([])
          }
          failStation(deskProblem(e))
        }
      })
    return () => controller.abort()
  }, [user, items, refreshCount, setCreate])
  const canLookup = can('LOOKUP'),
    canRead = can('READ_DETAIL')
  const canTrack = !!(state?.actions?.includes('TRACK_OPEN_COURSES') && items)
  const afterCode = cursor.at(-1)
  const showDirectory = canLookup && (tab === 'people' || (tab === 'desk' && !!term.trim()))
  const searching = showDirectory && (!directory || directory.term !== term || directory.afterCode !== afterCode)
  const target = comparison?.person
  const latest = comparison?.fromList
    ? searching
      ? undefined
      : directory?.items.find((row) => row.id === target?.id)
    : person
  // A refresh must never substitute another identity, course or shift in an open confirmation.
  const valid = !!(
    target &&
    state &&
    latest &&
    latest.id === target.id &&
    latest.version === target.version &&
    latest.course?.id === target.course?.id &&
    latest.course?.version === target.course?.version &&
    comparison.state.windowKey === state.windowKey &&
    comparison.state.epoch === state.epoch &&
    comparison.state.configVersion === state.configVersion &&
    canCompareBook(latest, state, can) &&
    !locking &&
    !pending &&
    !writing &&
    !stationError &&
    !failed
  )
  useEffect(() => {
    if (comparison && !valid) {
      compare(undefined)
      if (!stationError && !failed) report('Dữ liệu đã thay đổi. Hãy kiểm tra lại trước khi tiếp nhận.')
    }
  }, [comparison, valid, report, stationError, failed])
  useEffect(() => {
    if (!showDirectory) return
    const controller = new AbortController()
    const timer = window.setTimeout(
      () => {
        void deskPost<Directory>(user, 'patients/directory', { term, afterCode }, undefined, controller.signal)
          .then((value) => {
            if (!controller.signal.aborted) {
              listed({ ...value, term, afterCode, canRead })
              failFetch('')
              pick((current) =>
                current ? (value.items.find((candidate) => candidate.id === current.id) ?? current) : current
              )
            }
          })
          .catch((e) => {
            if (!controller.signal.aborted) {
              listed(undefined)
              failFetch(deskProblem(e))
              if (e instanceof ApiError && [401, 403].includes(e.status)) pick(undefined)
            }
          })
      },
      term ? 180 : 0
    )
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [user, term, showDirectory, canRead, afterCode, items, refreshCount])
  useEffect(() => {
    if (!canRead || tab !== 'today') return
    const controller = new AbortController()
    void deskPost<Today>(user, 'patients/today', { filter, offset }, undefined, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) {
          setToday({ ...value, filter, offset })
          failFetch('')
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          setToday(undefined)
          failFetch(deskProblem(e))
        }
      })
    return () => controller.abort()
  }, [user, canRead, tab, filter, offset, items, refreshCount])
  useEffect(() => {
    if (focusSearch) {
      const frame = requestAnimationFrame(() => searchRef.current?.focus())
      return () => cancelAnimationFrame(frame)
    }
  }, [focusSearch])
  useEffect(() => {
    if (canLookup && document.activeElement === document.body && !window.matchMedia('(pointer: coarse)').matches)
      searchRef.current?.focus()
  }, [canLookup])
  function refreshAll() {
    // A fresh job snapshot already invalidates the desk and its active list.
    if (!items) reload((n) => n + 1)
    refresh()
  }
  function searchFor(value: string) {
    search(value)
    setCursor([])
    failFetch('')
  }
  function closePerson() {
    pick(undefined)
    const trigger = openedBy.current
    openedBy.current = null
    requestAnimationFrame(() => {
      if (trigger?.isConnected && !trigger.disabled) trigger.focus()
      else
        (
          searchRef.current ?? resultsRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
        )?.focus()
    })
  }
  // Move focus only on a deliberate selection, never on a background refresh.
  function revealPanel() {
    if (!window.matchMedia('(max-width: 900px)').matches) return
    requestAnimationFrame(() => {
      const panel = resultsRef.current?.parentElement?.querySelector('aside')
      if (!panel || panel.closest('[inert]')) return
      panel.focus({ preventScroll: true })
      const main = panel.closest('main')
      if (main) main.scrollTop += panel.getBoundingClientRect().top - main.getBoundingClientRect().top - 12
    })
  }
  function select(p: Person) {
    revealPanel()
    pick(p)
    openVisit(undefined)
    report('')
  }
  function changeTab(next: Tab) {
    if (next === tab || writing || create || pending) return
    setTab(next)
    failFetch('')
  }
  function viewVisit(row: { visitId: string; displayName: string; internalCode: string }) {
    revealPanel()
    openVisit(row)
    pick(undefined)
  }
  async function run(body: Submission['body'], previous?: Submission, retryWrite = false) {
    if (writeLock.current) return false
    const selectedPerson = [target, person].find((p) => p && p.id === body.command.patientId)
    const selectedVisit = visit?.visitId === body.command.visitId ? visit : undefined
    const submitted = previous ?? {
      key: crypto.randomUUID(),
      body,
      label: String(
        body.command.displayName ?? selectedPerson?.displayName ?? selectedVisit?.displayName ?? 'Bệnh nhân'
      ),
      internalCode: selectedPerson?.internalCode ?? selectedVisit?.internalCode ?? ''
    }
    writeLock.current = true
    setWriting(true)
    report('')
    setCanRetry(false)
    if (body.command.action === 'CHECK_IN' || body.next?.action === 'CHECK_IN') showSaved(undefined)
    const path =
      previous && !retryWrite
        ? 'flow/intake-result'
        : body.next
          ? 'flow/intake'
          : body.command.action === 'REUSE_ORDER'
            ? 'visits/' + body.command.visitId + '/confirm-order'
            : 'flow'
    try {
      const response = await deskPost<Outcome | { value: object }>(user, path, body, submitted.key)
      const result: Outcome = 'value' in response ? { status: 'RECORDED', receipt: response } : response
      const first = 'first' in result ? result.first : result
      const second = 'second' in result ? result.second : undefined
      if (first.status !== 'RECORDED') {
        uncertain(submitted)
        setCreate(false)
        setCanRetry(true)
        report('Chưa tìm thấy kết quả. Có thể gửi lại chính lệnh cũ để máy chủ kiểm tra và ghi một lần.')
        return false
      }
      uncertain(undefined)
      setCreate(false)
      if (body.command.action === 'REQUEST_ORDER_VERIFICATION') {
        report('Đã gửi bác sĩ xác minh.', true)
        return true
      }
      if (body.command.action === 'DEFER') {
        openVisit(undefined)
        showSaved((current) => (current?.visitId === body.command.visitId ? undefined : current))
        report('Đã ghi hẹn quay lại.', true)
        return true
      }
      const { label, internalCode } = submitted
      const firstValue = first.receipt.value
      const finalValue = second?.status === 'RECORDED' ? second.receipt.value : firstValue
      if (second?.status === 'NOT_APPLIED') {
        if (firstValue.visitId) viewVisit({ visitId: firstValue.visitId, displayName: label, internalCode })
        else if (firstValue.internalCode) {
          setTab('people')
          searchFor(firstValue.internalCode)
          pick(undefined)
        }
        report(
          second.code === 'ACTIVE_VISIT' && firstValue.visitId
            ? 'Đã mở lượt có sẵn. Không tạo thêm lượt.'
            : (firstValue.visitId ? 'Đã mở lượt. ' : 'Đã lưu hồ sơ. ') +
                (second.code === 'ACTIVE_VISIT'
                  ? 'Lượt đã có. Mở lượt để tiếp tục.'
                  : deskProblem(new ApiError(409, second.code)))
        )
      } else if (second?.status === 'UNCONFIRMED') {
        if (firstValue.visitId) viewVisit({ visitId: firstValue.visitId, displayName: label, internalCode })
        else if (firstValue.internalCode) {
          setTab('people')
          searchFor(firstValue.internalCode)
          pick(undefined)
        }
        report(
          firstValue.visitId
            ? 'Đã mở lượt. Mở lại lượt để kiểm tra trạng thái chỉ định.'
            : 'Đã lưu hồ sơ. Chưa thấy lượt mới, hãy mở hồ sơ để tiếp nhận nếu khách còn ở quầy.'
        )
      } else if (finalValue.visitId) {
        const row = {
          visitId: finalValue.visitId,
          displayName: label,
          internalCode: firstValue.internalCode ?? internalCode
        }
        showSaved({ visitId: row.visitId, label, internalCode: row.internalCode })
        if (can('MEASURE') && !String(finalValue.status).match(/COMPLETED|LEFT_WAITING|INTERRUPTED/)) viewVisit(row)
        else {
          openVisit(undefined)
          pick(undefined)
          searchFor('')
          setTab('desk')
          returnFocus((n) => n + 1)
        }
        report('Đã ghi nhận lượt tại quầy.', true)
      } else {
        if (firstValue.internalCode) {
          setTab('people')
          searchFor(firstValue.internalCode)
        }
        report('Đã lưu hồ sơ.', true)
      }
      return true
    } catch (e) {
      const canReconcile = ['CREATE_PATIENT', 'CHECK_IN', 'REUSE_ORDER'].includes(body.command.action)
      if (canReconcile && (!(e instanceof ApiError) || e.status >= 500)) {
        uncertain(submitted)
        setCreate(false)
      }
      report(deskProblem(e))
      return false
    } finally {
      writeLock.current = false
      setWriting(false)
      refreshAll()
    }
  }
  function save(data: object, arrive: boolean) {
    if (!state || pending) return Promise.resolve(false)
    if (arrive && (!state.accepting || !state.windowKey)) {
      report('Ca đã ngừng nhận. Chọn chỉ lưu hồ sơ.')
      return Promise.resolve(false)
    }
    return run(
      commandBody(
        state,
        { action: 'CREATE_PATIENT', ...data },
        arrive ? { action: 'CHECK_IN', present: true, windowKey: state.windowKey } : undefined
      )
    )
  }
  const visitHead = (
    <div className={s.visitHead} aria-hidden='true'>
      <span>Bệnh nhân</span>
      <span>Trạng thái</span>
      <span>Thao tác</span>
    </div>
  )
  const visibleRows = (rows: Arrival[]) =>
    rows.map((row) => (
      <li key={row.visitId}>
        <div>
          <strong>{row.displayName}</strong>
          <small>
            {row.internalCode} · {clock.format(row.arrivedAt)}
          </small>
        </div>
        <span className={s.status}>
          {row.bucket === 'RETURNING' ? states.RETURNING : (states[row.status] ?? row.status)}
        </span>
        {row.bucket === 'RETURNING' ? (
          <button
            disabled={!canLookup || !!pending}
            onClick={() => {
              searchFor(row.internalCode)
              setTab('desk')
              openVisit(undefined)
              pick(undefined)
            }}
          >
            Tra hồ sơ
          </button>
        ) : row.bucket === 'OPEN' ? (
          <button onClick={() => viewVisit(row)}>Mở lượt</button>
        ) : (
          canLookup &&
          canRead && (
            <button
              onClick={() =>
                openHistory({
                  id: row.patientId,
                  internalCode: row.internalCode,
                  displayName: row.displayName,
                  visitId: row.visitId,
                  day: localDay.format(row.arrivedAt)
                })
              }
            >
              Xem chi tiết lượt
            </button>
          )
        )}
      </li>
    ))
  const pager = (back: () => void, next: () => void, hasBack: boolean, hasNext: boolean, busy = false) =>
    (hasBack || hasNext) && (
      <div className={s.pagination}>
        <button disabled={!hasBack} aria-disabled={busy || !hasBack} onClick={busy ? undefined : back}>
          Trang trước
        </button>
        <button disabled={!hasNext} aria-disabled={busy || !hasNext} onClick={busy ? undefined : next}>
          Trang sau
        </button>
      </div>
    )
  const directoryView = (
    <>
      {!canLookup ? (
        <EmptyState title='Chưa có quyền tra cứu hồ sơ' />
      ) : fetchError ? (
        <p role='alert'>{fetchError}</p>
      ) : !directory || directory.canRead !== canRead ? (
        tab === 'people' && !term ? (
          <LoadingSkeleton label='Đang tìm hồ sơ…' />
        ) : null
      ) : !directory.items.length && !searching ? (
        <EmptyState title='Chưa tìm thấy hồ sơ' />
      ) : (
        <>
          <table inert={searching} aria-busy={searching} className={s.directory} aria-label='Danh sách bệnh nhân'>
            <thead>
              <tr>
                <th scope='col'>Bệnh nhân</th>
                {canRead && (
                  <th scope='col' className={s.dayColumn}>
                    Ngày đến gần đây
                  </th>
                )}
                {canRead && (
                  <th scope='col' className={s.visitColumn}>
                    Lượt hiện tại
                  </th>
                )}
                <th scope='col' className={s.actionColumn}>
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {directory.items.map((p) => {
                const status = p.currentVisit
                  ? (states[p.currentVisit.status] ?? p.currentVisit.status)
                  : 'Không có lượt mở'
                return (
                  <tr key={p.id} data-selected={p.id === person?.id}>
                    <td>
                      <strong>{p.displayName}</strong>
                      <small>
                        {p.internalCode} · {p.birthDate ? displayDay(p.birthDate) : (p.birthYear ?? 'Chưa rõ năm sinh')}
                        {p.phoneTail && ` · •••• ${p.phoneTail}`}
                      </small>
                      {canRead && (
                        <span className={s.inlineVisit}>
                          Lượt hiện tại · <strong>{status}</strong>
                        </span>
                      )}
                    </td>
                    {canRead && (
                      <td>
                        <span className={s.mobileLabel}>Ngày đến gần đây</span>
                        <span className={s.dates}>
                          {p.days?.length === 0 && <small>Chưa có lần đến</small>}
                          {!p.days && '—'}
                          {p.days?.map((d) => (
                            <button
                              key={d}
                              aria-label={`Lịch sử ${p.internalCode} ngày ${displayDay(d)}`}
                              onClick={() =>
                                openHistory({
                                  id: p.id,
                                  internalCode: p.internalCode,
                                  displayName: p.displayName,
                                  day: d,
                                  days: p.days ?? []
                                })
                              }
                            >
                              {displayDay(d)}
                            </button>
                          ))}
                        </span>
                      </td>
                    )}
                    {canRead && (
                      <td className={s.visitColumn}>
                        {p.currentVisit ? <strong>{status}</strong> : <small>{status}</small>}
                      </td>
                    )}
                    <td>
                      <div className={s.shortcuts}>
                        <button
                          data-open-result
                          onClick={(event) => {
                            openedBy.current = event.currentTarget
                            select(p)
                          }}
                          aria-label={'Mở hồ sơ ' + p.internalCode}
                        >
                          Mở hồ sơ
                        </button>
                        {tab === 'desk' && state && canCompareBook(p, state, can) && (
                          <button
                            className={s.compare}
                            disabled={writing || !!pending || locking || !!stationError || failed}
                            aria-label={'Đối chiếu sổ ' + p.internalCode}
                            onClick={() => compare({ person: p, state, fromList: true })}
                          >
                            Đối chiếu sổ
                          </button>
                        )}
                        {canRead && p.currentVisit && (
                          <button
                            disabled={writing || !!pending}
                            aria-label={'Mở lượt ' + p.internalCode}
                            onClick={() =>
                              viewVisit({
                                visitId: p.currentVisit!.id,
                                displayName: p.displayName,
                                internalCode: p.internalCode
                              })
                            }
                          >
                            Mở lượt
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {pager(
            () => setCursor(cursor.slice(0, -1)),
            () => setCursor([...cursor, directory.nextCode!]),
            !!cursor.length,
            !!directory.nextCode,
            searching
          )}
        </>
      )}
    </>
  )
  const searchBar = (
    <div className={s.searchBar}>
      <label>
        <span>Tìm bệnh nhân</span>
        <input
          ref={searchRef}
          data-lookup
          type='search'
          maxLength={120}
          value={term}
          placeholder='Tìm theo mã hoặc họ tên'
          aria-busy={searching && !fetchError}
          aria-describedby='patient-search-help'
          autoComplete='off'
          onBlur={() => {
            ignoreScan.current = false
          }}
          onKeyDown={(e) => {
            if (ignoreScan.current && (e.key === 'Enter' || e.key === 'Escape')) {
              e.preventDefault()
              ignoreScan.current = false
            }
          }}
          onPaste={(e) => {
            if (!e.clipboardData.getData('text').includes('|')) return
            e.preventDefault()
            report('Dùng Quét QR hoặc nhập tay thông tin tìm kiếm.')
          }}
          onChange={(e) => {
            if (ignoreScan.current) return
            if (e.target.value.includes('|')) {
              // Discard the rest of a keyboard scan if it reached the search field.
              ignoreScan.current = e.target.value.endsWith('|')
              searchFor('')
              report('Dùng Quét QR hoặc nhập tay thông tin tìm kiếm.')
              return
            }
            searchFor(e.target.value)
          }}
        />
        <small id='patient-search-help' role='status'>
          {searching && !fetchError && (directory || term)
            ? 'Đang tìm hồ sơ…'
            : 'Cũng có thể tìm theo điện thoại, ngày sinh hoặc căn cước.'}
        </small>
      </label>
      {state?.qr && canLookup && can('CREATE_PATIENT') && (
        <button type='button' disabled={!!pending || writing || locking || !!stationError} onClick={() => scan(true)}>
          Quét QR
        </button>
      )}
      {can('CREATE_PATIENT') && (
        <button
          className={tab === 'desk' && term.trim() && directory?.items.length ? undefined : base.primary}
          disabled={!!pending || writing || (tab === 'desk' && !can('CHECK_IN'))}
          onClick={() => setCreate(true)}
        >
          {tab === 'people' ? 'Tạo hồ sơ' : 'Tạo và tiếp nhận'}
        </button>
      )}
    </div>
  )
  // Keep the applied filter and its rows together until the requested page arrives.
  const today = canRead ? todayPage : undefined
  const allVisits = today ? Object.values(today.counts).reduce((n, v) => n + v, 0) : 0
  const appliedFilter = today?.filter ?? filter
  const changingPage = !!today && (today.filter !== filter || today.offset !== offset)
  const total = today && (appliedFilter === 'ALL' ? allVisits : (today.counts[appliedFilter] ?? 0))
  const outsideResults =
    !!person &&
    tab === 'today' &&
    !!today &&
    !fetchError &&
    !changingPage &&
    !today.items.some((row) => row.patientId === person.id)
  function leave(action: () => void) {
    if (writing) return
    if (pending)
      ask({
        title: 'Rời quầy khi kết quả chưa rõ?',
        message: 'Lệnh có thể đã được ghi. Đối chiếu trước khi nhập lại.',
        action: 'Rời quầy',
        run: action
      })
    else action()
  }
  return (
    <div className={base.shell + ' ' + workspace.shell + ' ' + s.desk}>
      <WorkstationHeader
        user={user}
        names={names}
        busy={locking || writing}
        switchTo={(p) => leave(() => changeRole(p))}
        logout={() =>
          pending
            ? ask({
                title: 'Đăng xuất khi kết quả chưa rõ?',
                message: 'Lệnh có thể đã được ghi. Đối chiếu trước khi nhập lại.',
                action: 'Đăng xuất',
                cancel: 'Ở lại',
                run: endSession
              })
            : logout()
        }
      />
      <main data-position-entry className={s.main}>
        <div className={s.heading}>
          <div>
            <h1>Bệnh nhân</h1>
            <p>
              {state?.accepting ? 'Đang nhận bệnh' : state ? 'Đã ngừng nhận' : 'Đang kiểm tra ca'}
              {state?.cutoff && ` · Ngừng nhận ${clock.format(state.cutoff)}`}
            </p>
          </div>
          <button onClick={refreshAll}>Cập nhật</button>
        </div>
        {(error || message || stationError || failed) && (
          <div className={s.warning} role='alert'>
            {error || message || stationError || 'Chưa cập nhật được danh sách. Kiểm tra kết nối.'}
          </div>
        )}
        {pending && (
          <button disabled={writing} onClick={() => void run(pending.body, pending)}>
            Đối chiếu kết quả lệnh vừa gửi
          </button>
        )}
        {pending && canRetry && (
          <button disabled={writing} onClick={() => void run(pending.body, pending, true)}>
            Gửi lại đúng lệnh vừa đối chiếu
          </button>
        )}
        {saved && !visit && !person && tab === 'desk' && !term.trim() && (
          <div className={s.saved} role='status'>
            <span>
              Vừa tiếp nhận <strong>{saved.label}</strong>
            </span>
            <button
              onClick={() =>
                viewVisit({ visitId: saved.visitId, displayName: saved.label, internalCode: saved.internalCode })
              }
            >
              Mở lượt vừa nhận
            </button>
          </div>
        )}
        <div className={s.layout}>
          <section
            ref={resultsRef}
            className={s.results}
            onKeyDown={(event) => {
              if (showDirectory && !searching && !writing && !pending && !fetchError && directory)
                navigateResults(event, !afterCode && !directory.nextCode)
            }}
          >
            {!state ? (
              !stationError && !failed && <LoadingSkeleton label='Đang tải quầy tiếp nhận…' />
            ) : (
              <AnimatedTabs
                label='Bệnh nhân'
                value={tab === 'tracking' && !canTrack ? 'desk' : tab}
                onChange={changeTab}
                tabs={[
                  {
                    id: 'desk',
                    label: 'Tiếp nhận',
                    content: (
                      <>
                        {searchBar}
                        {term.trim() ? (
                          directoryView
                        ) : (
                          <>
                            <h2>Còn việc tại quầy</h2>
                            {!items ? (
                              !failed && <LoadingSkeleton label='Đang tải lượt tại quầy…' />
                            ) : items.length ? (
                              <>
                                {visitHead}
                                <ul className={s.rows}>
                                  {items.map((j) => (
                                    <li key={j.id}>
                                      <div>
                                        <strong>{j.patientName}</strong>
                                        <small>{j.patientCode}</small>
                                      </div>
                                      <span className={s.status}>{states[j.status] ?? j.next}</span>
                                      <button
                                        onClick={() =>
                                          viewVisit({
                                            visitId: j.visitId,
                                            displayName: j.patientName,
                                            internalCode: j.patientCode
                                          })
                                        }
                                      >
                                        Mở lượt
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              </>
                            ) : (
                              <EmptyState title='Chưa có lượt cần xử lý' />
                            )}
                          </>
                        )}
                      </>
                    )
                  },
                  {
                    id: 'people',
                    label: 'Danh sách bệnh nhân',
                    content: (
                      <>
                        {searchBar}
                        {directoryView}
                      </>
                    )
                  },
                  {
                    id: 'today',
                    label: 'Lượt hôm nay',
                    content: (
                      <>
                        {today && (
                          <p role='status'>
                            {displayDay(today.day)} · {allVisits} lượt · {today.patients} bệnh nhân · {today.present}{' '}
                            lượt đang có mặt
                          </p>
                        )}
                        {outsideResults && person && (
                          <p className={s.selectedContext} role='status'>
                            Hồ sơ đang mở · {person.displayName} ({person.internalCode}) ngoài kết quả này
                          </p>
                        )}
                        <div className={s.filters} role='group' aria-label='Lọc lượt hôm nay'>
                          {(Object.keys(filters) as TodayFilter[]).map((key) => (
                            <button
                              key={key}
                              aria-pressed={key === appliedFilter}
                              aria-busy={key === filter && changingPage}
                              onClick={() => {
                                if (key === filter) return
                                setFilter(key)
                                setOffset(0)
                                failFetch('')
                              }}
                            >
                              {filters[key]}
                              {today && ` ${key === 'ALL' ? allVisits : (today.counts[key] ?? 0)}`}
                            </button>
                          ))}
                        </div>
                        {!canRead ? (
                          <EmptyState title='Chưa có quyền xem lượt tại quầy' />
                        ) : fetchError ? (
                          <p role='alert'>{fetchError}</p>
                        ) : !today ? (
                          <LoadingSkeleton variant='detail' label='Đang tải lượt…' />
                        ) : today.items.length ? (
                          <>
                            {visitHead}
                            <ul className={s.rows} inert={changingPage}>
                              {visibleRows(today.items)}
                            </ul>
                          </>
                        ) : (
                          <EmptyState title='Chưa có lượt trong bộ lọc này' />
                        )}
                        {today &&
                          pager(
                            () => setOffset(Math.max(0, today.offset - 50)),
                            () => setOffset(today.offset + 50),
                            today.offset > 0,
                            today.offset + 50 < (total ?? 0),
                            changingPage
                          )}
                      </>
                    )
                  },
                  ...(canTrack && state && items
                    ? [
                        {
                          id: 'tracking' as const,
                          label: 'Theo dõi điều trị',
                          content: (
                            <CourseTracking
                              user={user}
                              now={state.now}
                              revision={items}
                              requestRevision={refreshCount}
                            />
                          )
                        }
                      ]
                    : [])
                ]}
              />
            )}
          </section>
          {state && person && (
            <PersonPanel
              key={person.id + ':' + person.version}
              person={person}
              outsideResults={outsideResults}
              user={user}
              state={state}
              compare={() => compare({ person, state, fromList: false })}
              busy={writing || !!pending}
              can={can}
              close={closePerson}
              onVisit={(id) =>
                viewVisit({ visitId: id, displayName: person.displayName, internalCode: person.internalCode })
              }
              run={run}
              identityUpdated={(version) => {
                pick({ ...person, version, hasNumber: true })
                refreshAll()
                report('Đã lưu thông tin căn cước.', true)
              }}
            />
          )}
          {state && visit && (
            <VisitPanel
              key={visit.visitId}
              visit={visit}
              user={user}
              busy={writing || !!pending}
              can={can}
              close={() => openVisit(undefined)}
              refresh={refreshAll}
              reload={items}
              run={run}
              next={() => {
                openVisit(undefined)
                searchFor('')
                setTab('desk')
                returnFocus((n) => n + 1)
              }}
            />
          )}
        </div>
      </main>
      {valid && target && state && (
        <BookCheckIn
          user={user}
          person={target}
          close={() => compare(undefined)}
          viewVisit={(visitId) => {
            compare(undefined)
            viewVisit({ visitId, displayName: target.displayName, internalCode: target.internalCode })
          }}
          review={() => {
            compare(undefined)
            openedBy.current = null
            select(target)
          }}
          accept={(book) => {
            compare(undefined)
            void run(
              commandBody(state, arrivalCommand(target, state), {
                action: 'REUSE_ORDER',
                matchedBook: true,
                sourceOrderId: book.sourceOrderId,
                sourceVersion: book.sourceVersion
              })
            )
          }}
        />
      )}
      {scanning && !create && state?.qr && canLookup && can('CREATE_PATIENT') && !stationError && (
        <PatientQrReader
          key={state.epoch + ':' + state.configVersion}
          user={user}
          today={localDay.format(state.now)}
          version={state.configVersion}
          close={() => scan(false)}
          findPatient={() => {
            scan(false)
            pick(undefined)
            openVisit(undefined)
            searchFor('')
            returnFocus((n) => n + 1)
          }}
          manual={() => {
            scan(false)
            setCreate(true)
          }}
          finish={(result) => {
            scan(false)
            fill(result)
            setCreate(true)
          }}
        />
      )}
      {state && create && can('CREATE_PATIENT') && (
        <WebPatientForm
          scan={preview}
          user={user}
          state={state}
          arrive={tab === 'desk'}
          term={term}
          close={() => setCreate(false)}
          busy={writing}
          save={save}
          canLookup={canLookup}
          canReceive={can('CHECK_IN')}
          lookup={(code) => {
            setCreate(false)
            searchFor(code)
            pick(undefined)
            openVisit(undefined)
          }}
        />
      )}
      {history && state && canLookup && canRead && (
        <ActivityView
          key={history.id}
          user={user}
          person={history}
          {...(history.visitId && { visitId: history.visitId })}
          now={state.now}
          range={history.day}
          close={() => openHistory(undefined)}
        />
      )}
      {account}
      {modal}
    </div>
  )
}
