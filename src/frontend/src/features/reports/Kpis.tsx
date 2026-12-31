import { ActivityChart, Distribution, ReportFigures } from '../../components/ReportCharts'
import type { ActivitySeries } from '../../types/reportChart.type'
import LocalDateField from '../../components/LocalDateField'
import { useRef, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useFeatures } from '../../hooks/useFeatures'
import { DeskModal } from '../Confirmation'
import { Drawer } from '../dispatch/Workspace'
import base from '../resources/Resources.module.css'
import s from '../account/Desk.module.css'
import k from './Kpis.module.css'
import { time } from './reportTime'
import { useReportWriter } from './download'
import { useReport } from './useReport'

type Range = { from: number; to: number }
export type KpiFilter = { kind: 'kpi'; from: string; to: string }
type Volume = {
  normal: number
  interruptedCounted: number
  interruptedPreserved: number
  packages: Record<string, number>
  methods: Record<string, number>
}
type Measure = { percent: number | null; denominator: number | null; numerator: number; ongoing: boolean }
interface Metrics {
  admission: ActivitySeries
  arrivals: number
  patients: number
  live: {
    asOf: number
    guidance: { visits: number; guides: number } | null
    waiting: {
      total: number
      absent: number
      longestMinutes: number | null
      groups: { exam: number; verification: number; measurement: number; placement: number; reserved: number }
    }
    beds: { active: number; treating: number; ready: number; reserved: number; cleaning: number }
  }
  generatedAt: number
  window: Range
  currentShift: Range | null
  labels: Record<string, string>
  actual: Volume
  history: Volume
  bedUse: Measure
  directUse: Measure
  bounds: { bedBound: number | null; staffBound: number | null; examMinutes: number }
  assumptions: { bed: { minutes: number } | null; staff: { minutes: number } | null; toleranceMinutes: number | null }
  wait: { mean: number | null; sample: number; sum: number; pending: number[]; absentMinutes: number; missing: number }
  bedMinutes: { ready: number | null; cleaning: number; waitingForCleaner: number }
  departures: Record<string, number>
  missing: { exits: number }
  conflicts: number | null
  late: number | null
  simulation: null | {
    base: string
    extra: string
    comparable: boolean
    completedDelta: number | null
    waitingDelta: number | null
  }
}
type Row = [string, number | null, string, string, string, string]
const empty = 'Chưa đủ dữ liệu'
const number = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
const value = (n: number | null, unit: string) => (n === null ? empty : number(n) + ' ' + unit)
const stamp = (range: Range) => time(range.from) + ' – ' + time(range.to)
const periodLabel = (range: Range) =>
  range.to - range.from === 86400000 && text(range.from).endsWith('T00:00')
    ? 'Ngày ' + text(range.from).slice(0, 10).split('-').reverse().join('/')
    : stamp(range)
const text = (ms: number) => new Date(ms + 7 * 3600000).toISOString().slice(0, 16)
const criteria = (range: Range): KpiFilter => ({
  kind: 'kpi',
  from: new Date(range.from).toISOString(),
  to: new Date(range.to).toISOString()
})
const localDay = (date: string) => {
  const from = Date.parse(date + 'T00:00+07:00')
  return { from, to: from + 86400000 }
}
const scopes = ['Cả ngày', 'Ca hiện tại', 'Khoảng giờ'] as const
type Scope = (typeof scopes)[number]

function Period({
  applied,
  current,
  apply,
  change
}: {
  applied: Range
  current: Range | null
  apply(r: Range): void
  change(): void
}) {
  const [mode, choose] = useState<Scope>('Cả ngày')
  const [date, setDate] = useState(text(applied.from).slice(0, 10))
  const [from, start] = useState(text(applied.from)),
    [to, end] = useState(text(applied.to))
  const [error, warn] = useState(false)
  return (
    <form
      className={s.filters}
      onChange={change}
      onSubmit={(e) => {
        e.preventDefault()
        const range =
          mode === 'Cả ngày'
            ? localDay(date)
            : mode === 'Ca hiện tại'
              ? current
              : { from: Date.parse(from + ':00+07:00'), to: Date.parse(to + ':00+07:00') }
        if (!range || !(range.from < range.to)) {
          warn(true)
          return
        }
        warn(false)
        apply(range)
      }}
    >
      <label>
        Phạm vi
        <select
          value={mode}
          onChange={(e) => {
            choose(e.target.value as Scope)
            warn(false)
          }}
        >
          {scopes.map((x) => (
            <option key={x} disabled={x === 'Ca hiện tại' && !current}>
              {x}
            </option>
          ))}
        </select>
      </label>
      {mode === 'Cả ngày' ? (
        <label>
          Ngày báo cáo
          <LocalDateField type='date' value={date} required onValue={(value) => setDate(value)} />
        </label>
      ) : mode === 'Ca hiện tại' ? (
        <p>{current ? stamp(current) : 'Chưa có ca hiện tại'}</p>
      ) : (
        <>
          <label>
            Từ
            <LocalDateField type='datetime-local' required value={from} onValue={(value) => start(value)} />
          </label>
          <label>
            Đến (không gồm)
            <LocalDateField type='datetime-local' required value={to} onValue={(value) => end(value)} />
          </label>
        </>
      )}
      <button type='submit' className={base.primary}>
        Áp dụng
      </button>
      {error && (
        <p role='alert' className={s.alert}>
          Chọn khoảng thời gian có mốc kết thúc sau mốc bắt đầu.
        </p>
      )}
    </form>
  )
}

function usage(label: string, u: Measure, source: string, definition: string): Row {
  const evidence =
    value(u.numerator, 'phút') + (u.denominator === null ? ' · Thiếu lịch sử' : ' / ' + value(u.denominator, 'phút'))
  return [
    label,
    u.percent,
    '%',
    evidence,
    source,
    definition +
      ' ' +
      (u.denominator === null
        ? 'Thiếu lịch sử khả dụng.'
        : u.denominator === 0
          ? 'Không có phút khả dụng trong kỳ.'
          : 'Lấy số phút làm thật chia cho phút khả dụng rồi nhân 100.') +
      (u.ongoing ? ' Phần đang thực hiện chỉ tính tới lúc chụp dữ liệu.' : '')
  ]
}

const stages = [
  ['exam', 'Chờ khám'],
  ['verification', 'Chờ xác minh'],
  ['measurement', 'Chờ đo'],
  ['placement', 'Chờ phân giường'],
  ['reserved', 'Đã phân giường']
] as const
const bedStates = [
  ['treating', 'Đang điều trị'],
  ['ready', 'Sẵn sàng'],
  ['cleaning', 'Vệ sinh'],
  ['reserved', 'Đã giữ']
] as const

function Overview({ data: d }: { data: Metrics }) {
  const { waiting, beds, asOf, guidance } = d.live
  const { mean, sample } = d.wait
  const use = d.bedUse
  const longest = waiting.longestMinutes
  return (
    <div className={k.overview}>
      <section aria-label='Trong kỳ' className={k.period}>
        <h2>Trong kỳ</h2>
        <dl className={k.totals}>
          <div>
            <dt>Lượt tiếp nhận</dt>
            <dd>{number(d.arrivals)}</dd>
          </div>
          <div>
            <dt>Bệnh nhân riêng biệt</dt>
            <dd>{number(d.patients)}</dd>
          </div>
          <div>
            <dt>Buổi điều trị hoàn tất</dt>
            <dd>{number(d.actual.normal)}</dd>
          </div>
          <div>
            <dt>Chờ giường trung bình</dt>
            <dd>
              {mean === null ? (
                <small>{empty}</small>
              ) : (
                <>
                  {number(mean)} <small>phút</small>
                </>
              )}
            </dd>
            <span>{sample} lượt đủ mốc</span>
          </div>
          <div>
            <dt>Sử dụng giường</dt>
            <dd>
              {use.percent === null ? (
                <small>{empty}</small>
              ) : (
                <>
                  {number(use.percent)}
                  <small>%</small>
                </>
              )}
            </dd>
            <span>
              {use.denominator === null
                ? 'Thiếu lịch sử giường'
                : number(use.numerator) + ' / ' + number(use.denominator) + ' phút'}
            </span>
          </div>
        </dl>
        <p className={k.exceptions}>
          Tính riêng · Gián đoạn tính buổi <b>{d.actual.interruptedCounted}</b> · Bảo lưu{' '}
          <b>{d.actual.interruptedPreserved}</b> · Nhập bù{' '}
          <b>{d.history.normal + d.history.interruptedCounted + d.history.interruptedPreserved}</b>
        </p>
      </section>
      {d.admission && (
        <ReportFigures>
          <ActivityChart
            key={d.window.from + '-' + d.window.to}
            title='Lượt tiếp nhận trong kỳ'
            unit='lượt'
            series={d.admission}
          />
          <section className={k.utilization}>
            <h3>Mức sử dụng trong kỳ</h3>
            {(
              [
                ['Giường', d.bedUse],
                ['Nhân viên trực tiếp', d.directUse]
              ] as const
            ).map(([title, metric]) => (
              <div key={title}>
                <div>
                  {title}
                  <strong>{metric.percent === null ? '—' : number(metric.percent) + '%'}</strong>
                </div>
                <i>
                  <i style={{ width: Math.min(100, metric.percent ?? 0) + '%' }} />
                </i>
              </div>
            ))}
          </section>
        </ReportFigures>
      )}
      <section aria-label='Tại thời điểm cập nhật' className={k.live}>
        <h2>
          Lúc cập nhật <small>{time(asOf)}</small>
        </h2>
        <div className={k.panels}>
          <div>
            <h3>
              <b>{waiting.total}</b> lượt đang chờ
            </h3>
            <dl className={k.queue}>
              {stages.map(([key, title]) => (
                <div key={key}>
                  <dt>{title}</dt>
                  <dd>
                    <i aria-hidden='true'>
                      <span style={{ width: (100 * waiting.groups[key]) / Math.max(1, waiting.total) + '%' }} />
                    </i>
                    {waiting.groups[key]}
                  </dd>
                </div>
              ))}
            </dl>
            <p>
              Chờ giường lâu nhất{' '}
              <b>{longest === null ? '—' : longest < 1 ? 'Dưới 1 phút' : value(Math.floor(longest), 'phút')}</b> · Tạm
              vắng <b>{waiting.absent}</b>
            </p>
            {guidance && (
              <p>
                Đang hướng dẫn <b>{guidance.visits} lượt</b> · <b>{guidance.guides} nhân viên</b>
              </p>
            )}
          </div>
          <div>
            <Distribution
              title='Trạng thái giường'
              center={beds.active ? beds.treating + '/' + beds.active : '—'}
              caption='đang dùng'
              items={bedStates.map(([key, label]) => ({ label, count: beds[key] }))}
            />
            {!beds.active && <p>Chưa có giường hoạt động.</p>}
          </div>
        </div>
      </section>
    </div>
  )
}

function indicators(d: Metrics): Row[] {
  const { wait, bounds, bedMinutes: b } = d
  const cycle = d.assumptions.bed?.minutes,
    staff = d.assumptions.staff?.minutes
  return [
    usage(
      'Sử dụng giường',
      d.bedUse,
      'Điều trị',
      'Gộp các khoảng điều trị trùng nhau của từng giường. Loại thời gian giữ trước và dọn.'
    ),
    usage(
      'Nhân viên trực tiếp',
      d.directUse,
      'Thực hiện và khám',
      'Gộp thời gian làm trực tiếp và khám của từng người. Không cộng giám sát máy, dọn hay chuyển việc.'
    ),
    [
      'Chờ giường trung bình',
      wait.mean,
      'phút',
      wait.sample + ' lượt',
      'Hàng chờ',
      'Từ khi vào hàng chờ giường đến lúc bắt đầu, gồm cả tạm vắng. Lượt hẹn lại tính riêng. Tổng ' +
        value(wait.sum, 'phút') +
        '. Thiếu mốc chờ ở ' +
        wait.missing +
        ' lượt.'
    ],
    [
      'Cận trên theo giường',
      bounds.bedBound,
      'lượt',
      cycle ? value(cycle, 'phút/chu kỳ') : 'Thiếu chu kỳ',
      'Ước tính',
      'Dựa trên thời gian giường khả dụng và chu kỳ đã tính đệm một lần. Cần lịch sử và cơ cấu gói được xác minh. Đây là giới hạn lý thuyết.'
    ],
    [
      'Cận trên theo nhân viên',
      bounds.staffBound,
      'lượt',
      staff ? value(staff, 'phút/lượt') : 'Thiếu định mức',
      'Ước tính',
      'Trừ ' +
        value(bounds.examMinutes, 'phút khám') +
        ' khỏi thời gian đủ năng lực. Chia phần còn lại cho nhu cầu tối thiểu của cơ cấu gói đã xác minh.'
    ],
    [
      'Chờ giường lâu nhất',
      d.live.waiting.longestMinutes,
      'phút',
      'Lúc cập nhật',
      'Hàng chờ',
      'Chỉ tính người có mặt đã vào hàng chờ giường, kể cả đã giữ giường và chưa bắt đầu. Giữ mốc gốc khi quay lại.'
    ],
    [
      'Tạm vắng',
      wait.absentMinutes,
      'phút',
      'Trong thời gian chờ',
      'Hàng chờ',
      'Tổng thời gian vắng mặt đã ghi nhận. Mốc chờ ban đầu vẫn giữ nguyên.'
    ],
    [
      'Giường sẵn sàng',
      b.ready,
      'phút',
      'Theo giường',
      'Lịch sử giường',
      'Cần lịch sử trạng thái sẵn sàng. Giường đang hoạt động vẫn có thể đang được sử dụng.'
    ],
    ['Chờ dọn', b.waitingForCleaner, 'phút', 'Theo giường', 'Vệ sinh', 'Từ lúc trả giường tới lúc bắt đầu vệ sinh.'],
    [
      'Vệ sinh thực tế',
      b.cleaning,
      'phút',
      'Theo giường',
      'Vệ sinh',
      'Chỉ tính các khoảng vệ sinh thực sự trong kỳ, trừ thời gian tạm ngừng.'
    ],
    [
      'Phiên trễ',
      d.late,
      'phiên',
      'Theo kế hoạch',
      'Thực hiện',
      'Mỗi phiên chỉ tính một lần khi có bước quá hạn. Cần ngưỡng trễ đã xác minh theo chính sách.'
    ],
    [
      'Xung đột',
      d.conflicts,
      'lệnh',
      'Theo lệnh',
      'Nhật ký',
      'Cần đầy đủ dữ liệu các lệnh bị từ chối. Các lần thử lại của cùng lệnh chỉ tính một lần.'
    ],
    ...Object.entries(d.departures).map(([key, n]): Row => [
      (key.endsWith('DEFERRED') ? 'Hẹn lại' : 'Hủy lượt') + (key.startsWith('AFTER') ? ' sau khám' : ' trước khám'),
      n,
      'lượt',
      'Theo lượt',
      'Rời hàng',
      'Tách riêng lượt đã kết thúc trước khi điều trị. Không tính tạm vắng.'
    ])
  ]
}

function Mix({ data: d, simulation }: { data: Metrics; simulation: boolean }) {
  const sim = d.simulation
  const groups = (['packages', 'methods'] as const).flatMap((group) => {
    const a = d.actual[group],
      h = d.history[group]
    return [...new Set([...Object.keys(a), ...Object.keys(h)])].sort().map((id) => (
      <tr key={group + id}>
        <td>{group === 'packages' ? 'Gói' : 'Thủ thuật'}</td>
        <td>{d.labels[id] ?? 'Chưa xác định phiên bản'}</td>
        <td>{a[id] ?? 0}</td>
        <td>{h[id] ?? 0}</td>
      </tr>
    ))
  })
  return (
    <>
      <div className={s.table}>
        {groups.length ? (
          <table>
            <thead>
              <tr>
                <th>Nhóm</th>
                <th>Tên và phiên bản</th>
                <th>Thực tế</th>
                <th>Nhập bù</th>
              </tr>
            </thead>
            <tbody>{groups}</tbody>
          </table>
        ) : (
          <p>Chưa có gói hoặc thủ thuật hoàn tất trong kỳ.</p>
        )}
      </div>
      <p>Mỗi lần thực hiện thủ thuật chỉ tính một lần dù có nhiều người tham gia.</p>
      {simulation && (
        <section className={k.sim}>
          <div>
            <h2>Năng suất biên · Mô phỏng</h2>
            {sim?.comparable ? (
              <p>
                Chênh lệch khi thêm một nguồn lực · {value(sim.completedDelta, 'lượt')} ·{' '}
                {value(sim.waitingDelta, 'điểm chờ')}
              </p>
            ) : (
              <p>Chưa có hai lần chạy đủ điều kiện so sánh trong báo cáo này.</p>
            )}
            {sim && (
              <small>
                {[sim.base, sim.extra]
                  .map((x) =>
                    x === 'TIMEOUT' ? 'Hết thời gian' : x === 'INFEASIBLE' ? 'Không khả thi' : 'Phương án tìm được'
                  )
                  .join(' / ')}
              </small>
            )}
          </div>
          <Link className={k.simulationLink} to='/simulation'>
            Mở mô phỏng
          </Link>
        </section>
      )}
    </>
  )
}

function Export({ data, close }: { data: Metrics; close(message?: string): void }) {
  const bridge = useReportWriter()
  const active = useRef(false)
  const [busy, writing] = useState(false)
  const [error, warn] = useState('')
  useEffect(
    () => () => {
      if (active.current) bridge?.cancel()
    },
    [bridge]
  )
  async function save() {
    if (active.current || !bridge) return
    active.current = true
    writing(true)
    warn('')
    let result = 'failed'
    try {
      result = await bridge.save(criteria(data.window))
    } catch {
      /* host unavailable */
    }
    active.current = false
    writing(false)
    if (result === 'download') return close('Đã gửi tệp KPI tới trình duyệt. Kiểm tra mục Tải xuống.')
    if (result === 'saved') return close('Đã lưu tệp KPI tổng hợp.')
    if (result === 'cancelled') return close('Đã hủy yêu cầu lưu. Nếu đã bắt đầu ghi, hãy kiểm tra thư mục đã chọn.')
    warn(
      result === 'exists'
        ? 'Tệp đã có. Hãy chọn tên mới.'
        : result === 'stale'
          ? 'Dữ liệu vừa thay đổi. Đóng và tải lại trước khi xuất.'
          : 'Chưa lưu được tệp. Kiểm tra phiên, thư mục và dung lượng rồi thử lại.'
    )
  }
  return (
    <DeskModal title='Xuất báo cáo KPI tổng hợp' {...(busy ? {} : { dismiss: () => close() })}>
      <div className={s.once}>
        <strong>ClinicFlow-KPI.xlsx</strong>
        <p>{stamp(data.window)}</p>
        <p>
          Xem trước lúc {time(data.generatedAt)} · {data.wait.sample} lượt đủ mốc chờ.
        </p>
        <p>
          Tệp đọc lại số liệu khi xuất, dùng mã thay thế cho gói và thủ thuật. Không có họ tên hay thông tin liên hệ.
          Nhắc xuất Excel ngày được giữ nguyên.
        </p>
        {!bridge && <p role='alert'>Mở ClinicFlow Desktop để chọn nơi lưu trên máy.</p>}
        {busy && <p role='status'>Đang chọn vị trí hoặc ghi tệp…</p>}
        {error && (
          <p role='alert' className={s.alert}>
            {error}
          </p>
        )}
        <div className={s.actions}>
          <button onClick={() => (busy ? bridge?.cancel() : close())}>{busy ? 'Hủy yêu cầu' : 'Đóng'}</button>
          {bridge && (
            <button onClick={() => void save()} disabled={busy}>
              {error ? 'Thử lại' : import.meta.env.MODE === 'web' ? 'Tải Excel' : 'Chọn nơi lưu'}
            </button>
          )}
        </div>
      </div>
    </DeskModal>
  )
}

export function Kpis({ revision, reload }: { revision: number; reload(): void }) {
  const simulation = useFeatures().simulation === true
  const [range, select] = useState(() => localDay(text(Date.now()).slice(0, 10)))
  const [view, switchView] = useState<'summary' | 'details' | 'mix'>('summary')
  const [show, expand] = useState<Row>()
  const [saving, save] = useState(false)
  const [dirty, edit] = useState(false)
  const [notice, notify] = useState('')
  const { from, to } = criteria(range)
  const {
    data: d,
    feedback,
    refreshing
  } = useReport<Metrics>('kpis?' + new URLSearchParams({ from, to }), revision, true)
  return (
    <>
      <header className={k.top}>
        <div>
          <h1>KPI vận hành</h1>
          <small>{periodLabel(range)} · Giờ Việt Nam</small>
        </div>
        <Period
          applied={range}
          current={d?.currentShift ?? null}
          change={() => edit(true)}
          apply={(r) => {
            edit(false)
            notify('')
            select(r)
            reload()
          }}
        />
        <button className={base.primary} disabled={!d || dirty || refreshing} onClick={() => save(true)}>
          Xuất tổng hợp
        </button>
      </header>
      {dirty && <p className={s.note}>Bộ lọc vừa đổi. Chọn Áp dụng để cập nhật số liệu trước khi xuất.</p>}
      {feedback}
      {notice && (
        <p role='status' className={s.summary}>
          {notice}
        </p>
      )}
      {d && !dirty && (
        <div className={k.results} inert={refreshing} aria-busy={refreshing}>
          <div className={k.views} role='group' aria-label='Nội dung KPI'>
            <button aria-pressed={view === 'summary'} onClick={() => switchView('summary')}>
              Tổng quan
            </button>
            <button
              aria-label='Hiệu suất và thời gian chờ'
              aria-pressed={view === 'details'}
              onClick={() => switchView('details')}
            >
              Hiệu suất<span> và thời gian chờ</span>
            </button>
            <button
              aria-label={simulation ? 'Cơ cấu và mô phỏng' : 'Cơ cấu'}
              aria-pressed={view === 'mix'}
              onClick={() => switchView('mix')}
            >
              Cơ cấu{simulation && <span> và mô phỏng</span>}
            </button>
          </div>
          {view === 'summary' ? (
            <Overview data={d} />
          ) : (
            <>
              <section className={k.volume} aria-label='Kết quả điều trị'>
                <div>
                  <span>Hoàn tất bình thường</span>
                  <b>{d.actual.normal}</b>
                </div>
                <div>
                  <span>Gián đoạn tính buổi</span>
                  <b>{d.actual.interruptedCounted}</b>
                </div>
                <div>
                  <span>Bảo lưu</span>
                  <b>{d.actual.interruptedPreserved}</b>
                </div>
                <div>
                  <span>Nhập bù · tính riêng</span>
                  <b>{d.history.normal + d.history.interruptedCounted + d.history.interruptedPreserved}</b>
                </div>
              </section>
              {view === 'mix' ? (
                <Mix data={d} simulation={simulation} />
              ) : (
                <>
                  {d.missing.exits > 0 && (
                    <p className={s.note}>{d.missing.exits} lượt rời hàng chưa có đủ mốc để thống kê.</p>
                  )}
                  <p className={k.scrollHint}>Chọn Cách tính để xem căn cứ và nguồn của từng chỉ số.</p>
                  <div className={s.table} tabIndex={0} role='region' aria-label='Bảng chỉ số'>
                    <table className={k.metrics}>
                      <thead>
                        <tr>
                          <th>Chỉ số</th>
                          <th>Giá trị</th>
                          <th>Mẫu hoặc căn cứ</th>
                          <th>Nguồn</th>
                          <th>Chi tiết</th>
                        </tr>
                      </thead>
                      <tbody>
                        {indicators(d).map((r) => (
                          <tr key={r[0]}>
                            <td>{r[0]}</td>
                            <td>
                              <strong>{value(r[1], r[2])}</strong>
                              {r[2] === '%' && r[1] !== null && (
                                <meter min={0} max={Math.max(100, r[1])} value={r[1]} aria-label={r[0]} />
                              )}
                            </td>
                            <td>{r[3]}</td>
                            <td>{r[4]}</td>
                            <td>
                              <button className={s.link} aria-label={'Cách tính ' + r[0]} onClick={() => expand(r)}>
                                Cách tính
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}
          {!refreshing && show && (
            <Drawer title={show[0]} sub={stamp(range)} close={() => expand(undefined)}>
              <dl className={s.detail}>
                <dt>Giá trị</dt>
                <dd>{value(show[1], show[2])}</dd>
                <dt>Mẫu hoặc căn cứ</dt>
                <dd>{show[3]}</dd>
                <dt>Nguồn</dt>
                <dd>{show[4]}</dd>
              </dl>
              <p>{show[5]}</p>
            </Drawer>
          )}
          {!refreshing && saving && (
            <Export
              data={d}
              close={(message) => {
                save(false)
                notify(message ?? '')
              }}
            />
          )}
        </div>
      )}
    </>
  )
}
