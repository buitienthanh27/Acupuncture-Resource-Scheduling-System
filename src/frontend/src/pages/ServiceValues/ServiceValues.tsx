import { useState } from 'react'
import LocalDateField from '../../components/LocalDateField'
import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useServiceValues } from '../../hooks/useServiceValues'
import { day, dateFormat } from '../../features/reports/reportTime'
import type { Session } from '../../types/session.type'
import type { Values, Period } from '../../types/serviceValues.type'
import PriceBook from './components/PriceBook'
import s from './ServiceValues.module.css'
import { money } from '../../utils/serviceValues'
const views = ['Tổng quan', 'Từng lần', 'Nhân viên', 'Điều chỉnh', 'Bảng giá'] as const
function amount(t: Values['report']['totals']) {
  return money(t.missing && !t.priced ? null : t.knownVnd)
}
function Chart({ report: r }: { report: Values['report'] }) {
  const max = Math.max(...r.days.map((t) => Number(t.totals.knownVnd)), 1)
  return (
    <div className={s.charts}>
      <section>
        <h3>Theo ngày hoàn thành</h3>
        {r.days.map(({ day: d, totals: t }) => (
          <div className={s.row} key={d}>
            <span>{day(d).slice(0, 5)}</span>
            <span className={s.track}>
              <i style={{ width: (100 * Number(t.knownVnd)) / max + '%' }} />
            </span>
            <strong>{amount(t)}</strong>
          </div>
        ))}
      </section>
      <section>
        <h3>Cơ cấu dịch vụ</h3>
        {(
          [
            ['EXAM', 'Công khám'],
            ['PROCEDURE', 'Thủ thuật'],
            ['MACHINE', 'Máy có giá riêng']
          ] as const
        ).map(([kind, label]) => (
          <div key={kind} className={s.row}>
            <span>
              {label} · {r.byKind[kind].count}
            </span>
            <strong>{amount(r.byKind[kind])}</strong>
          </div>
        ))}
        {r.methods.map((t) => (
          <div key={t.service} className={s.row}>
            <small>
              {t.service} · {t.totals.count}
            </small>
            <span>{amount(t.totals)}</span>
          </div>
        ))}
      </section>
    </div>
  )
}
export default function ServiceValues({ user }: { user: Session }) {
  const state = useServiceValues(user)
  const { period, setPeriod, data, error, busy, refreshing, excel, reload } = state
  const [view, select] = useState<(typeof views)[number]>('Tổng quan')
  const [draft, setDraft] = useState(period)
  const [missing, filter] = useState(false)
  const r = data?.report
  const onlyMachine = r && r.byKind.MACHINE.knownVnd !== '0' && r.unassignedVnd === r.byKind.MACHINE.knownVnd
  const show = view === 'Nhân viên' && !r?.people ? 'Tổng quan' : view
  const apply = ({ from, to }: Period) => {
    if (draft.from !== from || draft.to !== to) setDraft({ from, to })
    if (period.from === from && period.to === to && !error) return
    setPeriod({ from, to })
    filter(false)
  }
  const to = dateFormat.format(Date.now())
  const detail = missing ? r?.details.filter((d) => d.amountVnd === null) : r?.details
  const size = 80
  const [cursor, turn] = useState({ section: '', offset: 0 })
  const section = [r?.from, r?.to, show, missing].join('/')
  const total =
    show === 'Từng lần'
      ? (detail?.length ?? 0)
      : show === 'Nhân viên'
        ? (r?.people?.length ?? 0)
        : (r?.changes.length ?? 0)
  const offset = cursor.section === section && cursor.offset < total ? cursor.offset : 0
  return (
    <article className={s.page} aria-label='Giá trị dịch vụ'>
      <header className={s.head}>
        <div>
          <h1>Giá trị dịch vụ</h1>
          <small role='status'>
            {refreshing ? 'Đang cập nhật · Đang hiển thị kỳ' : 'Nội bộ ·'} {day(r?.from ?? period.from)} –{' '}
            {day(r?.to ?? period.to)}
          </small>
        </div>
        <button className={s.primary} disabled={!data || busy || refreshing} onClick={excel}>
          Tải Excel
        </button>
      </header>
      <form
        className={s.range}
        onSubmit={(e) => {
          e.preventDefault()
          apply(draft)
        }}
      >
        <label>
          Từ ngày
          <LocalDateField
            type='date'
            required
            value={draft.from}
            max={draft.to}
            onValue={(from) => setDraft({ ...draft, from })}
          />
        </label>
        <label>
          Đến ngày
          <LocalDateField
            type='date'
            required
            value={draft.to}
            min={draft.from}
            onValue={(to) => setDraft({ ...draft, to })}
          />
        </label>
        <button disabled={busy}>Xem kỳ</button>
        <button type='button' disabled={busy} onClick={() => apply({ from: to, to })}>
          Hôm nay
        </button>
        <button type='button' disabled={busy} onClick={() => apply({ from: to.slice(0, 8) + '01', to })}>
          Tháng này
        </button>
      </form>
      {error && (
        <div role='alert' className={s.warning}>
          {error} <button onClick={reload}>Cập nhật</button>
        </div>
      )}
      {!data && !error && <LoadingSkeleton variant='compact' label='Đang tổng hợp giá trị…' />}
      {data && r && (
        <div className={s.results} inert={refreshing} aria-busy={refreshing}>
          {data.pending.length > 0 && (
            <details className={s.warning}>
              <summary>Cần xuất lại · {data.pending.length} kỳ</summary>
              {data.pending.map((p) => (
                <button key={p.id} disabled={busy} onClick={() => apply(p)}>
                  {day(p.from)} – {day(p.to)} · {p.count} thay đổi · {money(p.deltaVnd)}
                </button>
              ))}
            </details>
          )}
          <div className={s.numbers}>
            <div>
              Đã xác định<strong>{money(r.totals.knownVnd)}</strong>
            </div>
            <div>
              Có đơn giá
              <strong>
                {r.totals.priced} / {r.totals.count} dòng
              </strong>
            </div>
            <div data-warn={r.totals.missing > 0}>
              Thiếu đơn giá<strong>{r.totals.missing} dòng</strong>
            </div>
            {r.unassignedVnd !== undefined && (
              <div data-warn={!onlyMachine && r.unassignedVnd !== '0'}>
                {onlyMachine ? 'Tiền máy riêng' : 'Chưa phân bổ'}
                <strong>{money(r.unassignedVnd)}</strong>
                {onlyMachine ? (
                  <small>Không chia cho nhân viên</small>
                ) : (
                  r.byKind.MACHINE.knownVnd !== '0' && <small>Gồm {money(r.byKind.MACHINE.knownVnd)} tiền máy</small>
                )}
              </div>
            )}
          </div>
          {r.details.some((d) => d.held) && (
            <div className={s.warning}>
              Đã đổi giờ, vẫn giữ giá cũ.<button onClick={() => select('Bảng giá')}>Đối chiếu từng lần</button>
            </div>
          )}
          {r.totals.missing > 0 && (
            <div className={s.warning}>
              Tổng chưa đủ.{' '}
              <button
                onClick={() => {
                  filter(true)
                  select('Từng lần')
                }}
              >
                Xem {r.totals.missing} dòng thiếu giá
              </button>
            </div>
          )}
          <div className={s.tabs}>
            {views
              .filter((v) => v !== 'Nhân viên' || r.people)
              .map((v) => (
                <button
                  key={v}
                  aria-pressed={show === v}
                  disabled={busy}
                  onClick={() => {
                    if (show === v && !missing) return
                    select(v)
                    filter(false)
                    state.clear()
                  }}
                >
                  {v}
                </button>
              ))}
          </div>
          {show === 'Bảng giá' ? (
            <PriceBook key={data.snapshotId} data={data} state={state} />
          ) : !r.totals.count ? (
            <p>Chưa có dịch vụ hoàn thành trong kỳ.</p>
          ) : show === 'Tổng quan' ? (
            <Chart report={r} />
          ) : (
            <section className={s.table}>
              {total > size && (
                <div className={s.row}>
                  <button disabled={offset === 0} onClick={() => turn({ section, offset: offset - size })}>
                    Trang trước
                  </button>
                  <span aria-live='polite'>
                    {offset + 1} – {Math.min(total, offset + size)} / {total}
                  </span>
                  <button disabled={offset + size >= total} onClick={() => turn({ section, offset: offset + size })}>
                    Trang sau
                  </button>
                </div>
              )}
              {show === 'Từng lần' ? (
                <>
                  {missing && <button onClick={() => filter(false)}>Xem tất cả</button>}
                  <table>
                    <thead>
                      <tr>
                        <th>Ngày</th>
                        <th>Dịch vụ</th>
                        {r.people && (
                          <>
                            <th>Thực hiện</th>
                            <th>Nhận phân bổ</th>
                          </>
                        )}
                        <th>Giá trị</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail?.slice(offset, offset + size).map((t) => (
                        <tr key={t.id}>
                          <td className={s.date}>{day(t.day)}</td>
                          <td>{t.service}</td>
                          {r.people && (
                            <>
                              <td>
                                {t.people?.length ? t.people.map((person) => <div key={person}>{person}</div>) : '—'}
                              </td>
                              <td>
                                {t.recipients?.length
                                  ? t.recipients.map((person) => <div key={person}>{person}</div>)
                                  : '—'}
                              </td>
                            </>
                          )}
                          <td data-warn={t.amountVnd === null}>{money(t.amountVnd)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ) : show === 'Nhân viên' ? (
                r.people?.length ? (
                  <table>
                    <thead>
                      <tr>
                        <th>Nhân viên</th>
                        <th>Công khám</th>
                        <th>Thủ thuật</th>
                        <th>Đã phân bổ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.people.slice(offset, offset + size).map((p) => (
                        <tr key={p.employeeId}>
                          <td>{p.employeeId}</td>
                          <td>{money(p.examVnd)}</td>
                          <td>{money(p.procedureVnd)}</td>
                          <td>{money(p.totalVnd)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p>Chưa có phân bổ trong kỳ.</p>
                )
              ) : r.changes.length ? (
                <table>
                  <thead>
                    <tr>
                      <th>Ngày thực hiện</th>
                      <th>Dịch vụ</th>
                      <th>Trước</th>
                      <th>Sau</th>
                      <th>Người ghi</th>
                      <th>Lý do</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.changes.slice(offset, offset + size).map((c, i) => (
                      <tr key={i}>
                        <td className={s.date}>{day(c.day)}</td>
                        <td>{c.service}</td>
                        <td>{money(c.beforeVnd)}</td>
                        <td>{money(c.afterVnd)}</td>
                        <td>{c.actor}</td>
                        <td>{c.reason || 'Điền thiếu'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>Chưa điều chỉnh giá trong kỳ.</p>
              )}
            </section>
          )}
        </div>
      )}
    </article>
  )
}
