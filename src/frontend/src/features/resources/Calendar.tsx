import { useEffect, useState } from 'react'
import { access, cutoffPreview, editCalendar, editPreferences, type Schedule, type Shift } from './administration'
import { sameVersion, type Controls } from './useAdministration'
import { Comparison, Feedback, PageHeader, Panel, Summary } from './Panel'
import { format } from './format'
import { Icon } from './Art'
import s from './Resources.module.css'

interface Props {
  ui: Controls
  data: Schedule
}
const min = (v: string) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3))
const span = (w: Shift) => w.start + ' – ' + w.end
const cutoff = (w: Shift, lead: number) => cutoffPreview(w, lead) ?? '—'
const clock = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' })
const shiftCode = (key?: string) => key?.split('/')[1] || undefined
const current = (d: Schedule) => (d.snapshot && d.now >= d.snapshot.start && d.now < d.snapshot.end ? d.snapshot : null)

export function Preferences({ data, ui }: Props) {
  const [base] = useState(data)
  const [form, set] = useState(data.preferences)
  const labels = {
    waitAlertBypasses: 'Số lượt bị vượt',
    waitAlertMinutes: 'Thời gian chờ (phút)',
    overdueReminderMinutes: 'Nhắc quá hạn (phút)'
  }
  const keys = Object.keys(labels) as (keyof typeof labels)[]
  const [reason, note] = useState('')
  const allowed = access(ui.user).manage
  const changed =
    keys.some((k) => form[k] !== data.preferences[k]) || form.tieBreakMode !== data.preferences.tieBreakMode
  const stale = !sameVersion(base, data)
  const [ack, confirm] = useState(0)
  const label = (v: string) => (v === 'CONTINUITY' ? 'Người từng phục vụ' : 'Cân bằng tải')
  return (
    <main className={s.main}>
      <PageHeader title='Tùy chọn điều phối' />
      <Feedback ui={ui} />
      <form
        className={s.split + ' ' + s.preferences}
        onSubmit={(e) => {
          e.preventDefault()
          if (allowed && changed && (!stale || ack === data.configVersion))
            ui.submit(editPreferences(data, form, reason))
        }}
      >
        <fieldset disabled={!allowed || ui.busy} className={s.card}>
          <legend>Ưu tiên khi hai lịch tương đương</legend>
          <small>Kiểm tra lịch trống và năng lực trước khi so sánh. Không chờ người cũ đang bận.</small>
          {(['CONTINUITY', 'BALANCE_LOAD'] as const).map((k) => (
            <label key={k} className={s.choice}>
              <input
                type='radio'
                name='tie'
                checked={form.tieBreakMode === k}
                onChange={() => set({ ...form, tieBreakMode: k })}
              />
              {label(k)}
            </label>
          ))}
        </fieldset>
        <fieldset disabled={!allowed || ui.busy} className={s.card}>
          <legend>Cảnh báo và nhắc việc</legend>
          {keys.map((k) => (
            <label className={s.field} key={k}>
              {labels[k]}
              <input
                type='number'
                required
                min='1'
                value={form[k] || ''}
                onChange={(e) => set({ ...form, [k]: Number(e.target.value) })}
              />
            </label>
          ))}
        </fieldset>
        <div className={s.card + ' ' + s.effects}>
          <h2>Ảnh hưởng thay đổi</h2>
          <Comparison
            rows={[
              ['Ưu tiên', label(data.preferences.tieBreakMode), label(form.tieBreakMode)],
              ...keys.map((k): [string, number, number] => [labels[k], data.preferences[k], form[k]])
            ]}
          />
          <p className={s.hint}>Xét lại kế hoạch chưa bắt đầu. Giữ việc đang thực hiện, trạng thái ca và chế độ gán.</p>
          {allowed && (
            <>
              <label className={s.field}>
                Lý do
                <textarea required maxLength={255} value={reason} onChange={(e) => note(e.target.value)} />
              </label>
              {stale && (
                <label className={s.choice}>
                  <input
                    type='checkbox'
                    checked={ack === data.configVersion}
                    onChange={(e) => confirm(e.target.checked ? data.configVersion : 0)}
                  />
                  Đã đối chiếu cấu hình mới
                </label>
              )}
              <button
                className={s.primary}
                disabled={
                  !changed || !reason.trim() || ui.busy || ui.issue?.reload || (stale && ack !== data.configVersion)
                }
              >
                Lưu thay đổi
              </button>
            </>
          )}
        </div>
      </form>
    </main>
  )
}
interface Edit {
  original?: Shift
  source: Schedule
  remove?: boolean
}
function ShiftPanel({ ui, data, edit, close }: Props & { edit: Edit; close(): void }) {
  const { original, source, remove } = edit
  const [form, set] = useState<Shift>(original ?? { code: '', start: '', end: '' })
  const [lead, minutes] = useState(String(source.calendar.cutoffBeforeEndMinutes))
  const old = original && data.calendar.windows.find((w) => w.code === original.code)
  const others = data.calendar.windows.filter((w) => w.code !== original?.code)
  const windows = (remove ? others : [...others, form]).toSorted((a, b) => a.start.localeCompare(b.start))
  const cutoffBeforeEndMinutes = remove ? data.calendar.cutoffBeforeEndMinutes : Number(lead)
  const next = { ...data.calendar, windows, cutoffBeforeEndMinutes }
  const error =
    original && !old
      ? 'Ca đã bị xóa. Hãy chọn lại.'
      : original && shiftCode(current(data)?.key) === original.code
        ? 'Ca đang vận hành đã khóa.'
        : !windows.length
          ? 'Cần giữ ít nhất một ca.'
          : !remove && others.some((w) => w.code === form.code)
            ? 'Mã ca đã tồn tại.'
            : !remove && !/^[A-Z0-9_-]{1,32}$/.test(form.code)
              ? 'Dùng mã gồm chữ A–Z, số, gạch ngang hoặc gạch dưới.'
              : windows.some((w) => !cutoffPreview(w, cutoffBeforeEndMinutes))
                ? 'Giờ chưa hợp lệ hoặc thời gian ngừng nhận dài hơn ca.'
                : windows.some((w, i) => i > 0 && windows[i - 1]!.end > w.start)
                  ? 'Khung giờ chồng lấn với ca khác.'
                  : ''
  return (
    <Panel
      ui={ui}
      close={close}
      title={remove ? 'Bỏ ca ' + form.code : original ? 'Sửa khung giờ' : 'Thêm ca làm việc'}
      subtitle={'Lịch v' + data.version + ' · Chỉ áp dụng cho ca chưa mở'}
      stale={source.version !== data.version}
      danger={!!remove}
      invalid={!!error}
      action={remove ? 'Xác nhận bỏ ca' : original ? 'Lưu lịch' : 'Xác nhận thêm ca'}
      commit={(reason) => ui.submit(editCalendar(data, next, reason))}
    >
      {old && (
        <Summary
          rows={[
            [old.code, span(old)],
            ['Ngừng nhận', cutoff(old, data.calendar.cutoffBeforeEndMinutes)]
          ]}
        />
      )}
      {!remove && (
        <>
          <label className={s.field}>
            Mã ca
            <input
              required
              maxLength={32}
              disabled={!!original}
              value={form.code}
              onChange={(e) => set({ ...form, code: e.target.value.toUpperCase().trim() })}
            />
          </label>
          <div className={s.twos}>
            {(['start', 'end'] as const).map((k) => (
              <label key={k} className={s.field}>
                {k === 'start' ? 'Giờ bắt đầu' : 'Giờ kết thúc'}
                <input
                  type='text'
                  required
                  placeholder='HH:mm'
                  maxLength={5}
                  pattern='([01][0-9]|2[0-3]):[0-5][0-9]'
                  value={form[k]}
                  onChange={(e) => set({ ...form, [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <label className={s.field}>
            Ngừng nhận trước (phút)
            <input type='number' min='1' required value={lead} onChange={(e) => minutes(e.target.value)} />
          </label>
          <small>Dùng chung cho tất cả ca chưa mở. Ca đang chạy vẫn giữ mốc đã xác nhận.</small>
        </>
      )}
      {error && (original || form.code) && (
        <p role='alert' className={s.warning}>
          {error}
        </p>
      )}
      <h3>Giờ ngừng nhận dự kiến</h3>
      <Summary rows={windows.map((w) => [(w.code || 'Ca mới') + ' · ' + span(w), cutoff(w, cutoffBeforeEndMinutes)])} />
    </Panel>
  )
}
export function Calendar({ ui, data }: Props) {
  const [edit, open] = useState<Edit>()
  const snapshot = current(data)
  const allowed = access(ui.user).manage
  const lead = data.calendar.cutoffBeforeEndMinutes
  const windows = data.calendar.windows.toSorted((a, b) => a.start.localeCompare(b.start))
  const first = min(windows[0]!.start),
    length = min(windows.at(-1)!.end) - first
  const extension = snapshot?.extension
  const cutoffAt = snapshot && extension && extension.until > snapshot.cutoff ? extension.until : snapshot?.cutoff
  useEffect(() => {
    if (!snapshot || ui.busy || ui.issue) return
    // Resolve the state again on the server at the next cutoff or shift boundary.
    const next = [snapshot.cutoff, extension?.until ?? 0, snapshot.end].filter((t) => t > data.now)
    const timer = setTimeout(ui.reload, Math.min(...next) - data.now + 100)
    return () => clearTimeout(timer)
  }, [data, snapshot, extension, ui.busy, ui.issue, ui.reload])
  return (
    <>
      <main className={s.main}>
        <div className={s.heading}>
          <h1>Lịch làm việc</h1>
          {allowed && (
            <button className={s.primary} onClick={() => open({ source: data })}>
              <Icon name='plus' />
              Thêm ca làm việc
            </button>
          )}
        </div>
        {!edit && <Feedback ui={ui} />}
        <div className={s.live}>
          <div>
            <small>{format.format(data.now)} · Giờ Việt Nam</small>
            <h2>
              {snapshot
                ? 'Ca ' +
                  (shiftCode(snapshot.key) ?? 'đang vận hành') +
                  ' · ' +
                  clock.format(snapshot.start) +
                  ' – ' +
                  clock.format(snapshot.end)
                : 'Chưa có ca đang vận hành'}
            </h2>
            {snapshot && (
              <span>
                Lịch v{snapshot.calendarVersion} · Ngừng nhận lúc {clock.format(cutoffAt!)} · Đã khóa giờ ca
              </span>
            )}
          </div>
          <span className={s.badge}>
            <Icon name='time' />
            {data.accepting
              ? 'Đang nhận bệnh'
              : snapshot && data.gate === 'PAUSED'
                ? 'Tạm ngừng nhận'
                : 'Không nhận mới'}
          </span>
        </div>
        <div className={s.card}>
          <h2>Khung giờ áp dụng cho ca chưa mở · v{data.version}</h2>
          <div className={s.day} aria-hidden='true'>
            {windows.map((w) => (
              <div
                key={w.code}
                style={{
                  left: (100 * (min(w.start) - first)) / length + '%',
                  width: (100 * (min(w.end) - min(w.start))) / length + '%'
                }}
              >
                <span>{w.code}</span>
                <i style={{ width: (100 * lead) / (min(w.end) - min(w.start)) + '%' }} />
              </div>
            ))}
          </div>
          <div className={s.legend}>
            <span>Nhận bệnh</span>
            <span>Hoàn tất ca · {lead} phút</span>
            <span>Nghỉ giữa ca</span>
          </div>
        </div>
        <div className={s.sheet} role='region' aria-label='Khung giờ làm việc'>
          <table>
            <thead>
              <tr>
                <th>Mã ca</th>
                <th>Bắt đầu</th>
                <th>Ngừng nhận</th>
                <th>Kết thúc</th>
                {allowed && <th>Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {windows.map((w) => (
                <tr key={w.code}>
                  <td>
                    <strong>{w.code}</strong>
                  </td>
                  <td data-caption='Bắt đầu'>{w.start}</td>
                  <td data-caption='Ngừng nhận'>
                    <strong>{cutoff(w, lead)}</strong>
                  </td>
                  <td data-caption='Kết thúc'>{w.end}</td>
                  {allowed && (
                    <td className={s.shiftActions}>
                      {shiftCode(snapshot?.key) === w.code ? (
                        'Đang vận hành · Khóa'
                      ) : (
                        <div className={s.inline}>
                          <button onClick={() => open({ source: data, original: w })}>Sửa khung giờ</button>
                          <button onClick={() => open({ source: data, original: w, remove: true })}>Bỏ ca</button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={s.footnote}>Thay đổi lịch không tự mở ca hoặc thay đổi trạng thái trực của nhân viên.</p>
      </main>
      {edit && (
        <ShiftPanel
          key={edit.original?.code + (edit.remove ? 'remove' : 'edit')}
          edit={edit}
          data={data}
          ui={ui}
          close={() => open(undefined)}
        />
      )}
    </>
  )
}
