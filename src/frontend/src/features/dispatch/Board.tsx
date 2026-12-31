import { BoardTime, BoardClock } from './BoardTime'
import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useConfirmation } from '../../hooks/useConfirmation'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatedTabs } from '../../shared/ui/Workspace'
import { DeskPage } from '../resources/DeskLayout'
import { Icon } from '../resources/Art'
import { type Bed, type Session } from '../resources/resources'
import { match as matchText } from '../../utils/search'
import { clock, hour, waiting } from '../intake/desk'
import base from '../resources/Resources.module.css'
import {
  alertDue,
  bedName,
  issue,
  methods,
  minutes,
  modeName,
  reasons,
  timed,
  titleOf,
  who,
  working,
  type Patient
} from './dispatch'
import { Workspace, Note } from './Workspace'
import { type BoardUI, useBoard } from './useBoard'
import { BedCard } from './BedCard'
import { stationView } from './stationView'
import w from './Coordination.module.css'
import { incidents, notices, target } from './careState'
import { BoardPanels } from './Panels'
import { CapacityStrip } from './Capacity'
import s from './Board.module.css'

export function DispatchPage() {
  return <Workspace>{(user, expire) => <Board user={user} expire={expire} />}</Workspace>
}
function Board({ user, expire }: { user: Session; expire: () => void }) {
  const ui = useBoard(user, expire)
  const b = ui.board
  return (
    <DeskPage section='board' user={user} readOnly={!ui.access.lead} busy={ui.busy || ui.loading} refresh={ui.reload}>
      {b ? (
        <BoardBody ui={{ ...ui, board: b }} />
      ) : (
        <main className={s.empty} role='status'>
          <Icon name={ui.error ? 'alert' : 'time'} />
          <h2>{ui.error || <LoadingSkeleton variant='compact' label='Đang đọc bảng điều phối…' />}</h2>
          {!ui.loading && (
            <div className={s.row}>
              <Link to='/intake'>Về tiếp nhận</Link>
              <button onClick={ui.reload}>Tải lại bảng</button>
            </div>
          )}
        </main>
      )}
    </DeskPage>
  )
}
const tabNames = ['Chờ giường', 'Chờ khám', 'Tạm vắng']
export function BoardBody({ ui }: { ui: BoardUI }) {
  return (
    <BoardTime server={ui.board.asOf}>
      <BoardContent ui={ui} />
    </BoardTime>
  )
}
function BoardContent({ ui }: { ui: BoardUI }) {
  const { board: b, access, now, open, selectBed, evalResult: r } = ui
  const [list, toggle] = useState(false)
  const [query, search] = useState('')
  const [chosen, change] = useState(0)
  const groups = [
    b.visits.filter((v) => v.state === 'QUEUED_FOR_BED'),
    b.visits.filter((v) =>
      ['WAITING_INITIAL_EXAM', 'IN_INITIAL_EXAM', 'PENDING_EXTERNAL', 'PENDING_ORDER_DETAILS'].includes(v.state)
    ),
    b.visits.filter((v) => v.state === 'TEMPORARILY_ABSENT')
  ]
  const selectedGroup = groups.findIndex((g) => g.some((x) => x.id === ui.selected))
  const tab = selectedGroup < 0 ? chosen : selectedGroup
  const group = groups[tab]!
  const visible = group.filter((v) => matchText(titleOf(v) + ' ' + methods(v), query))
  const v = visible.find((x) => x.id === ui.selected)
  const beds = b.beds.filter((x) => x.kind === 'TREATMENT_BED')
  const desks = b.beds.filter((x) => x.kind === 'EXAM_DESK')
  const [filter, filterBy] = useState('ALL')
  const lanes = [
    ['ALL', 'Tất cả'],
    ['READY', 'Sẵn sàng'],
    ['RESERVED', 'Đã giữ'],
    ['IN_TREATMENT', 'Đang điều trị'],
    ['CLEANING', 'Vệ sinh'],
    ['OFF', 'Tạm khóa']
  ] as const
  const matches = (bed: Bed, key: string) =>
    key === 'ALL' ||
    (key === 'OFF' && bed.admin !== 'ACTIVE') ||
    (bed.state === key && (key !== 'READY' || bed.admin === 'ACTIVE'))
  const displayed = beds.filter((x) => matches(x, filter))
  const orderRef = useQueueOrder(visible.map((x) => x.id).join('/'))
  const onDuty = b.employees.filter(working)
  const accepting = b.accepting && now < b.cutoff
  const plan = ui.stale ? undefined : r?.schedule.find((p) => p.visit === v?.id)
  const primary = plan?.parts.find((x) => x.kind === 'DIRECT' || x.kind === 'SETUP_DIRECT')
  const immediate = !!plan && plan.start === r?.asOf
  const count = immediate && b.mode === 'RECOMMEND_ONLY' ? (r?.proposal?.schedule.length ?? 0) : 0
  const disabled = ui.stale || ui.busy || ui.loading || now >= b.shiftEnd
  const faults = incidents(b)
  const reminders = notices(b, now).length + faults.length
  const handoffs = b.employees.filter((e) => e.pending).length
  const staffSummary =
    'Đi làm ' +
    onDuty.length +
    ' · Nghỉ ' +
    b.employees.filter((x) => x.duty === 'OFF_DUTY' && !x.pending).length +
    ' · Giữa giờ ' +
    b.employees.filter((x) => x.duty === 'ON_BREAK' && !x.pending).length +
    ' · Chờ bàn giao ' +
    handoffs
  const openBed = useCallback(
    (id: string) => {
      selectBed(id)
      open('bed')
    },
    [selectBed, open]
  )
  const map = filter === 'DESK' ? desks : displayed
  const actionable =
    access.lead &&
    tab === 0 &&
    !!v &&
    !ui.stale &&
    now < b.shiftEnd &&
    (v.guard === 'OVER_LIMIT' || (v.guard === 'ELIGIBLE' && (v.waitUntil ?? 0) <= now))
  return (
    <main className={s.page + ' ' + w.workspace}>
      <div className={w.top}>
        <div>
          <h1>Điều phối điều trị</h1>
          <p>
            {hour(b.start)} – {hour(b.shiftEnd)} · {b.extended ? 'Gia hạn đến' : 'Ngừng nhận'} {hour(b.cutoff)}
          </p>
        </div>
        <div className={w.clock}>
          <BoardClock />
          <small data-warn={!accepting || ui.stale}>
            {ui.stale
              ? 'Chưa đồng bộ'
              : accepting
                ? 'Đang nhận bệnh'
                : b.gate === 'PAUSED'
                  ? 'Tạm ngừng nhận'
                  : 'Đã hết giờ nhận'}
          </small>
        </div>
        <div className={w.tools}>
          {access.lead ? (
            <button disabled={ui.loading} onClick={() => open('settings')}>
              <Icon name='swap' />
              {modeName(b.mode)}
            </button>
          ) : (
            <span>{modeName(b.mode)}</span>
          )}
          {access.lead && (
            <button disabled={ui.loading} data-warn={reminders > 0} onClick={() => open('notices')}>
              <Icon name={faults.length ? 'alert' : 'time'} />
              Nhắc việc {reminders}
            </button>
          )}
          <button
            disabled={ui.loading}
            aria-label={'Nhân viên · ' + staffSummary}
            title={staffSummary}
            data-warn={handoffs > 0}
            onClick={() => open('staff')}
          >
            <Icon name='users' />
            {onDuty.length}/{b.employees.length}
            {handoffs > 0 && ' · ' + handoffs + ' bàn giao'}
          </button>
          <Link to='/intake'>
            <Icon name='plus' />
            Tiếp nhận
          </Link>
        </div>
      </div>
      {!!faults.length && access.lead && !ui.stale && (
        <Note warn>
          {bedName(b, faults[0]!.bed)} · {faults[0]!.label}
          <button disabled={ui.loading} onClick={() => open('notices')}>
            Xem {faults.length} sự cố
          </button>
        </Note>
      )}
      {b.autoResumeRequired && (
        <Note warn>
          Tự động tạm dừng sau sự cố. Các giữ chỗ được bảo toàn.
          {access.lead && (
            <button disabled={ui.loading} onClick={() => open('resume')}>
              Xem lại phân công
            </button>
          )}
        </Note>
      )}
      {ui.error && !ui.panel ? (
        <Note warn>
          {ui.error} · Cập nhật cuối {clock(b.asOf)} <button onClick={ui.reload}>Tính lại</button>
        </Note>
      ) : (
        ui.notice && !ui.panel && <Note>{ui.notice}</Note>
      )}
      {access.lead &&
        (now < b.shiftEnd ? (
          <CapacityStrip ui={ui} />
        ) : (
          <Note warn>Đã hết ca · Tiếp tục ghi nhận công việc và vệ sinh đang diễn ra.</Note>
        ))}
      <div className={w.body}>
        <section className={s.queue} aria-label='Hàng chờ'>
          <div className={s.between}>
            <h2>Hàng chờ</h2>
            <small>Cập nhật {clock(b.asOf)}</small>
          </div>
          <AnimatedTabs
            label='Nhóm hàng chờ'
            value={String(tab)}
            onChange={(id) => {
              const index = Number(id)
              if (index === tab) return
              change(index)
              search('')
              ui.pick(groups[index]?.[0]?.id ?? '')
            }}
            tabs={groups.map((g, i) => ({
              id: String(i),
              label: tabNames[i] + ' ' + g.length,
              content: i === tab && (
                <>
                  <label className={s.search}>
                    <Icon name='search' />
                    <input
                      type='search'
                      aria-label='Tìm trong hàng chờ'
                      value={query}
                      placeholder='Tên, mã hoặc thủ thuật'
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  <div className={s.overflow} ref={orderRef}>
                    {visible.map((x) => (
                      <QueueRow key={x.id} v={x} ui={ui} index={group.indexOf(x) + 1} />
                    ))}
                    {!visible.length && (
                      <div className={s.empty}>
                        {query ? 'Không tìm thấy lượt phù hợp' : 'Chưa có lượt trong nhóm này'}
                      </div>
                    )}
                  </div>
                  {v && (
                    <div className={s.qfoot}>
                      {access.presence && tab === 0 && (
                        <button disabled={disabled} onClick={() => open('wait')}>
                          <Icon name='time' />
                          Đặt chờ
                        </button>
                      )}
                      {access.presence && tab !== 1 && (
                        <Presence key={v.id + ':' + v.version + ':' + b.revision} ui={ui} v={v} disabled={disabled} />
                      )}
                      <Link to='/intake' aria-label='Mở quầy tiếp nhận'>
                        Tiếp nhận <Icon name='arrow' />
                      </Link>
                    </div>
                  )}
                </>
              )
            }))}
          />
        </section>
        <section className={w.clinic} aria-label='Sơ đồ phòng điều trị'>
          <div className={w.bar}>
            <h2>
              {filter === 'DESK' ? 'Bàn khám' : 'Giường điều trị'} <span>{map.length}</span>
            </h2>
            <select aria-label='Lọc trạng thái giường' value={filter} onChange={(e) => filterBy(e.target.value)}>
              {lanes.map(([key, label]) => (
                <option key={key} value={key}>
                  {label} · {beds.filter((x) => matches(x, key)).length}
                </option>
              ))}
              <option value='DESK'>Bàn khám · {desks.length}</option>
            </select>
            {access.lead && (
              <button disabled={ui.loading} onClick={() => open('correct')}>
                Đính chính buổi
              </button>
            )}
            <div>
              <button aria-label='Sơ đồ' title='Sơ đồ' aria-pressed={!list} onClick={() => toggle(false)}>
                <Icon name='grid' />
              </button>
              <button aria-label='Danh sách' title='Danh sách' aria-pressed={list} onClick={() => toggle(true)}>
                <Icon name='list' />
              </button>
            </div>
          </div>
          <div className={w.map} data-grid data-list={list} data-extra={map.length > 9}>
            {map.map((bed) => {
              const suggestion = ui.stale ? undefined : r?.schedule.find((x) => x.bed === bed.id && x.start === r.asOf)
              return (
                <BedCard
                  key={bed.id}
                  id={bed.id}
                  onOpen={openBed}
                  disabled={ui.loading || ui.stale}
                  highlight={immediate && bed.id === plan?.bed}
                  {...stationView(b, bed, now, ui.stale, suggestion, faults.find((x) => x.bed === bed.id)?.label)}
                />
              )
            })}
            {!map.length && (
              <p className={w.none}>
                {!beds.length && filter === 'ALL' ? (
                  <>
                    Chưa có giường điều trị. <Link to='/resources'>Xem nguồn lực</Link>
                  </>
                ) : (
                  <>
                    Không có vị trí phù hợp. <button onClick={() => filterBy('ALL')}>Hiện tất cả</button>
                  </>
                )}
              </p>
            )}
          </div>
          {actionable && (
            <div className={w.proposal}>
              <div>
                {ui.evaluating && !r ? (
                  <LoadingSkeleton variant='compact' label='Đang tìm phương án…' />
                ) : (
                  <>
                    <strong>{titleOf(v)}</strong>
                    {plan ? (
                      <p>
                        {immediate ? 'Đề xuất' : 'Dự kiến sau'} · {bedName(b, plan.bed)} ·{' '}
                        {primary && who(b, primary.employee)} · {hour(plan.start)} – {hour(plan.release)} ·{' '}
                        {minutes(plan.release - plan.start)}
                      </p>
                    ) : (
                      <p>{reasons[r?.skipped.find((x) => x.visit === v.id)?.reason ?? ''] ?? issue(v)}</p>
                    )}
                    {r?.termination === 'NO_FEASIBLE_PLAN_WITHIN_BUDGET' && (
                      <small data-warn>Hết thời gian tìm kiếm. Hãy tính lại.</small>
                    )}
                    {timed(r?.termination) && <small>Phương án tốt nhất đã kiểm tra · Đã chạm giới hạn</small>}
                  </>
                )}
              </div>
              {ui.evaluating ? (
                <button onClick={ui.cancelEvaluate}>Hủy tính</button>
              ) : (
                <div className={s.row}>
                  {v.guard === 'OVER_LIMIT' ? (
                    <button disabled={disabled} onClick={() => open('excess')}>
                      Xem vượt buổi
                    </button>
                  ) : (
                    <button
                      disabled={disabled || v.guard !== 'ELIGIBLE' || (v.waitUntil ?? 0) > now}
                      onClick={() => open('manual')}
                    >
                      Xếp tay
                    </button>
                  )}
                  {count > 0 ? (
                    <button className={base.primary} disabled={disabled} onClick={() => open('recommend')}>
                      Xem và duyệt {count} lượt
                    </button>
                  ) : (
                    <button disabled={disabled} onClick={ui.reload}>
                      Tính lại
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
      {ui.panel && <BoardPanels key={ui.panel} ui={ui} />}
    </main>
  )
}

function Presence({ ui, v, disabled }: { ui: BoardUI; v: Patient; disabled: boolean }) {
  const { ask, modal } = useConfirmation(ui.busy)
  const back = v.state === 'TEMPORARILY_ABSENT'
  const action = back ? 'Đã trở lại' : 'Tạm vắng'
  return (
    <>
      <button
        disabled={disabled}
        onClick={() =>
          ask({
            title: action + '?',
            message:
              titleOf(v) +
              (back
                ? ' · Đã có mặt tại quầy, giữ thứ tự chờ ban đầu.'
                : ' · Giữ thời gian đã chờ, tạm ngừng xếp giường.'),
            action,
            run: () =>
              void ui.send({
                path: 'visits/' + v.id + '/' + (back ? 'return' : 'temporary-absence'),
                data: { ...target(v), confirmed: true },
                reason: action,
                message: v.code + ' · ' + action
              })
          })
        }
      >
        {action}
      </button>
      {!disabled && modal}
    </>
  )
}
function QueueRow({ v, ui, index }: { v: Patient; ui: BoardUI; index: number }) {
  const { board: b, now } = ui
  const alert = ui.access.lead && v.state === 'QUEUED_FOR_BED' && alertDue(b, v, now)
  const plan = ui.stale ? undefined : ui.evalResult?.schedule.find((p) => p.visit === v.id)
  const warning = v.waitUntil ? (v.waitUntil > now ? 'Xét lại lúc ' + hour(v.waitUntil) : 'Đến hạn xét lại') : null
  return (
    <button data-queue-id={v.id} className={s.entry} onClick={() => ui.pick(v.id)} aria-pressed={ui.selected === v.id}>
      <span>{String(index).padStart(2, '0')}</span>
      <div>
        <div className={s.between}>
          <strong>{v.name}</strong>
          <small data-warn={alert}>{waiting(v.queued, now)}</small>
        </div>
        <p>
          {v.code} · Đến {hour(v.arrived)} · {v.completed}/{v.total ?? '—'} buổi
        </p>
        <p>{methods(v)}</p>
        {!plan && !warning && v.guard !== 'ELIGIBLE' && v.items.length > 0 && <small data-warn>{issue(v)}</small>}
        {alert && <small data-warn>Chờ lâu{v.bypasses > 0 && ' · Đã bị vượt ' + v.bypasses + ' lượt'}</small>}
        {warning && <small data-warn>{warning}</small>}
        {plan && (
          <small className={s.good}>
            {plan.start === ui.evalResult?.asOf ? 'Đề xuất' : 'Dự kiến sau'} {bedName(b, plan.bed)} · {hour(plan.start)}
          </small>
        )}
      </div>
    </button>
  )
}

function useQueueOrder(order: string) {
  const ref = useRef<HTMLDivElement>(null)
  const offsets = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    const list = ref.current
    if (!list) return
    const next = new Map<string, number>()
    const token = getComputedStyle(list).getPropertyValue('--motion-tab').trim()
    const duration = parseFloat(token) * (token.endsWith('ms') ? 1 : 1000)
    for (const row of list.querySelectorAll<HTMLElement>('[data-queue-id]')) {
      const id = row.dataset.queueId!,
        y = row.offsetTop,
        old = offsets.current.get(id)
      next.set(id, y)
      if (old !== undefined && old !== y && duration > 0 && row.animate && Math.abs(old - y) < list.clientHeight)
        row.animate([{ transform: 'translateY(' + (old - y) + 'px)' }, { transform: 'translateY(0)' }], {
          duration,
          easing: 'ease-out'
        })
    }
    offsets.current = next
  }, [order])
  return ref
}
