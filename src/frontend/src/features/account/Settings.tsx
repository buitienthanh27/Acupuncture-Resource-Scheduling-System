import { useState } from 'react'
import LocalDateField from '../../components/LocalDateField'
import RecordDeskEditor from '../../components/RecordDeskEditor'
import WorkflowSwitches from '../../components/WorkflowSwitches'
import { useEditorState } from './EditorMemory'
import { Link } from 'react-router'
import { Drawer } from '../dispatch/Workspace'
import { Icon } from '../resources/Art'
import {
  editCalendar,
  schedule,
  cutoffPreview,
  type Calendar,
  type Schedule,
  type Shift
} from '../resources/administration'
import { request, save } from '../resources/api'
import type { Session } from '../resources/resources'
import { Shell } from './SystemLayout'
import { useSystem, type SystemState } from '../../hooks/useSystem'
import s from './System.module.css'

type Flags = {
  pendingDrafts: number
  dedicated: boolean
  qr: boolean
  history: boolean
  simulation: boolean
  services: boolean
  allocation: boolean
  drafts: boolean
  days: number
  basis: 'CALENDAR' | 'TREATMENT'
  epoch: string
  version: number
  periodVersion: number
}
interface Config {
  flags: Flags
  schedule: Schedule
}
type UI = SystemState<Config>
const tabs = ['Chức năng', 'Chính sách vận hành', 'Lịch làm việc và ngày nghỉ', 'Kỳ xuất hồ sơ']
async function readConfig(user: Session) {
  const [flags, plan] = await Promise.all([request<Flags>('system/settings'), schedule(user)])
  return { flags, schedule: plan }
}
const weekdayNames = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật']
const dateLabel = (date: string) => date.split('-').reverse().join('/')
const shiftName = (code: string) => (code === 'AM' ? 'Sáng' : code === 'PM' ? 'Chiều' : code)
const span = (shifts: Shift[]) =>
  shifts.map((w) => shiftName(w.code) + ' ' + w.start + '–' + w.end).join(' · ') || 'Nghỉ'
function weekly(c: Calendar, weekday: number) {
  return c.weekly?.find((w) => w.weekday === weekday)?.windows ?? c.windows
}
const dayOf = (date: string) => new Date(date + 'T00:00Z').getUTCDay() || 7
const basisName = (value: string) => (value === 'CALENDAR' ? 'ngày lịch' : 'ngày điều trị thực')
type Target = { weekday: number } | { date: string }

export function Settings() {
  const ui = useSystem(readConfig)
  const [tab, select] = useEditorState('settings-tab', 0),
    [panel, edit] = useEditorState<Target | 'transfer' | 'period' | 'records' | undefined>('settings-panel', undefined)
  const data = ui.data
  const close = () => {
    edit(undefined)
    ui.reset()
    if (ui.uncertain) ui.refresh()
  }
  const drawer =
    data &&
    panel &&
    (panel === 'transfer' ? (
      <TransferEditor ui={ui} data={data.schedule} close={close} />
    ) : panel === 'records' ? (
      <RecordDeskEditor ui={ui} close={close} />
    ) : panel === 'period' ? (
      <Period ui={ui} flags={data.flags} close={close} />
    ) : (
      <CalendarEditor target={panel} ui={ui} data={data.schedule} close={close} />
    ))
  return (
    <Shell
      settings
      title='Cấu hình nghiệp vụ'
      ui={ui}
      drawer={drawer}
      actions={ui.uncertain && <button onClick={ui.refresh}>Tải lại</button>}
    >
      <nav className={s.subnav} aria-label='Cấu hình'>
        <select aria-label='Mục cấu hình' value={tab} disabled={ui.busy} onChange={(e) => select(+e.target.value)}>
          {tabs.map((t, i) => (
            <option key={t} value={i}>
              {t}
            </option>
          ))}
        </select>
        {tabs.map((t, i) => (
          <button key={t} aria-pressed={i === tab} disabled={ui.busy} onClick={() => select(i)}>
            {t}
          </button>
        ))}
      </nav>
      {data && (
        <div className={s.scroll}>
          {tab === 0 && (
            <section className={s.group}>
              <h2>Chức năng tại phòng khám</h2>
              <WorkflowSwitches
                flags={data.flags}
                disabled={ui.busy || ui.uncertain}
                ask={ui.confirm.ask}
                onChange={(key, value) => update(ui, data.flags, { [key]: value }, close)}
              />
              <div className={s.between}>
                <div>
                  <strong>Hoàn thiện hồ sơ</strong>
                  <p>{data.flags.dedicated ? 'Phòng Hồ sơ' : 'Bác sĩ kiêm nhiệm'}</p>
                </div>
                <button disabled={ui.busy || ui.uncertain} onClick={() => edit('records')}>
                  Đổi nơi nhận
                </button>
              </div>
            </section>
          )}
          {tab === 1 && (
            <section className={s.group}>
              <h2>Chính sách vận hành</h2>
              <div className={s.between}>
                <div>
                  <strong>Ngừng nhận trước cuối ca</strong>
                  <p>{data.schedule.calendar.cutoffBeforeEndMinutes} phút</p>
                </div>
                <Link to='/resources?tab=calendar'>Chỉnh khung giờ</Link>
              </div>
              <div className={s.between}>
                <div>
                  <strong>Giữ chỗ chuyển giường</strong>
                  <p>{holdTime(data.schedule.calendar)}</p>
                </div>
                <button onClick={() => edit('transfer')}>Đặt thời hạn</button>
              </div>
              <div className={s.between}>
                <div>
                  <strong>Ưu tiên khi lịch tương đương</strong>
                  <p>
                    {data.schedule.preferences.tieBreakMode === 'CONTINUITY' ? 'Người từng phục vụ' : 'Cân bằng tải'}
                  </p>
                  <p>
                    Nhắc khi chờ {data.schedule.preferences.waitAlertMinutes} phút hoặc bị vượt{' '}
                    {data.schedule.preferences.waitAlertBypasses} lượt.
                  </p>
                </div>
                <Link to='/catalog?tab=preferences'>Chỉnh điều phối</Link>
              </div>
              <div className={s.between}>
                <strong>Chính sách điều trị</strong>
                <Link to='/catalog?tab=policies'>Xem chính sách</Link>
              </div>
            </section>
          )}
          {tab === 2 && <CalendarView plan={data.schedule} edit={edit} />}
          {tab === 3 && (
            <section className={s.group}>
              <h2>Kỳ xuất hồ sơ</h2>
              <div className={s.between}>
                <div>
                  <strong>
                    {data.flags.days} {basisName(data.flags.basis)}
                  </strong>
                  <p>Phiên bản {data.flags.periodVersion} · Chỉ áp dụng từ kỳ tiếp theo.</p>
                </div>
                <button onClick={() => edit('period')}>Chỉnh kỳ xuất</button>
              </div>
              <p>
                Mốc rà soát loại bệnh được theo dõi riêng. Kỳ xuất không thay đổi chẩn đoán hoặc tự xác nhận ra viện.
              </p>
            </section>
          )}
        </div>
      )}
    </Shell>
  )
}
function update(ui: UI, flags: Flags, changes: Partial<Flags>, close: () => void) {
  const { epoch, version, qr, history, simulation, drafts, basis, days } = flags
  const impact = changes.drafts === false ? { pendingDrafts: flags.pendingDrafts } : {}
  return ui.run(
    () =>
      ui.command(
        'system/settings',
        { epoch, version, qr, history, simulation, drafts, basis, days, ...changes, ...impact },
        'PATCH'
      ),
    'Đã cập nhật cấu hình.',
    () => {
      close()
      window.dispatchEvent(new Event('clinicflow-settings'))
    }
  )
}

function Conflict({
  ui,
  close,
  current,
  draft
}: {
  ui: UI
  close: () => void
  current: (value: Config) => string
  draft: string
}) {
  const [snapshot, show] = useState<Config | null>(null)
  const [reading, check] = useState(false)
  const [failed, fail] = useState(false)
  if (!ui.uncertain || ui.busy) return ui.feedback
  async function compare() {
    check(true)
    fail(false)
    show(null)
    try {
      show(await readConfig(ui.user))
    } catch {
      fail(true)
    } finally {
      check(false)
    }
  }
  return (
    <div className={s.conflict}>
      {ui.feedback}
      {snapshot && (
        <section role='status'>
          <p>Đang áp dụng · {current(snapshot)}</p>
          <p>Bản nháp · {draft}</p>
        </section>
      )}
      {failed && <p role='alert'>Chưa tải được bản mới. Kiểm tra kết nối và quyền.</p>}
      <div className={s.between}>
        <button type='button' disabled={reading} onClick={() => void compare()}>
          {reading ? 'Đang tải…' : 'Xem thay đổi mới nhất'}
        </button>
        <button
          type='button'
          disabled={reading}
          onClick={() =>
            ui.confirm.ask({
              title: 'Tải lại và bỏ bản nháp?',
              message: 'Đóng trình sửa và lấy cấu hình mới nhất.',
              cancel: 'Giữ bản nháp',
              action: 'Tải lại',
              danger: true,
              run: close
            })
          }
        >
          Tải lại dữ liệu
        </button>
      </div>
    </div>
  )
}

function Period({ flags, ui, close }: { flags: Flags; ui: UI; close: () => void }) {
  const [days, number, restored] = useEditorState('days', String(flags.days))
  const [basis, choose] = useEditorState('basis', flags.basis)
  const [version] = useEditorState('period-version', flags.version)
  const conflict = version !== flags.version
  const valid = Number.isInteger(+days) && +days > 0 && +days <= 2147483647
  return (
    <Drawer
      title='Chỉnh kỳ xuất hồ sơ'
      restored={restored}
      close={close}
      busy={ui.busy}
      feedback={
        <Conflict
          ui={ui}
          close={close}
          current={(v) => v.flags.days + ' ' + basisName(v.flags.basis)}
          draft={days + ' ' + basisName(basis)}
        />
      }
      footer={
        <button
          className={s.primary}
          disabled={conflict || !valid || ui.uncertain || ui.busy || (+days === flags.days && basis === flags.basis)}
          onClick={() =>
            ui.confirm.ask({
              title: 'Đổi cách tính cho kỳ tiếp theo?',
              message:
                flags.days +
                ' ' +
                basisName(flags.basis) +
                ' → ' +
                days +
                ' ' +
                basisName(basis) +
                '\nKỳ đã mở vẫn dùng phiên bản cũ.',
              action: 'Lưu cấu hình',
              run: () => void update(ui, flags, { days: +days, basis }, close)
            })
          }
        >
          Lưu cấu hình
        </button>
      }
    >
      <div className={s.form}>
        {restored && (
          <p role='status'>
            {conflict
              ? 'Cấu hình đã đổi. Đang áp dụng ' + flags.days + ' ' + basisName(flags.basis) + '. Đóng để tải bản mới.'
              : 'Đã khôi phục nháp. Kiểm tra lại trước khi lưu.'}
          </p>
        )}
        <label>
          Số ngày
          <input type='number' min='1' step='1' value={days} onChange={(e) => number(e.target.value)} />
          {!valid && <small role='alert'>Nhập số ngày nguyên dương.</small>}
        </label>
        {(['CALENDAR', 'TREATMENT'] as const).map((key) => (
          <label key={key} className={s.choice}>
            <input type='radio' name='basis' checked={basis === key} onChange={() => choose(key)} />
            {key === 'CALENDAR' ? 'Ngày lịch' : 'Ngày điều trị thực'}
          </label>
        ))}
        {valid && <PeriodPreview basis={basis} days={+days} />}
        <p>
          {basis === 'CALENDAR'
            ? 'Tính cả ngày nghỉ từ ngày bắt đầu kỳ.'
            : 'Chỉ tính ngày có điều trị. Hai buổi cùng ngày tính một ngày.'}
        </p>
      </div>
    </Drawer>
  )
}
// A fixed illustration for POS-26-S4, never a projection of patient activity.
function PeriodPreview({ basis, days }: { basis: Flags['basis']; days: number }) {
  const visits = [1, 2, 2, 4, 5, 6, 7, 8]
  const dates = [...new Set(visits)]
  const day = basis === 'CALENDAR' ? days : dates[days - 1]
  return (
    <section className={s.preview} aria-live='polite'>
      <strong>Ví dụ một kỳ bắt đầu ngày 01</strong>
      <p>Ngày 02 có hai buổi. Ngày 03 nghỉ.</p>
      <ol>
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} data-due={day === i + 1} data-off={!dates.includes(i + 1)}>
            <span>{String(i + 1).padStart(2, '0')}</span>
            <small>{visits.filter((n) => n === i + 1).length || '–'}</small>
          </li>
        ))}
      </ol>
      <p>
        {day && day <= 8
          ? 'Đến hạn ngày ' + String(day).padStart(2, '0') + ' · ' + visits.filter((n) => n <= day).length + ' buổi'
          : 'Đến ngày 08 chưa đủ kỳ.'}
      </p>
    </section>
  )
}

function CalendarView({ plan, edit }: { plan: Schedule; edit: (t: Target) => void }) {
  const c = plan.calendar
  return (
    <>
      <section className={s.group}>
        <div className={s.between}>
          <h2>Lịch tuần</h2>
          <Link to='/resources?tab=calendar'>Khung giờ chuẩn</Link>
        </div>
        {[1, 2, 3, 4, 5, 6, 7].map((day) => (
          <div className={s.between + ' ' + s.hours} key={day}>
            <strong>{weekdayNames[day]}</strong>
            <span>{span(weekly(c, day))}</span>
            <button className={s.text} onClick={() => edit({ weekday: day })}>
              Chỉnh
            </button>
          </div>
        ))}
      </section>
      <section className={s.group}>
        <div className={s.between}>
          <h2>Ngày nghỉ và mở bù</h2>
          <button className={s.primary} onClick={() => edit({ date: '' })}>
            <Icon name='plus' />
            Thêm ngày
          </button>
        </div>
        {c.exceptions?.length ? (
          c.exceptions
            .toSorted((a, b) => a.date.localeCompare(b.date))
            .map((row) => (
              <div key={row.date} className={s.between + ' ' + s.hours}>
                <strong>{dateLabel(row.date)}</strong>
                <span>{span(row.windows)}</span>
                <button className={s.text} onClick={() => edit({ date: row.date })}>
                  Chỉnh
                </button>
              </div>
            ))
        ) : (
          <p>Chưa có ngày ngoại lệ.</p>
        )}
      </section>
    </>
  )
}
const holdTime = (calendar: Calendar) =>
  calendar.transferHoldMinutes ? calendar.transferHoldMinutes + ' phút để bắt đầu chuyển' : 'Chưa thiết lập'

function TransferEditor({ data, ui, close }: { data: Schedule; ui: UI; close: () => void }) {
  const [value, set, restored] = useEditorState('transfer-minutes', String(data.calendar.transferHoldMinutes ?? ''))
  const [version] = useEditorState('transfer-version', data.configVersion)
  const [reason, note] = useEditorState('transfer-reason', '')
  const minutes = Number(value)
  const valid = Number.isInteger(minutes) && minutes > 0 && minutes <= 2147483647
  const next = { ...data.calendar, transferHoldMinutes: minutes }
  const commit = () =>
    ui.confirm.ask({
      title: 'Lưu thời hạn giữ chỗ?',
      message: holdTime(data.calendar) + ' → ' + holdTime(next) + '\nChỉ áp dụng cho lần giữ mới.',
      action: 'Lưu thời hạn',
      run: () =>
        void ui.run(() => save(editCalendar(data, next, reason.trim()), ui.user), 'Đã lưu thời hạn giữ chỗ.', close)
    })
  return (
    <Drawer
      title='Giữ chỗ chuyển giường'
      restored={restored}
      close={close}
      busy={ui.busy}
      feedback={
        <Conflict
          ui={ui}
          close={close}
          draft={value + ' phút'}
          current={({ schedule }) => holdTime(schedule.calendar)}
        />
      }
      footer={
        <button
          className={s.primary}
          disabled={
            version !== data.configVersion ||
            !valid ||
            minutes === data.calendar.transferHoldMinutes ||
            !reason.trim() ||
            ui.busy ||
            ui.uncertain
          }
          onClick={commit}
        >
          Lưu thời hạn
        </button>
      }
    >
      <div className={s.form}>
        <label>
          Thời hạn giữ chỗ chuyển giường (phút)
          <input
            type='number'
            inputMode='numeric'
            min='1'
            step='1'
            value={value}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        {value && !valid && <small role='alert'>Nhập số phút nguyên dương.</small>}
        <p>Giữ giường, máy và nhân viên. Nếu đã bắt đầu chuyển, chỉ trả chỗ sau đối chiếu.</p>
        <label>
          Lý do thay đổi
          <textarea maxLength={500} rows={2} value={reason} onChange={(e) => note(e.target.value)} />
        </label>
      </div>
    </Drawer>
  )
}

function CalendarEditor({ target, data, ui, close }: { target: Target; data: Schedule; ui: UI; close: () => void }) {
  const c = data.calendar
  const weekday = 'weekday' in target ? target.weekday : 0
  const existing = 'date' in target ? target.date : ''
  const [date, setDate, restored] = useEditorState('schedule-date', existing)
  const [version] = useEditorState('schedule-version', data.configVersion)
  const conflict = version !== data.configVersion
  const old = weekday ? c.weekly?.find((x) => x.weekday === weekday) : c.exceptions?.find((x) => x.date === date)
  const fallback = weekday ? c.windows : weekly(c, dayOf(date))
  const [mode, select] = useEditorState<string>('schedule-mode', old?.windows.length ? 'custom' : 'off')
  const [shifts, set] = useEditorState<Shift[]>('schedule-shifts', old?.windows.length ? old.windows : c.windows)
  const [reason, note] = useEditorState('schedule-reason', '')
  const rows = mode === 'off' ? [] : mode === 'default' ? fallback : shifts
  const sorted = rows.toSorted((a, b) => a.start.localeCompare(b.start))
  const bad =
    mode === 'custom' &&
    (shifts.length === 0 ||
      sorted.some(
        (row, i) => !cutoffPreview(row, c.cutoffBeforeEndMinutes) || (i > 0 && sorted[i - 1]!.end > row.start)
      ))
  const duplicate = !weekday && !existing && !!old
  const day = weekday ? weekdayNames[weekday] : dateLabel(date)
  const commit = () => {
    const next = { ...c }
    if (weekday)
      next.weekly = [
        ...(c.weekly ?? []).filter((w) => w.weekday !== weekday),
        ...(mode === 'default' ? [] : [{ weekday, windows: sorted }])
      ]
    else
      next.exceptions = [
        ...(c.exceptions ?? []).filter((w) => w.date !== date),
        ...(mode === 'default' ? [] : [{ date, windows: sorted }])
      ]
    ui.confirm.ask({
      title: 'Cập nhật lịch làm việc?',
      message: day + '\n' + span(old?.windows ?? fallback) + ' → ' + span(sorted) + '\nKhông đổi giờ của ca đang mở.',
      action: 'Lưu lịch',
      run: () => void ui.run(() => save(editCalendar(data, next, reason), ui.user), 'Đã lưu lịch làm việc.', close)
    })
  }
  return (
    <Drawer
      restored={restored}
      title={weekday ? 'Chỉnh lịch ' + day : 'Ngày nghỉ và mở bù'}
      close={close}
      busy={ui.busy}
      feedback={
        <Conflict
          ui={ui}
          close={close}
          draft={day + ' · ' + span(sorted)}
          current={({ schedule: { calendar } }) =>
            day +
            ' · ' +
            span(
              weekday
                ? weekly(calendar, weekday)
                : (calendar.exceptions?.find((row) => row.date === date)?.windows ?? weekly(calendar, dayOf(date)))
            )
          }
        />
      }
      footer={
        <button
          className={s.primary}
          disabled={conflict || bad || duplicate || (!weekday && !date) || !reason.trim() || ui.busy || ui.uncertain}
          onClick={commit}
        >
          Lưu lịch
        </button>
      }
    >
      <div className={s.form}>
        {restored && (
          <p role='status'>
            {conflict
              ? 'Lịch đã đổi. So sánh lịch hiện tại với nháp bên dưới và đóng để tải lại.'
              : 'Đã khôi phục nháp. Kiểm tra lại trước khi lưu.'}
          </p>
        )}
        {!weekday && (
          <label>
            Ngày áp dụng
            <LocalDateField type='date' value={date} readOnly={!!existing} onValue={(value) => setDate(value)} />
            {duplicate && <small role='alert'>Ngày đã có lịch riêng. Chọn Chỉnh trên dòng tương ứng.</small>}
          </label>
        )}
        <label>
          Áp dụng
          <select value={mode} onChange={(e) => select(e.target.value)}>
            <option value='off'>Nghỉ cả ngày</option>
            <option value='custom'>Mở ca riêng</option>
            {old && <option value='default'>Trở về lịch mặc định</option>}
          </select>
        </label>
        {mode === 'custom' &&
          c.windows.concat(shifts.filter((a) => !c.windows.some((w) => w.code === a.code))).map((w) => {
            const row = shifts.find((r) => r.code === w.code)
            return (
              <section key={w.code}>
                <label className={s.choice}>
                  <input
                    type='checkbox'
                    checked={!!row}
                    onChange={() => set(row ? shifts.filter((a) => a !== row) : [...shifts, w])}
                  />
                  Ca {shiftName(w.code)}
                </label>
                {row && (
                  <div className={s.pair}>
                    {(['start', 'end'] as const).map((key) => (
                      <label key={key}>
                        {key === 'start' ? 'Bắt đầu' : 'Kết thúc'}
                        <LocalDateField
                          type='time'
                          value={row[key]}
                          onValue={(value) => set(shifts.map((r) => (r === row ? { ...r, [key]: value } : r)))}
                        />
                      </label>
                    ))}
                  </div>
                )}
              </section>
            )
          })}
        {bad && (
          <small role='alert'>Chọn ít nhất một ca, không trùng giờ và dài hơn {c.cutoffBeforeEndMinutes} phút.</small>
        )}
        <p>
          {span(old?.windows ?? fallback)} → {span(sorted)}
        </p>
        <label>
          Lý do thay đổi lịch
          <input maxLength={255} required value={reason} onChange={(e) => note(e.target.value)} />
        </label>
      </div>
    </Drawer>
  )
}
