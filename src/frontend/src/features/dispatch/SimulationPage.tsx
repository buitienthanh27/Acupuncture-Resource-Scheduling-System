import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useRef, useState } from 'react'
import { useFeatures } from '../../hooks/useFeatures'
import { hour } from '../intake/desk'
import { ApiError } from '../resources/api'
import type { Session } from '../resources/resources'
import { useDraft } from '../../hooks/useDraft'
import { DeskPage } from '../resources/DeskLayout'
import base from '../resources/Resources.module.css'
import { Workspace, Note } from './Workspace'
import { compute, minutes, problem, timed, phase, reasons } from './dispatch'
import {
  additions,
  bedBound,
  defaults,
  pair,
  start,
  type Addition,
  type Setup,
  type Comparison,
  type Run
} from './simulation'
import s from './Board.module.css'

export function SimulationPage() {
  return <Workspace reports>{(user, expire) => <Simulator user={user} expire={expire} />}</Workspace>
}
const tabs = ['Kết quả', 'So sánh A và B', 'Giới hạn', 'Thông tin lần chạy']
function Simulator({ user, expire }: { user: Session; expire(): void }) {
  const enabled = useFeatures().simulation === true
  const [setup, set] = useState(defaults),
    [extra, change] = useState<Addition>('staff')
  const [result, update] = useState<Comparison>(),
    [tab, select] = useState(0),
    [second, show] = useState(false)
  const [busy, working] = useState(false),
    [error, fail] = useState('')
  useDraft(!result && (setup !== defaults || extra !== 'staff'), busy)
  const output = useRef<HTMLElement>(null)
  useEffect(() => {
    if ((result || error) && !busy && window.innerWidth <= 900) {
      output.current?.scrollIntoView?.({ block: 'start', container: 'nearest' } as ScrollIntoViewOptions)
    }
  }, [result, error, busy])
  const advanced = useRef<HTMLDetailsElement>(null)
  const ref = useRef<AbortController | undefined>(undefined)
  useEffect(() => () => ref.current?.abort(), [])
  function clear() {
    update(undefined)
    fail('')
    select(0)
    show(false)
  }
  async function run() {
    if (!enabled || ref.current) return
    const job = new AbortController()
    ref.current = job
    working(true)
    clear()
    try {
      const value = await compute<Comparison>(user, 'simulations/compare', pair(setup, extra), job.signal)
      if (job.signal.aborted) return
      if (value.comparison.stops.includes('NO_FEASIBLE_PLAN_WITHIN_BUDGET'))
        fail('Chưa đủ thời gian để so sánh hai phương án. Thử giảm số lượt hoặc tăng thời hạn.')
      else update(value)
    } catch (e) {
      if (job.signal.aborted) return
      if (e instanceof ApiError && e.code === 'FEATURE_DISABLED') {
        window.dispatchEvent(new Event('clinicflow-settings'))
      } else if (e instanceof ApiError && [401, 403].includes(e.status)) expire()
      else fail(problem(e))
    } finally {
      if (job === ref.current) {
        working(false)
        ref.current = undefined
      }
    }
  }
  function field(key: keyof Setup, label: string, max: number, min = 1) {
    return (
      <label>
        {label}
        <input
          type='number'
          min={min}
          max={max}
          required
          value={Number.isNaN(setup[key]) ? '' : setup[key]}
          onChange={(e) => {
            clear()
            set({ ...setup, [key]: e.target.valueAsNumber })
          }}
        />
      </label>
    )
  }
  const selected = second ? result?.after : result?.before
  const title = additions[extra]
  return (
    <DeskPage
      section='reports'
      user={user}
      readOnly={false}
      busy={busy}
      refresh={() => {
        clear()
        set(defaults)
        change('staff')
      }}
    >
      <main className={s.report}>
        <div className={s.title}>
          <div>
            <h1>Mô phỏng công suất</h1>
            <p>Giữ nguyên hàng chờ và kỳ tính, chỉ đổi một điều kiện.</p>
          </div>
          <Note>Dữ liệu giả lập · Không ghi vào lịch thật</Note>
        </div>
        <div className={s.simulator}>
          <form
            className={s.box}
            onSubmit={(e) => {
              e.preventDefault()
              void run()
            }}
          >
            {!enabled && <Note warn>Mô phỏng đã tắt. Thiết lập đang nhập được giữ trên trang.</Note>}
            <fieldset disabled={busy || !enabled}>
              <h2>A · Thiết lập ban đầu</h2>
              <div className={s.pair}>
                {field('visits', 'Lượt đang chờ', 200)}
                {field('window', 'Kỳ tính (phút)', 720)}
                {field('beds', 'Giường', 100)}
                {field('staff', 'Nhân viên', 100)}
                {field('duration', 'Thủ thuật (phút)', 240)}
                {field('cleanup', 'Dọn cuối (phút)', 60)}
              </div>
              <details
                ref={advanced}
                onInvalidCapture={() => {
                  advanced.current!.open = true
                }}
              >
                <summary>Khám đầu, máy và giới hạn</summary>
                <div className={s.pair}>
                  {field('examCount', 'Lượt khám đầu', setup.visits, 0)}
                  {field('exam', 'Khám (phút)', 120)}
                  {field('machineCount', 'Lượt dùng máy', setup.visits, 0)}
                  {field('machines', 'Máy di động', 100, 0)}
                  {field('monitor', 'Giường / người', 100)}
                  {field('budget', 'Thời hạn (ms)', 2000, 50)}
                </div>
                <p>
                  Ưu tiên áp dụng cho các lượt đầu danh sách. Một bàn khám. Mỗi lượt máy tính thêm 1 phút chuẩn bị và 1
                  phút kết thúc.
                </p>
              </details>
              <label>
                B · Thay đổi để so sánh
                <select
                  value={extra}
                  onChange={(e) => {
                    clear()
                    change(e.target.value as Addition)
                  }}
                >
                  {Object.entries(additions).map(([key, label]) => (
                    <option value={key} key={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              {!busy && enabled && (
                <button className={base.primary} type='submit'>
                  Chạy mô phỏng
                </button>
              )}
            </fieldset>
            {busy && (
              <button
                type='button'
                onClick={() => {
                  ref.current?.abort()
                  fail('Đã hủy mô phỏng.')
                }}
              >
                Hủy mô phỏng
              </button>
            )}
          </form>
          <section ref={output} className={s.box} aria-label='Kết quả mô phỏng' aria-busy={busy}>
            {result && (
              <span className={s.announcement} role='status'>
                Đã có kết quả mô phỏng.
              </span>
            )}
            {!result || !selected ? (
              <div className={s.empty}>
                {error ? (
                  <Note warn>{error}</Note>
                ) : (
                  <div role='status'>
                    <h2>
                      {busy ? (
                        <LoadingSkeleton variant='compact' label='Đang kiểm tra hai phương án…' />
                      ) : enabled ? (
                        'Hai phương án, cùng một hàng chờ'
                      ) : (
                        'Chưa có kết quả'
                      )}
                    </h2>
                    {(busy || enabled) && (
                      <p>
                        {busy
                          ? 'Bạn có thể hủy và điều chỉnh thiết lập.'
                          : 'Chạy mô phỏng để so số lượt hoàn tất, thời gian chờ và mức sử dụng giường.'}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className={s.tabs}>
                  {tabs.map((t, i) => (
                    <button key={t} aria-pressed={tab === i} onClick={() => select(i)}>
                      {t}
                    </button>
                  ))}
                </div>
                {result.comparison.stops.some(timed) && (
                  <Note warn>Đã chạm giới hạn. Chỉ so sánh các lịch hợp lệ đã tìm thấy.</Note>
                )}
                {tab !== 1 && (
                  <div className={s.row}>
                    <button aria-pressed={!second} onClick={() => show(false)}>
                      A · Ban đầu
                    </button>
                    <button aria-pressed={second} onClick={() => show(true)}>
                      B · {title}
                    </button>
                  </div>
                )}
                {tab === 0 ? (
                  <Results run={selected} />
                ) : tab === 1 ? (
                  <Compare result={result} title={title} />
                ) : tab === 2 ? (
                  <Limits run={selected} />
                ) : (
                  <Manifest run={selected} />
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </DeskPage>
  )
}
const percent = (n: number | null) =>
  n === null ? 'N/A' : (100 * n).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%'
const end = (n: number | null) => (n === null ? 'N/A' : hour(n))
const wait = (n: number | null) => (n === null ? 'N/A' : minutes(n))
const delta = (n: number) => (n > 0 ? '+' : '') + n
function Results({ run }: { run: Run }) {
  const {
    metrics: m,
    manifest: { snapshot: b, horizon },
    schedule
  } = run
  const position = (n: number) => (100 * (n - start)) / (horizon - start) + '%'
  return (
    <>
      <div className={s.kpis}>
        <div>
          Hoàn tất đến {hour(horizon)}
          <b>
            {m.completedWithinH} / {b.queue.length}
          </b>
        </div>
        <div>
          Dọn xong lúc<b>{end(m.drainEnd)}</b>
        </div>
        <div>
          Sử dụng giường<b>{percent(m.bedUtilization)}</b>
        </div>
        <div>
          Tổng chờ<b>{minutes(m.waitingCost)}</b>
        </div>
      </div>
      <div className={s.between}>
        <h2>Lịch dự kiến</h2>
        <p>
          {hour(start)} – {hour(horizon)} · Gạch chéo là dọn giường
        </p>
      </div>
      <div className={s.tracks}>
        {b.beds
          .filter((x) => x.kind === 'TREATMENT_BED')
          .map((bed) => (
            <div key={bed.id}>
              <strong>{bed.id}</strong>
              <div>
                {schedule
                  .filter((p) => p.bed === bed.id)
                  .map((p) => (
                    <span
                      key={p.visit}
                      title={p.visit + ' · ' + hour(p.start) + ' – ' + hour(p.release)}
                      style={{ left: position(p.start), width: position(start + p.release - p.start) }}
                    >
                      <i style={{ flexBasis: (100 * (p.release - p.treatmentEnd)) / (p.release - p.start) + '%' }} />
                      <b>{p.visit}</b>
                    </span>
                  ))}
              </div>
            </div>
          ))}
      </div>
      <p>
        Chờ trung bình của lượt đã xếp {wait(m.meanServedWait)} · Chờ cộng dồn của lượt chưa xếp{' '}
        {minutes(m.pendingWait)} · Dọn {m.cleanupMinutes} phút
      </p>
      <p>
        Gói trực tiếp {m.packages.PK1 ?? 0} lượt · Gói máy {m.packages.PK2 ?? 0} lượt · Thủ thuật trực tiếp{' '}
        {m.methods.P1 ?? 0} · Thủ thuật máy {m.methods.P2 ?? 0}
      </p>
      <details>
        <summary>Thời gian bận của từng nhân viên</summary>
        <p>Chỉ tính việc trực tiếp, chuyển việc và vệ sinh trong kỳ. Thời gian giám sát được theo dõi riêng.</p>
        {b.employees.map((e) => {
          const direct = schedule.flatMap((p) => p.parts).filter((x) => x.employee === e.id && x.kind !== 'MACHINE_RUN')
          const ms = direct.reduce((n, x) => n + Math.max(0, Math.min(horizon, x.busyUntil) - x.start), 0)
          return (
            <p key={e.id}>
              {e.id} · {minutes(ms)}
            </p>
          )
        })}
      </details>
      <details>
        <summary>Chi tiết từng lượt ({schedule.length})</summary>
        {schedule.map((p) => (
          <div key={p.visit}>
            <strong>
              {p.visit} · {p.bed} · Dọn xong {hour(p.release)}
            </strong>
            {p.parts.map((x, i) => (
              <p key={i}>
                {hour(x.start)} – {hour(x.end)} · {phase[x.kind]} · {x.employee} {x.equipment}
              </p>
            ))}
          </div>
        ))}
      </details>
    </>
  )
}
function Compare({ result, title }: { result: Comparison; title: string }) {
  const { before: a, after: b, comparison: c } = result
  const rows = [
    ['Hoàn tất trong kỳ', a.metrics.completedWithinH, b.metrics.completedWithinH],
    ['Tổng chờ', minutes(a.metrics.waitingCost), minutes(b.metrics.waitingCost)],
    ['Dọn xong lúc', end(a.metrics.drainEnd), end(b.metrics.drainEnd)],
    ['Sử dụng giường', percent(a.metrics.bedUtilization), percent(b.metrics.bedUtilization)],
    ['Trần theo giường', bedBound(a), bedBound(b)],
    ['Đối chiếu ràng buộc', 'Đạt', 'Đạt']
  ]
  return (
    <>
      <h2>{title}</h2>
      <Note>
        {delta(c.completedDelta)} lượt hoàn tất · {delta(c.waitingDelta / 60000)} phút chờ
      </Note>
      <div className={s.comparison} tabIndex={0} role='region' aria-label='So sánh hai phương án'>
        <table>
          <thead>
            <tr>
              <th>Chỉ số</th>
              <th>A · Ban đầu</th>
              <th>B · {title}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([key, x, y]) => (
              <tr key={key}>
                <th>{key}</th>
                <td>{x}</td>
                <td>{y}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>Thời gian chờ tính cả các lượt chưa xếp đến cuối kỳ. Trần theo giường chỉ là giới hạn lý thuyết.</p>
    </>
  )
}
function Limits({ run }: { run: Run }) {
  return (
    <>
      <h2>Trần theo giường · {bedBound(run)} lượt</h2>
      <p>
        Giả sử tất cả giường trống cả kỳ, chỉ làm thủ thuật ngắn nhất và dọn cuối. Số thực hiện còn phụ thuộc nhân sự,
        máy, khám và hàng chờ.
      </p>
      <h3>Chưa xếp · {run.manifest.snapshot.queue.length - run.schedule.length} lượt</h3>
      {timed(run.manifest.termination) && <p>Một số lượt chưa được xét hết khi hết ngân sách tìm kiếm.</p>}
      {run.skipped.map((x) => (
        <p key={x.visit}>
          {x.visit} · {reasons[x.reason] ?? 'Chưa đủ căn cứ kết luận'}
        </p>
      ))}
      <Note>Đổi một điều kiện ở phương án B để kiểm tra mức cải thiện trong cùng kỳ.</Note>
    </>
  )
}
function Manifest({ run: { manifest: m } }: { run: Run }) {
  return (
    <>
      <h2>Thông tin lần chạy</h2>
      <p>
        Mẫu {m.seed} · Bộ tính {m.solverVersion} · Chính sách v{m.snapshot.policy.version}
      </p>
      <p>
        Cấu hình v{m.snapshot.configVersion} ·{' '}
        {m.snapshot.policy.tieBreakMode === 'CONTINUITY' ? 'Ưu tiên người từng phục vụ' : 'Cân bằng tải'}
      </p>
      <p>
        Đã xét {m.exploredCount} phương án · Giới hạn {m.budget.candidates} phương án hoặc {m.budget.budgetMs} ms
      </p>
      <p>
        {timed(m.termination) ? 'Chạm giới hạn' : 'Kết thúc tìm kiếm'} · {m.termination} · Đã kiểm tra ràng buộc
      </p>
      <p>Mã kiểm tra đầu vào · {m.inputHash}</p>
      <details>
        <summary>Dữ liệu giả lập để đối chiếu</summary>
        <pre>{JSON.stringify(m, null, 2)}</pre>
      </details>
    </>
  )
}
