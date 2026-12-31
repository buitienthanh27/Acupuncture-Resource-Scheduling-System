import { useClock } from '../../hooks/useClock'
import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useFeatures } from '../../hooks/useFeatures'
import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router'
import type { DeskSession } from '../account/Session'
import { DeskPage } from '../resources/DeskLayout'
import { Icon } from '../resources/Art'
import base from '../resources/Resources.module.css'
import { badge, clock, date, gateState, hour, progress, rights, states, waiting, type Desk, type Visit } from './desk'
import { useDesk, type Controller } from './useDesk'
import { IntakePanel } from './IntakePanel'
import s from './Intake.module.css'

function DeskTime({ server }: { server: number }) {
  const now = useClock(server)
  return (
    <>
      {date(now)} <span>·</span> {clock(now)}
    </>
  )
}

export function Intake() {
  const features = useFeatures()
  const session = useOutletContext<DeskSession | undefined>()
  const [target] = useState(() => session?.profile?.current)
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'queue' ? 'queue' : 'people'
  const ui = useDesk(target?.code, tab === 'queue')
  const { space, choice, query, setQuery, select, busy, blocked } = ui
  const changeTab = (next: string) => {
    if (tab !== next) setParams(next === 'queue' ? { tab: 'queue' } : {})
  }
  const [filter, setFilter] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const data = space?.data
  const who = rights(space?.user.roles ?? [])
  const ready = !!space
  useEffect(() => {
    if (ready && tab === 'people') field.current?.focus()
  }, [ready, tab])
  useEffect(() => {
    if (!target || !session || session.profile.current !== target || !data || busy) return
    session.profile.current = undefined
    const person = data.people.find((p) => p.id === target.id && p.internalCode === target.code)
    if (person && !blocked && query === target.code) select({ kind: 'profile', person })
  }, [target, session, data, busy, blocked, query, select])
  const chosen = choice && 'person' in choice ? choice.person.id : null
  const queue = data?.queue ?? []
  const held = new Map(queue.map((v) => [v.patientId, v]))
  const matches =
    data?.people.filter(
      (p) =>
        !filter ||
        (filter === 'active'
          ? held.has(p.id)
          : filter === 'course'
            ? !!p.course
            : filter === 'review'
              ? p.historyReviewRequired
              : !held.has(p.id))
    ) ?? []
  const gate = data && gateState(data, ui.now)
  const window = data?.window
  return (
    <DeskPage
      section='intake'
      user={space?.user}
      readOnly={!who.write && !who.clinical}
      busy={busy || !!choice}
      refresh={ui.reload}
    >
      {!data || !space ? (
        <main className={s.lock} aria-live='polite'>
          <Icon name={ui.locked ? 'lock' : 'time'} />
          <h2>
            {ui.locked ? (
              'Cần đăng nhập lại'
            ) : busy ? (
              <LoadingSkeleton variant='compact' label='Đang tải quầy tiếp nhận…' />
            ) : (
              'Chưa thể mở quầy'
            )}
          </h2>
          <p>{ui.locked ? 'Phiên làm việc đã thay đổi hoặc hết hạn.' : ui.error}</p>
          {!busy && <button onClick={ui.reload}>Thử lại</button>}
        </main>
      ) : (
        <div className={base.layout}>
          <main className={s.workspace} inert={!!choice}>
            <div className={s.subnav}>
              <nav aria-label='Nghiệp vụ quầy'>
                <button aria-pressed={tab === 'people'} onClick={() => changeTab('people')}>
                  Hồ sơ bệnh nhân
                </button>
                <button aria-pressed={tab === 'queue'} onClick={() => changeTab('queue')}>
                  Lượt đang hoạt động
                  <span>{queue.length}</span>
                </button>
                {import.meta.env.MODE !== 'web' && features.history && (who.write || who.clinical) && (
                  <Link className={s.historyLink} to='/intake/history-import'>
                    Nhập lịch sử
                  </Link>
                )}
                {import.meta.env.MODE !== 'web' && (
                  <>
                    <Link className={s.historyLink} to='/intake/print-sheet'>
                      Phiếu dự phòng
                    </Link>
                    <Link className={s.historyLink} to='/intake/backfill'>
                      Nhập bù
                    </Link>
                  </>
                )}
              </nav>
              <button
                className={s.gate}
                data-open={gate?.available}
                disabled={busy || blocked}
                onClick={() => select({ kind: 'gate' })}
              >
                <Icon name={gate?.available ? 'ready' : 'time'} />
                {gate?.label}
                {window && (
                  <small>
                    {hour(window.start)} – {hour(window.end)}
                  </small>
                )}
                <Icon name='arrow' />
              </button>
            </div>
            <header className={s.heading}>
              <div>
                <h1>{tab === 'people' ? 'Tiếp nhận bệnh nhân' : 'Lượt đang hoạt động'}</h1>
                <p>
                  <DeskTime server={data.now} />
                  {window && gate?.cutoff && (
                    <>
                      {' '}
                      <span>·</span> Ngừng nhận lúc <strong>{hour(gate.cutoff)}</strong>
                    </>
                  )}
                </p>
              </div>
              {tab === 'people' && who.write && (
                <div>
                  <button disabled={busy || blocked} onClick={() => select({ kind: 'csv' })}>
                    <Icon name='book' />
                    Nhập CSV
                  </button>
                  <button className={base.primary} disabled={busy || blocked} onClick={() => select({ kind: 'new' })}>
                    <Icon name='plus' />
                    Thêm bệnh nhân
                  </button>
                </div>
              )}
            </header>
            {ui.notice && (
              <p className={s.success} role='status'>
                <Icon name='ready' />
                {ui.notice}
              </p>
            )}
            {ui.error && !choice && (
              <div className={base.warning} role='alert'>
                {ui.error}
                <button disabled={busy} onClick={ui.reload}>
                  Tải lại
                </button>
              </div>
            )}
            {tab === 'people' ? (
              <>
                <div className={base.filters}>
                  <label>
                    <Icon name='search' />
                    <input
                      ref={field}
                      aria-label='Tìm bệnh nhân'
                      type='search'
                      autoComplete='off'
                      value={query}
                      maxLength={120}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder='Mã, họ tên hoặc điện thoại'
                    />
                  </label>
                  <select value={filter} aria-label='Lọc trạng thái' onChange={(e) => setFilter(e.target.value)}>
                    <option value=''>Tất cả trạng thái</option>
                    <option value='active'>Đang có lượt</option>
                    <option value='new'>Chưa có lượt</option>
                    <option value='course'>Có liệu trình mở</option>
                    <option value='review'>Cần đối chiếu</option>
                  </select>
                </div>
                <div className={s.table} aria-busy={busy}>
                  <table className={s.people}>
                    <thead>
                      <tr>
                        <th>Mã bệnh nhân</th>
                        <th>Họ và tên</th>
                        <th>Năm sinh</th>
                        <th>Điện thoại</th>
                        <th>Liệu trình</th>
                        <th className={s.optional}>Buổi gần nhất</th>
                        <th>Trạng thái</th>
                        <th>
                          <span>Hồ sơ</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {matches.map((p) => {
                        const visit = held.get(p.id)
                        const open = () => {
                          if (!busy && !blocked) select({ kind: 'profile', person: p })
                        }
                        const warn =
                          p.historyReviewRequired || (!!p.course?.total && p.course.completed >= p.course.total)
                        return (
                          <tr key={p.id} data-selected={chosen === p.id} onClick={open}>
                            <td>{p.internalCode}</td>
                            <td>
                              <strong>{p.displayName}</strong>
                            </td>
                            <td data-caption='Năm sinh'>{p.birthYear ?? '—'}</td>
                            <td data-caption='Điện thoại'>{p.phoneTail ? '•••• ' + p.phoneTail : '—'}</td>
                            <td data-caption='Liệu trình'>{progress(p)}</td>
                            <td className={s.optional} data-caption='Buổi gần nhất'>
                              {p.lastAt ? date(p.lastAt) : '—'}
                            </td>
                            <td>
                              <span className={s.badge} data-warn={warn}>
                                <Icon name={warn ? 'alert' : visit ? 'time' : 'book'} />
                                {badge(p, visit)}
                              </span>
                            </td>
                            <td>
                              <button
                                disabled={busy || blocked}
                                aria-label={'Xem ' + p.displayName + ' ' + p.internalCode}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  open()
                                }}
                              >
                                Xem
                                <Icon name='arrow' />
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  {!matches.length && (
                    <div className={s.empty}>
                      <Icon name='search' />
                      <h2>
                        {busy ? (
                          <LoadingSkeleton variant='compact' label='Đang tìm…' />
                        ) : query || filter ? (
                          'Không tìm thấy bệnh nhân phù hợp'
                        ) : (
                          'Chưa có hồ sơ bệnh nhân'
                        )}
                      </h2>
                      <p>
                        {query || filter
                          ? 'Kiểm tra lại từ khóa hoặc bộ lọc.'
                          : 'Có thể thêm bệnh nhân đầu tiên hoặc nhập hồ sơ từ tệp CSV.'}
                      </p>
                    </div>
                  )}
                </div>
                <small>
                  {matches.length} hồ sơ hiển thị
                  {data.people.length === 50 ? ' · Tìm theo mã hoặc tên để thu hẹp danh sách' : ''}
                </small>
              </>
            ) : (
              <Queue data={data} ui={ui} />
            )}
          </main>
          {choice && <IntakePanel choice={choice} ui={ui} data={data} user={space.user} />}
        </div>
      )}
    </DeskPage>
  )
}

function Queue({ data, ui }: { data: Desk; ui: Controller }) {
  const [filter, set] = useState('')
  const rows = data.queue.filter((v) => !filter || v.state === filter)
  const open = (visit: Visit) => {
    if (!ui.busy && !ui.blocked) ui.select({ kind: 'visit', visit })
  }
  return (
    <>
      <div className={s.desks}>
        {data.desks.map((d) => {
          const exam = data.queue.find((v) => v.examDeskId === d.id && v.state === 'IN_INITIAL_EXAM')
          const hold = data.holds.find((h) => h.id === d.id && h.start <= ui.now && (!h.end || h.end > ui.now))
          return (
            <div key={d.id}>
              <Icon name='work' />
              <strong>{d.code}</strong>
              <span>
                {exam
                  ? 'Đang khám · ' + exam.internalCode
                  : hold?.end
                    ? 'Bận đến ' + clock(hold.end)
                    : !d.available || hold
                      ? 'Chưa sẵn sàng'
                      : 'Sẵn sàng'}
              </span>
            </div>
          )
        })}
        <select aria-label='Lọc hàng chờ' value={filter} onChange={(e) => set(e.target.value)}>
          <option value=''>Tất cả lượt hoạt động</option>
          {Object.entries(states).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <div className={s.table}>
        <table className={s.queue}>
          <thead>
            <tr>
              <th>Bệnh nhân</th>
              <th>Năm sinh</th>
              <th>Có mặt</th>
              <th>Trạng thái</th>
              <th>Thời gian</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((v) => {
              const overdue = v.state === 'IN_INITIAL_EXAM' && v.due !== null && ui.now >= v.due
              const old = v.windowKey !== data.window?.key
              return (
                <tr key={v.id} onClick={() => open(v)}>
                  <td>
                    <strong>{v.displayName}</strong>
                    <small>{v.internalCode}</small>
                  </td>
                  <td data-caption='Năm sinh'>{v.birthYear ?? '—'}</td>
                  <td data-caption='Có mặt'>
                    {hour(v.arrivedAt)}
                    <small>{old ? v.windowKey : date(v.arrivedAt)}</small>
                  </td>
                  <td>
                    <span className={s.badge} data-warn={old || overdue}>
                      <Icon name='time' />
                      {states[v.state]}
                    </span>
                  </td>
                  <td data-caption='Thời gian'>
                    {overdue
                      ? 'Quá dự kiến ' + waiting(v.due!, ui.now)
                      : v.state === 'IN_INITIAL_EXAM' && v.due
                        ? 'Dự kiến ' + hour(v.due)
                        : waiting(v.queuedAt ?? v.arrivedAt, ui.now)}
                  </td>
                  <td>
                    <button
                      disabled={ui.busy || ui.blocked}
                      onClick={(e) => {
                        e.stopPropagation()
                        open(v)
                      }}
                      aria-label={'Xem lượt ' + v.internalCode}
                    >
                      Xem lượt
                      <Icon name='arrow' />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!rows.length && <p className={s.empty}>Chưa có lượt trong nhóm này.</p>}
      </div>
    </>
  )
}
