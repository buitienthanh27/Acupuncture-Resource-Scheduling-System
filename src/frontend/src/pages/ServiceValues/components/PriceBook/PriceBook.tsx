import { useState } from 'react'
import LocalDateField from '../../../../components/LocalDateField'
import SearchSelect from '../../../../components/SearchSelect'
import { DeskModal } from '../../../../features/Confirmation'
import { time, day } from '../../../../features/reports/reportTime'
import type { useServiceValues } from '../../../../hooks/useServiceValues'
import type { Values, Adjustment, Config, Preview, Rule } from '../../../../types/serviceValues.type'
import { money, at, local } from '../../../../utils/serviceValues'
import s from '../../ServiceValues.module.css'
type Props = { data: Values; state: ReturnType<typeof useServiceValues> }
type Dialog = { target: Adjustment; preview: Preview } | { config: Config }
const phases = { DIRECT: 'Trực tiếp', SETUP_DIRECT: 'Thiết lập', MACHINE_RUN: 'Chạy máy', CLOSEOUT: 'Thu máy' }
export default function PriceBook({ data, state }: Props) {
  const { book, report } = data
  const { run, busy, error, clear, saved } = state
  const [target, setTarget] = useState('')
  const [rateId, pick] = useState('')
  const [amount, change] = useState('')
  const [start, schedule] = useState('')
  const [next, setNext] = useState('')
  const [reason, explain] = useState('')
  const [policy, update] = useState<Rule>(book.policy)
  const [dialog, open] = useState<Dialog>()
  const item = book.targets.find((t) => (t.id ?? '') === target)
  const rates = book.rates.filter((r) => r.target === (item?.id ?? null) && r.kind === item?.kind)
  const current = rates.find((r) => r.id === rateId) ?? rates[0]
  const valid = (n: string) => /^(0|[1-9][0-9]{0,18})$/.test(n)
  const from = Math.max(at(report.from + 'T00:00'), current?.from ?? 0),
    until = Math.min(at(report.to + 'T00:00') + 86400000, current?.until ?? Infinity)
  const phase = policy.phases[target] ?? ''
  function preview(type: Adjustment['type']) {
    if (!current) return
    const target: Adjustment = {
      priceId: current.id,
      version: current.version,
      type,
      from,
      until,
      amountVnd: type === 'FILL' ? current.amountVnd : next
    }
    void run(
      (api) => api.preview(target),
      (preview) => open({ target, preview })
    )
  }
  const close = () => {
    if (!busy) {
      open(undefined)
      clear()
      explain('')
    }
  }
  const held =
    dialog && 'target' in dialog && dialog.target.sourceId
      ? report.details.find((t) => t.id === dialog.target.sourceId)
      : undefined
  const correction = dialog && 'target' in dialog && dialog.target.type === 'CORRECT'
  return (
    <div className={s.book}>
      {report.details
        .filter((t) => t.held)
        .map((t) => {
          const h = t.held!
          const rate = book.rates.find(
            (p) =>
              p.kind === 'PROCEDURE' &&
              p.target === h.procedureId &&
              p.from <= h.start &&
              (p.until === null || p.until > h.start)
          )
          return (
            <div className={s.warning} key={t.id}>
              <strong>
                {t.service} · {money(t.amountVnd)}
              </strong>
              <small>
                Giờ gốc {time(h.priceStart)} → {time(h.start)}
              </small>
              {rate ? (
                <button
                  disabled={busy}
                  onClick={() => {
                    const q: Adjustment = {
                      sourceId: t.id,
                      type: 'CORRECT',
                      from: h.start,
                      until: h.start + 1,
                      amountVnd: rate.amountVnd,
                      version: rate.version,
                      priceId: rate.id
                    }
                    void run(
                      (api) => api.preview(q),
                      (preview) => open({ target: q, preview })
                    )
                  }}
                >
                  Đối chiếu {money(rate.amountVnd)}
                </button>
              ) : (
                <small>Chưa có giá theo giờ mới.</small>
              )}
            </div>
          )
        })}
      <label>
        Dịch vụ
        <SearchSelect
          aria-label='Dịch vụ'
          disabled={busy}
          value={target}
          onChange={(e) => {
            setTarget(e.target.value)
            pick('')
            change('')
            setNext('')
            schedule('')
            clear()
          }}
        >
          {book.targets.map((t) => (
            <option value={t.id ?? ''} key={t.id ?? 'exam'}>
              {t.name}
            </option>
          ))}
        </SearchSelect>
      </label>
      <fieldset disabled={busy}>
        <legend>Đơn giá · {item?.name}</legend>
        {rates.length ? (
          <label>
            Phiên bản
            <select
              value={current?.id}
              onChange={(e) => {
                pick(e.target.value)
                setNext('')
              }}
            >
              {rates.map((r) => (
                <option key={r.id} value={r.id}>
                  v{r.version} · {money(r.amountVnd)} · {day(local(r.from).slice(0, 10))} {local(r.from).slice(11)}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p>Chưa có đơn giá.</p>
        )}
        <label>
          Giá mới (đồng)
          <input inputMode='numeric' value={amount} onChange={(e) => change(e.target.value)} />
        </label>
        <label>
          Hiệu lực từ
          <LocalDateField
            type='datetime-local'
            value={start}
            min={rates.length ? local(data.asOf) : undefined}
            onValue={schedule}
          />
        </label>
        <button
          disabled={
            !item || !valid(amount) || !start || (!!rates.length && at(start) <= Math.max(data.asOf, rates[0]!.from))
          }
          onClick={() =>
            item &&
            open({
              config: {
                type: 'RATE',
                kind: item.kind,
                target: item.id,
                version: rates[0]?.version ?? 0,
                amountVnd: amount,
                from: at(start)
              }
            })
          }
        >
          Thêm phiên bản
        </button>
      </fieldset>
      {current && item?.kind !== 'MACHINE' && (
        <fieldset disabled={busy || from >= until}>
          <legend>Đối chiếu · v{current.version}</legend>
          <small>
            {from < until ? 'Giờ bắt đầu từ ' + time(from) + ' đến trước ' + time(until) : 'Ngoài kỳ đã chọn'}
          </small>
          <button onClick={() => preview('FILL')}>Xem trước điền thiếu</button>
          <label>
            Giá đính chính (đồng)
            <input inputMode='numeric' value={next} onChange={(e) => setNext(e.target.value)} />
          </label>
          <button disabled={!valid(next)} onClick={() => preview('CORRECT')}>
            Xem trước đính chính
          </button>
        </fieldset>
      )}
      <fieldset disabled={busy}>
        <legend>Phân bổ thủ thuật</legend>
        <label>
          Áp dụng toàn phòng khám
          <select value={policy.mode} onChange={(e) => update({ ...policy, mode: e.target.value === 'A' ? 'A' : 'C' })}>
            <option value='A'>A · Chia đều</option>
            <option value='C'>C · Theo người chính</option>
          </select>
        </label>
        {policy.mode === 'C' && item?.kind === 'PROCEDURE' && (
          <label>
            Pha chính · {item.name}
            <select
              value={phase}
              onChange={(e) => {
                const p = { ...policy.phases }
                if (e.target.value) p[target] = e.target.value
                else delete p[target]
                update({ ...policy, phases: p })
              }}
            >
              <option value=''>Chưa chọn</option>
              {Object.entries(phases).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        <small>Hiệu lực từ 00:00 ngày mai.</small>
        <button
          disabled={JSON.stringify(policy) === JSON.stringify(book.policy)}
          onClick={() =>
            open({ config: { type: 'POLICY', version: policy.version, mode: policy.mode, phases: policy.phases } })
          }
        >
          Lưu phân bổ
        </button>
      </fieldset>
      {dialog && (
        <DeskModal
          title={'config' in dialog ? 'Xác nhận cấu hình' : correction ? 'Đính chính giá' : 'Điền giá còn thiếu'}
          dismiss={close}
        >
          <div className={s.preview}>
            {'config' in dialog ? (
              dialog.config.type === 'RATE' ? (
                <p>
                  {item?.name} · {money(dialog.config.amountVnd)}
                  <br />
                  Từ {time(dialog.config.from)}
                </p>
              ) : (
                <>
                  <p>Chế độ {policy.mode} từ 00:00 ngày mai. Giữ nguyên những lần đã bắt đầu.</p>
                  {policy.mode === 'C' &&
                    book.targets
                      .filter((t) => t.kind === 'PROCEDURE')
                      .map((t) => (
                        <div className={s.row} key={t.id}>
                          <span>{t.name}</span>
                          <strong>{phases[policy.phases[t.id!] as keyof typeof phases] ?? 'Chưa chọn'}</strong>
                        </div>
                      ))}
                </>
              )
            ) : (
              <>
                <strong>
                  {held?.service ?? item?.name} · v{dialog.target.version} · {dialog.preview.count} lần
                </strong>
                <small>
                  {held?.held ? 'Giờ mới ' + time(held.held.start) : time(from) + ' – trước ' + time(until)}
                </small>
                <div className={s.row}>
                  Trước<strong>{money(dialog.preview.beforeVnd)}</strong>
                </div>
                <div className={s.row}>
                  Sau<strong>{money(dialog.preview.afterVnd)}</strong>
                </div>
                <div className={s.row}>
                  Chênh lệch<strong>{money(dialog.preview.deltaVnd)}</strong>
                </div>
                {dialog.preview.affected.length > 0 && <strong>Kỳ cần xuất lại</strong>}
                {dialog.preview.affected.map((a) => (
                  <div key={a.id}>
                    {day(a.from)} – {day(a.to)} · {a.count} lần · {money(a.deltaVnd)}
                  </div>
                ))}
                {correction && dialog.preview.count > 0 && (
                  <label>
                    Lý do đính chính
                    <input disabled={busy} maxLength={500} value={reason} onChange={(e) => explain(e.target.value)} />
                  </label>
                )}
              </>
            )}
            {error && (
              <div className={s.warning} role='alert'>
                {error}
              </div>
            )}
          </div>
          <footer className={s.actions}>
            <button disabled={busy} onClick={close}>
              Hủy
            </button>
            <button
              disabled={
                busy || !!error || ('preview' in dialog && !dialog.preview.count) || (!!correction && !reason.trim())
              }
              onClick={() => {
                if ('config' in dialog) void run((api) => api.config(dialog.config), saved)
                else void run((api) => api.confirm(dialog.target, dialog.preview.token, reason.trim()), saved)
              }}
            >
              {busy ? 'Đang lưu…' : 'Xác nhận'}
            </button>
          </footer>
        </DeskModal>
      )}
    </div>
  )
}
