import SearchSelect from '../../components/SearchSelect'
import { useEffect, useRef, useState } from 'react'
import { clock, hour } from '../intake/desk'
import base from '../resources/Resources.module.css'
import { ApiError } from '../resources/api'
import {
  availability,
  bedName,
  compute,
  device,
  minutes,
  monitor,
  person,
  phase,
  problem,
  sameVersion,
  timed,
  titleOf,
  who,
  working,
  type Board,
  type Evaluation,
  type Patient,
  type Plan
} from './dispatch'
import type { BoardUI } from './useBoard'
import { Drawer, Note, Reason } from './Workspace'
import type { ReactNode } from 'react'
import s from './Board.module.css'

export function Timeline({ board: b, plan: p }: { board: Board; plan: Plan }) {
  const v = person(b, p.visit)!
  return (
    <article className={s.summary}>
      <h3>
        {titleOf(v)} · {bedName(b, p.bed)}
      </h3>
      <p>
        {hour(p.start)} – {hour(p.release)} · {minutes(p.release - p.start)} · Tiến độ {v.completed}/{v.total ?? '—'}{' '}
        buổi
      </p>
      <div className={s.timeline}>
        {p.parts.map((x, i) => {
          const next = p.parts[i + 1]?.start ?? p.release
          const label = v.items.find((t) => t.id === x.item)?.name
          return (
            <div key={i}>
              <div>
                <time>
                  {hour(x.start)} – {hour(x.end)}
                </time>
                <div>
                  <strong>
                    {x.kind === 'DIRECT'
                      ? label
                      : phase[x.kind] + ' · ' + (x.kind === 'MOVE' ? device(b, x.equipment) : label)}
                  </strong>
                  <p>
                    {x.kind === 'MACHINE_RUN' ? 'Giám sát · ' : ''}
                    {who(b, x.employee)}
                    {x.equipment && x.kind !== 'MOVE' ? ' · ' + device(b, x.equipment) : ''}
                  </p>
                </div>
              </div>
              {next > x.end && (
                <div>
                  <time>
                    {hour(x.end)} – {hour(next)}
                  </time>
                  <p>
                    {next === p.release ? 'Vệ sinh giường' : 'Chuyển thủ thuật và vệ sinh'} · {who(b, x.employee)}
                  </p>
                </div>
              )}
            </div>
          )
        })}
      </div>
      <small>
        Kết thúc điều trị {hour(p.treatmentEnd)} · Dự kiến sẵn sàng {hour(p.release)} sau xác nhận
      </small>
    </article>
  )
}

type Props = { ui: BoardUI; feedback: ReactNode }
export function Recommendation({ ui, feedback }: Props) {
  const { board: b, evalResult: r } = ui
  const group = r?.proposal?.schedule ?? []
  const current = group.find((p) => p.visit === ui.selected) ?? group[0]
  const v = current && person(b, current.visit)
  const prior = b.employees.filter((e) => v?.prior.includes(e.id))
  return (
    <Drawer
      title={group.length > 1 ? 'Duyệt phân công nhiều giường' : 'Chi tiết phương án'}
      feedback={feedback}
      sub={'Dữ liệu lúc ' + clock(b.asOf)}
      busy={ui.busy}
      close={() => ui.open()}
      wide={group.length > 1}
      footer={
        <>
          {v && (
            <button
              disabled={ui.busy || ui.stale}
              onClick={() => {
                ui.pick(v.id)
                ui.open('manual')
              }}
            >
              Xếp tay
            </button>
          )}
          <button
            className={base.primary}
            disabled={!group.length || !r?.signature || ui.stale || ui.busy}
            onClick={() =>
              void ui.send({
                path: 'dispatch/commit',
                data: { ...r!.proposal, signature: r!.signature, source: 'RECOMMENDED_APPROVED' },
                reason: 'Duyệt phương án đề xuất',
                message: 'Đã giữ chỗ cho ' + group.length + ' lượt. Chưa bắt đầu điều trị.'
              })
            }
          >
            {ui.busy ? 'Đang lưu…' : 'Duyệt ' + group.length + ' phân công'}
          </button>
        </>
      }
    >
      {timed(r?.termination) && (
        <Note warn>Phương án tốt nhất đã kiểm tra · {r?.exploredCount} phương án. Đã chạm giới hạn tính.</Note>
      )}
      <Note>Kiểm tra và giữ chỗ cho cả nhóm trong một lần. Điều trị chỉ bắt đầu sau xác nhận riêng.</Note>
      <div className={group.length > 1 ? s.pair : undefined}>
        {group.map((p) => (
          <Timeline key={p.visit} board={b} plan={p} />
        ))}
      </div>
      {v && (
        <>
          <h3>Vì sao chọn phương án này cho {v.code}?</h3>
          <p>
            Đủ kỹ năng và trống lịch theo từng bước, đáp ứng tải giám sát và kịp vệ sinh trước {hour(b.shiftEnd)}. Xét
            thứ tự chờ và số lượt hoàn tất trước khi{' '}
            {b.preferences.tieBreakMode === 'CONTINUITY' ? 'ưu tiên người từng phục vụ' : 'cân bằng tải'}.
          </p>
          <h3>Người từng phục vụ · {v.name}</h3>
          {!prior.length && <p>Chưa có người từng phục vụ trong danh sách nhân viên hiện tại.</p>}
          {prior.map((e) => (
            <div className={s.between} key={e.id}>
              <strong>{e.name}</strong>
              <span>
                {availability(e)} · Giám sát {monitor(e)}
              </span>
            </div>
          ))}
          {prior.some((e) => e.busy || !working(e)) && (
            <Note>Ưu tiên người có thể tiếp nhận ngay. Không chờ người cũ đang bận.</Note>
          )}
        </>
      )}
    </Drawer>
  )
}

export function Manual({ ui, v, feedback }: Props & { v: Patient }) {
  const { board: b } = ui
  const [draft, edit] = useState({
    bed: ui.evalResult?.schedule.find((p) => p.visit === v.id)?.bed ?? '',
    employee: '',
    machine: '',
    monitor: '',
    closer: '',
    mover: ''
  })
  const [data, set] = useState<Evaluation>(),
    [error, fail] = useState('')
  const [reason, change] = useState(''),
    [reasons, explain] = useState<Record<string, string>>({})
  const [busy, run] = useState(false)
  const ac = useRef<AbortController | undefined>(undefined)
  useEffect(() => () => ac.current?.abort(), [])
  const machine = b.machines.find((x) => x.id === draft.machine)
  const devices = v.items.flatMap((x) => (x.device ? [x.device] : []))
  const plan = data?.proposal?.schedule[0]
  const earlier = data?.earlier ?? []
  const blocked = ui.stale || ui.busy
  const eligible =
    plan && reason.trim() && (!earlier.length || (ui.access.presence && earlier.every((id) => reasons[id]?.trim())))
  function choose(key: keyof typeof draft, value: string) {
    ac.current?.abort()
    set(undefined)
    fail('')
    explain({})
    run(false)
    edit({
      ...draft,
      [key]: value,
      ...(key === 'bed' ? { machine: '', mover: '' } : key === 'machine' ? { mover: '' } : {})
    })
  }
  async function preview() {
    const op = new AbortController()
    ac.current = op
    run(true)
    fail('')
    set(undefined)
    explain({})
    try {
      const manual = {
        visit: v.id,
        ...Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, value || null]))
      }
      const r = await compute<Evaluation>(ui.user, 'dispatch/evaluate', { manual }, op.signal)
      if (op.signal.aborted) return
      if (!sameVersion(b, r)) throw new ApiError(409, 'STALE_REVISION')
      set(r)
    } catch (e) {
      if (op.signal.aborted) return
      if (e instanceof ApiError && (e.code === 'STALE_REVISION' || [401, 403].includes(e.status))) ui.handle(e)
      else fail(problem(e))
    } finally {
      if (!op.signal.aborted) run(false)
    }
  }
  function employee(key: 'employee' | 'closer' | 'monitor' | 'mover', label: string) {
    return (
      <label>
        {label}
        <SearchSelect value={draft[key]} onChange={(e) => choose(key, e.target.value)}>
          <option value=''>Tự chọn theo lịch trống</option>
          {b.employees.map((x) => (
            <option
              key={x.id}
              value={x.id}
              disabled={!x.canTreat || !working(x) || (key === 'monitor' && !x.monitorLimit)}
            >
              {x.name} · {availability(x)}
              {v.prior.includes(x.id) ? ' · Từng phục vụ' : ''}
            </option>
          ))}
        </SearchSelect>
      </label>
    )
  }
  return (
    <Drawer
      title='Phân công thủ công'
      wide
      sub={titleOf(v)}
      close={() => ui.open()}
      feedback={feedback}
      busy={ui.busy}
      footer={
        <>
          <button disabled={!draft.bed || busy || blocked} onClick={() => void preview()}>
            {busy ? 'Đang kiểm tra…' : 'Kiểm tra lịch'}
          </button>
          <button
            className={base.primary}
            disabled={!eligible || blocked || busy}
            onClick={() =>
              void ui.send({
                path: 'dispatch/commit',
                reason,
                message: 'Đã giữ chỗ cho ' + titleOf(v),
                data: {
                  ...data!.proposal,
                  source: 'MANUAL_OVERRIDE',
                  exceptions: earlier.map((id) => ({ earlier: id, later: v.id, reason: reasons[id] }))
                }
              })
            }
          >
            Xác nhận phân công
          </button>
        </>
      }
    >
      <h3>{v.items.map((i) => i.name + ' · ' + i.minutes + ' phút').join(' + ')}</h3>
      <div className={s.pair}>
        <label>
          Giường điều trị
          <SearchSelect value={draft.bed} onChange={(e) => choose('bed', e.target.value)}>
            <option value=''>Chọn giường</option>
            {b.beds
              .filter((x) => x.kind === 'TREATMENT_BED')
              .map((x) => {
                const ok = x.state === 'READY' && x.admin === 'ACTIVE'
                return (
                  <option key={x.id} value={x.id} disabled={!ok}>
                    {x.code} · {ok ? 'Sẵn sàng' : 'Chưa sẵn sàng'}
                  </option>
                )
              })}
          </SearchSelect>
        </label>
        {employee('employee', 'Nhân viên trực tiếp')}
        {!!devices.length && (
          <>
            <label>
              Máy điều trị
              <SearchSelect value={draft.machine} onChange={(e) => choose('machine', e.target.value)}>
                <option value=''>Tự chọn máy phù hợp</option>
                {b.machines
                  .filter((m) => devices.includes(m.device))
                  .map((x) => (
                    <option
                      key={x.id}
                      value={x.id}
                      disabled={x.admin !== 'ACTIVE' || (x.mobility === 'FIXED_TO_STATION' && x.location !== draft.bed)}
                    >
                      {x.code} ·{' '}
                      {x.mobility === 'PORTABLE_POOL' ? 'Di động' : x.location ? bedName(b, x.location) : 'Chưa gắn'}
                      {x.occupied ? ' · Đang bận' : ''}
                    </option>
                  ))}
              </SearchSelect>
            </label>
            {employee('monitor', 'Người giám sát')}
            {employee('closer', 'Người kết thúc')}
            {machine?.mobility === 'PORTABLE_POOL' &&
              machine.location !== draft.bed &&
              employee('mover', 'Người chuyển máy')}
          </>
        )}
      </div>
      <details>
        <summary>Xem tải và tình trạng từng nhân viên</summary>
        <Roster board={b} />
      </details>
      {error && <Note warn>{error} Hãy thử đổi người hoặc giường rồi kiểm tra lại.</Note>}
      {plan && <Timeline board={b} plan={plan} />}
      {!!earlier.length && (
        <Note warn>
          <strong>Phải xác nhận ngoại lệ thứ tự</strong>
          {earlier.map((id) => {
            const x = person(b, id)!
            return (
              <div key={id}>
                <p>
                  {titleOf(x)} chờ từ {hour(x.queued)} · Số lần bị vượt {x.bypasses} → {x.bypasses + 1}
                </p>
                {ui.access.presence && (
                  <Reason
                    label={'Cho ' + v.code + ' vượt ' + x.code}
                    value={reasons[id] ?? ''}
                    change={(t) => explain({ ...reasons, [id]: t })}
                  />
                )}
              </div>
            )
          })}
          {!ui.access.presence && <p>Phiên hiện tại không được xác nhận ngoại lệ.</p>}
        </Note>
      )}
      <Reason label='Lý do xếp tay' value={reason} change={change} />
    </Drawer>
  )
}
export function Roster({ board: b }: { board: Board }) {
  return (
    <div className={s.roster}>
      {b.employees.map((e) => (
        <div key={e.id}>
          <strong>{e.name}</strong>
          <span>{availability(e)}</span>
          <small>
            Giám sát {monitor(e)} · Bận {e.load} phút
          </small>
        </div>
      ))}
    </div>
  )
}
