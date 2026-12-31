import LoadingSkeleton from '../../components/LoadingSkeleton'
import SearchSelect from '../../components/SearchSelect'
import { useState, type ReactNode } from 'react'
import { Gate } from '../intake/IntakePanel'
import { clock, hour } from '../intake/desk'
import base from '../resources/Resources.module.css'
import { Icon } from '../resources/Art'
import { person, timed, titleOf, type Forecast } from './dispatch'
import { Drawer, Note } from './Workspace'
import type { BoardUI } from './useBoard'
import s from './Board.module.css'
import w from './Coordination.module.css'

function figures(f?: Forecast) {
  const incomplete =
    timed(f?.termination) ||
    f?.termination === 'NO_FEASIBLE_PLAN_WITHIN_BUDGET' ||
    f?.details.some((x) => x.status === 'UNCERTAIN')
  return [
    ['Đang chờ', f?.waiting],
    ['Kịp ca', f?.feasible],
    [incomplete ? 'Chưa xếp kịp' : 'Không kịp', f?.unserved],
    ['Chưa đủ dữ liệu', f?.unknown],
    ['Ước nhận thêm', f?.additionalNew]
  ] as const
}
export function CapacityStrip({ ui }: { ui: BoardUI }) {
  const { board: b, forecast: f, forecasting, forecastError } = ui
  const closed = ui.now >= b.cutoff || !b.accepting
  const warning = f?.additionalNew === 0 && !closed
  if (ui.stale) return <Note warn>Dự báo tạm ẩn · Dữ liệu lúc {clock(b.asOf)} cần được cập nhật.</Note>
  return (
    <section className={w.strip} aria-label='Dự báo cuối ca'>
      <div>
        <strong>Dự báo đến {hour(b.shiftEnd)}</strong>
        <small>
          {forecasting && f ? (
            'Đang cập nhật…'
          ) : forecasting ? (
            <LoadingSkeleton variant='compact' label='Đang tính…' />
          ) : forecastError ? (
            'Chưa có kết quả'
          ) : closed ? (
            'Đã ngừng nhận'
          ) : !ui.profile ? (
            'Chưa chọn giả định'
          ) : f?.conditional || timed(f?.termination) ? (
            'Có điều kiện'
          ) : f ? (
            'Cập nhật ' + clock(f.asOf)
          ) : (
            'Đang chờ'
          )}
        </small>
      </div>
      {figures(f).map(([label, value], i) => (
        <div key={label}>
          <small>{label}</small>
          <b data-warn={(i === 2 && !!value) || (i === 4 && warning)}>{i === 4 && closed ? 0 : (value ?? '—')}</b>
        </div>
      ))}
      {forecasting ? (
        <button onClick={ui.cancelForecast}>Hủy tính</button>
      ) : (
        <button disabled={ui.loading} onClick={() => ui.open('capacity')}>
          {warning ? 'Xem cảnh báo' : 'Chi tiết'}
          <Icon name='arrow' />
        </button>
      )}
    </section>
  )
}
export function CapacityPanel({ ui, feedback }: { ui: BoardUI; feedback: ReactNode }) {
  const { board: b, forecast: f, profile } = ui
  const [mix, edit] = useState(profile?.mix ?? (b.packages[0] ? [{ packageId: b.packages[0].id, weight: 100 }] : []))
  const [ratio, setRatio] = useState(profile ? Math.round(profile.initialExamRatio * 100) : 0)
  const next = b.packages.find((p) => !mix.some((x) => x.packageId === p.id))
  const total = mix.reduce((n, x) => n + x.weight, 0)
  const valid =
    total === 100 &&
    mix.every((x) => Number.isInteger(x.weight) && x.weight > 0 && b.packages.some((p) => p.id === x.packageId)) &&
    Number.isInteger(ratio) &&
    ratio >= 0 &&
    ratio <= 100
  const closed = !b.accepting || ui.now >= b.cutoff
  const configure = ui.panel === 'profile'
  return (
    <Drawer
      title={configure ? 'Điều chỉnh giả định' : 'Dự báo công suất cuối ca'}
      feedback={feedback}
      sub={'Ngừng nhận ' + hour(b.cutoff) + ' · Kết thúc ca ' + hour(b.shiftEnd)}
      close={() => ui.open()}
      footer={
        configure ? (
          <button
            disabled={!valid || ui.stale}
            className={base.primary}
            onClick={() => {
              ui.open('capacity')
              ui.setProfile({ mix, initialExamRatio: ratio / 100 })
            }}
          >
            Tính lại dự báo
          </button>
        ) : ui.loading ? (
          ui.forecasting ? (
            <button onClick={ui.cancelForecast}>Hủy dự báo</button>
          ) : null
        ) : (
          <button className={base.primary} onClick={() => ui.open('profile')} disabled={ui.stale}>
            Điều chỉnh giả định
          </button>
        )
      }
    >
      {ui.stale ? (
        <Note warn>Dữ liệu đã thay đổi. Tải lại để xem dự báo.</Note>
      ) : configure ? (
        <>
          <h3>Cơ cấu gói của khách mới</h3>
          {!mix.length && <Note warn>Chưa có gói đủ dữ liệu. Kiểm tra danh mục đã duyệt.</Note>}
          {mix.map((x, i) => (
            <div key={i} className={s.mix}>
              <label>
                Gói {i + 1}
                <SearchSelect
                  value={x.packageId}
                  onChange={(e) => edit(mix.map((y, j) => (i === j ? { ...y, packageId: e.target.value } : y)))}
                >
                  {b.packages.map((p) => (
                    <option value={p.id} key={p.id} disabled={mix.some((k, j) => i !== j && k.packageId === p.id)}>
                      {p.name} · {p.minutes} phút
                    </option>
                  ))}
                </SearchSelect>
              </label>
              <label>
                Tỷ lệ (%)
                <input
                  type='number'
                  min={1}
                  max={100}
                  value={x.weight || ''}
                  onChange={(e) => edit(mix.map((y, j) => (i === j ? { ...y, weight: Number(e.target.value) } : y)))}
                />
              </label>
              <button
                aria-label={'Bỏ gói ' + (i + 1)}
                disabled={mix.length === 1}
                onClick={() => edit(mix.filter((_, j) => j !== i))}
              >
                <Icon name='close' />
              </button>
            </div>
          ))}
          <div className={s.between}>
            <button disabled={!next} onClick={() => next && edit([...mix, { packageId: next.id, weight: 0 }])}>
              Thêm gói
            </button>
            <strong data-warn={total !== 100}>Tổng {total}/100%</strong>
          </div>
          <label>
            Tỷ lệ cần khám đầu (%)
            <input type='number' min={0} max={100} value={ratio} onChange={(e) => setRatio(Number(e.target.value))} />
          </label>
          <p>Số lượt khám làm tròn lên. Giả định khách mới đến ngay và đủ điều kiện sau khi xét người đang chờ.</p>
          <Note>
            Áp dụng cấu hình hiện hành · Khám {b.exam} phút · Chuyển {b.between} phút · Vệ sinh {b.cleanup} phút. Dự báo
            không tạo giữ chỗ.
          </Note>
        </>
      ) : ui.loading ? (
        <LoadingSkeleton variant='compact' label='Đang tính lại dự báo theo giả định mới…' />
      ) : (
        <>
          {ui.access.lead && (
            <details className={s.gate} open={closed}>
              <summary>
                Cửa tiếp nhận · {b.extended ? 'Gia hạn đến' : 'Ngừng nhận'} {hour(b.cutoff)}
              </summary>
              <Gate
                user={ui.user}
                data={{
                  opened: true,
                  gate: b.gate === 'OPEN' ? 'OPEN' : 'PAUSED',
                  accepting: b.accepting,
                  window: {
                    key: b.windowKey,
                    start: b.start,
                    end: b.shiftEnd,
                    cutoff: b.baseCutoff ?? b.cutoff,
                    until: b.extended ? b.cutoff : null
                  }
                }}
                ui={{ now: ui.now, busy: ui.busy, blocked: ui.stale || ui.loading, send: ui.send }}
              />
            </details>
          )}
          {ui.forecastError && (
            <Note warn>
              {ui.forecastError} <button onClick={ui.reload}>Thử lại</button>
            </Note>
          )}
          {!f && ui.forecastError ? null : closed ? (
            <Note warn>Đã ngừng nhận mới. Tiếp tục xử lý hàng chờ.</Note>
          ) : !profile ? (
            <Note>Chọn cơ cấu gói và tỷ lệ khám đầu để ước số khách mới có thể nhận thêm.</Note>
          ) : f?.additionalNew === 0 ? (
            <Note warn>Chưa tìm được suất nhận thêm. Đây là cảnh báo, cửa tiếp nhận vẫn mở.</Note>
          ) : f?.additionalNew == null ? (
            <Note warn>Chưa xác định số lượt nhận thêm. Kiểm tra hàng chờ và giả định.</Note>
          ) : (
            <Note>Ước nhận thêm {f.additionalNew} người theo giả định. Không giữ chỗ thật.</Note>
          )}
          {f && (
            <>
              {figures(f).map(([k, n], i) => (
                <div className={s.between} key={k}>
                  {k}
                  <strong>{closed && i === 4 ? 0 : (n ?? 'Chưa thể tính')}</strong>
                </div>
              ))}
              {(f.conditional || timed(f.termination) || f.status === 'UNCERTAIN') && (
                <Note warn>
                  Ước tính có điều kiện. {f.unknown > 0 && f.unknown + ' lượt chưa đủ dữ liệu.'}{' '}
                  {timed(f.termination) && 'Đã chạm giới hạn tìm kiếm.'}
                </Note>
              )}
              {profile && (
                <>
                  <h3>Giả định · Khám đầu {Math.round(profile.initialExamRatio * 100)}%</h3>
                  {profile.mix.map((x) => (
                    <p key={x.packageId}>
                      {b.packages.find((p) => p.id === x.packageId)?.name} · {x.weight}%
                    </p>
                  ))}
                  {f.allocation.map(
                    (x) =>
                      x.count > 0 && (
                        <small key={x.packageId}>
                          {b.packages.find((p) => p.id === x.packageId)?.name} · {x.count} lượt giả định, {x.exams} khám
                          đầu
                        </small>
                      )
                  )}
                </>
              )}
              <h3>Người đang chờ · {clock(f.asOf)}</h3>
              {f.details.map((x) => {
                const v = person(b, x.visit)
                return (
                  <div className={s.between} key={x.visit}>
                    {v ? (
                      <button
                        onClick={() => {
                          ui.pick(v.id)
                          ui.open()
                        }}
                      >
                        {titleOf(v)}
                      </button>
                    ) : (
                      <span>Lượt trong ca</span>
                    )}
                    <strong>
                      {x.start && x.release
                        ? hour(x.start) + ' – ' + hour(x.release)
                        : x.status === 'UNKNOWN'
                          ? 'Chưa đủ dữ liệu'
                          : x.status === 'UNCERTAIN'
                            ? 'Chưa xác định'
                            : 'Chưa xếp kịp'}
                    </strong>
                  </div>
                )
              })}
            </>
          )}
        </>
      )}
    </Drawer>
  )
}
