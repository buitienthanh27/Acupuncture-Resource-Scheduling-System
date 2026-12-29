import SearchSelect from '../../components/SearchSelect'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { clock, hour, localDay, waiting } from '../intake/desk'
import { management, usage } from '../resources/resources'
import base from '../resources/Resources.module.css'
import {
  alertDue,
  availability,
  bedName,
  modeName,
  person,
  stamp,
  titleOf,
  who,
  working,
  type Mode,
  type Patient
} from './dispatch'
import { Drawer, Note, Reason } from './Workspace'
import type { BoardUI } from './useBoard'
import { Manual, Recommendation, Roster } from './Assignments'
import { CapacityPanel } from './Capacity'
import { Care } from './Care'
import { forBed, usageOf } from './careState'
import { Correction, Notices, Overrun } from './ReviewCare'
import s from './Board.module.css'

type Props = { ui: BoardUI; feedback: ReactNode }
export function BoardPanels({ ui }: { ui: BoardUI }) {
  const v = person(ui.board, ui.selected)
  const feedback =
    ui.notice && !ui.stale && !ui.error ? (
      <Note>{ui.notice}</Note>
    ) : (
      (ui.stale || ui.error) && (
        <Note warn>
          {ui.error || 'Phương án không còn hiệu lực.'}
          {ui.stale && (
            <button disabled={ui.busy} onClick={ui.reload}>
              Tính lại phương án
            </button>
          )}
        </Note>
      )
    )
  const props = { ui, feedback }
  switch (ui.panel) {
    case 'recommend':
      return <Recommendation {...props} />
    case 'manual':
      return v && <Manual {...props} v={v} />
    case 'wait':
      return v && <Wait {...props} v={v} />
    case 'notices':
      return ui.access.lead && <Notices {...props} />
    case 'correct':
      return ui.access.lead && <Correction {...props} />
    case 'excess':
      return v && ui.access.lead && <Overrun {...props} v={v} />
    case 'replace':
      return <StationDetails {...props} />
    case 'bed': {
      const a = forBed(ui.board, ui.bed),
        use = a && usageOf(a, ui.bed)
      if (a?.steps && use && ui.access.lead)
        return <Care key={a.id + '/' + a.version + '/' + use.id} {...props} a={a} use={use} />
      return ui.board.beds.some((x) => x.id === ui.bed) && <StationDetails {...props} />
    }
    case 'staff':
      return (
        <Drawer
          title='Nhân viên trong ca'
          sub='Số phút bận trực tiếp trong phần còn lại của ca'
          close={() => ui.open()}
          feedback={feedback}
        >
          <Roster board={ui.board} />
          <Link to='/resources?tab=staff'>Mở quản lý nhân viên</Link>
        </Drawer>
      )
    case 'settings':
    case 'mode':
    case 'resume':
      return <Settings {...props} />
    case 'capacity':
    case 'profile':
      return ui.access.lead && <CapacityPanel {...props} />
  }
}
function Wait({ ui, v, feedback }: Props & { v: Patient }) {
  const [reason, change] = useState(''),
    [time, at] = useState('')
  const { board: b, now } = ui
  const until = Date.parse(localDay(now) + 'T' + time + ':00+07:00')
  const valid = until > now && until < b.shiftEnd
  return (
    <Drawer
      title='Đặt chờ có thời hạn'
      sub={titleOf(v)}
      close={() => ui.open()}
      feedback={feedback}
      busy={ui.busy}
      footer={
        <button
          className={base.primary}
          disabled={ui.busy || ui.stale || !valid || !reason.trim() || !ui.access.presence}
          onClick={() =>
            void ui.send({
              path: 'visits/' + v.id + '/wait',
              data: { ...stamp(b), reviewAt: until, expectedVersion: v.version },
              reason,
              message: 'Đã đặt mốc xét lại lúc ' + time + ' cho ' + v.code
            })
          }
        >
          Xác nhận đặt chờ
        </button>
      }
    >
      <Note warn={alertDue(b, v, now)}>
        Vào hàng lúc {clock(v.queued)} · Chờ {waiting(v.queued, now)} · Đã bị vượt {v.bypasses} lượt
      </Note>
      <label>
        Giờ xét lại trong ca
        <input type='time' value={time} onChange={(e) => at(e.target.value)} />
      </label>
      <div className={s.row}>
        {[5, 10, 15].map((n) => (
          <button key={n} disabled={now + n * 60000 >= b.shiftEnd} onClick={() => at(hour(now + n * 60000))}>
            Sau {n} phút
          </button>
        ))}
      </div>
      {time && !valid && (
        <Note warn>
          Chọn giờ sau {clock(now)} và trước {hour(b.shiftEnd)}.
        </Note>
      )}
      <Reason value={reason} change={change} label='Lý do đặt chờ' />
      <p>Giữ nguyên tuổi hàng chờ, lượt vượt và cảnh báo. Không giữ tài nguyên hoặc tự cấp quyền vượt lượt.</p>
    </Drawer>
  )
}
function Settings({ ui, feedback }: Props) {
  const { board: b, busy, stale, open } = ui
  const [reason, change] = useState(''),
    [checked, check] = useState(false)
  const [prefs, set] = useState(b.preferences)
  const resume = ui.panel === 'resume',
    mode = ui.panel === 'mode'
  const next: Mode = b.mode === 'AUTO_ASSIGN' ? 'RECOMMEND_ONLY' : 'AUTO_ASSIGN'
  const label = resume ? 'Tiếp tục tự động' : mode ? 'Chuyển sang ' + modeName(next) : 'Lưu tùy chỉnh'
  const valid = resume
    ? checked && b.mode === 'AUTO_ASSIGN' && b.autoResumeRequired
    : mode ||
      (ui.access.manage &&
        JSON.stringify(prefs) !== JSON.stringify(b.preferences) &&
        [prefs.waitAlertMinutes, prefs.waitAlertBypasses].every((x) => Number.isSafeInteger(x) && x > 0))
  return (
    <Drawer
      title={resume ? 'Kiểm tra sau sự cố' : mode ? 'Xác nhận đổi chế độ' : 'Tùy chỉnh điều phối'}
      sub={'Hiện tại · ' + modeName(b.mode) + ' · Cấu hình ' + b.configVersion}
      close={() => open()}
      feedback={feedback}
      busy={busy}
      footer={
        (resume || mode || ui.access.manage) && (
          <button
            disabled={busy || stale || !reason.trim() || !valid}
            className={base.primary}
            onClick={() =>
              void ui.send({
                path: 'dispatch/' + (resume ? 'resume-auto' : mode ? 'mode' : 'preferences'),
                ...(resume ? {} : { method: 'PATCH' as const }),
                data: resume ? stamp(b) : mode ? { ...stamp(b), mode: next } : prefs,
                reason,
                message: resume
                  ? 'Đã mở lại việc xét tự động'
                  : mode
                    ? 'Đã chuyển sang ' + modeName(next)
                    : 'Đã cập nhật ưu tiên và cảnh báo'
              })
            }
          >
            {label}
          </button>
        )
      }
    >
      {b.autoResumeRequired && <Note warn>Việc gán tự động vẫn tạm dừng cho đến khi có xác nhận riêng.</Note>}
      {resume ? (
        <>
          <p>Kiểm tra tình trạng thực tế của các giường và phân công đang giữ.</p>
          {b.active.length === 0 && <p>Không có phiên điều trị đang giữ giường.</p>}
          {b.active.map((a) => (
            <p key={a.id}>
              {bedName(b, a.bed)} · {person(b, a.visit)?.code} · {who(b, a.primary)} · {hour(a.start)}
            </p>
          ))}
          {b.mode === 'AUTO_ASSIGN' ? (
            <label className={s.check}>
              <input type='checkbox' checked={checked} onChange={(e) => check(e.target.checked)} />
              Tôi đã đối chiếu các giữ chỗ và nguồn lực thực tế.
            </label>
          ) : (
            <button onClick={() => open('mode')}>Chuyển sang Tự động trước khi xác nhận</button>
          )}
        </>
      ) : mode ? (
        <>
          <h3>
            {modeName(b.mode)} → {modeName(next)}
          </h3>
          <Note warn={next === 'AUTO_ASSIGN'}>
            {next === 'AUTO_ASSIGN'
              ? 'Hệ thống có thể giữ chỗ khi đủ điều kiện, kể cả lúc đăng xuất hoặc tạm ngừng nhận mới. Không tự bắt đầu điều trị.'
              : 'Mỗi phương án mới cần được duyệt. Không tự hủy các giữ chỗ đã ghi.'}
          </Note>
          <p>
            {b.employees.filter(working).length} nhân viên đi làm · {b.active.length} phiên đang giữ giường.
          </p>
        </>
      ) : (
        <>
          <div className={s.between}>
            <strong>Chế độ phân công</strong>
            <button onClick={() => open('mode')}>Chuyển sang {modeName(next)}</button>
          </div>
          {ui.access.manage && (
            <>
              <h3>Ưu tiên khi các lịch tương đương</h3>
              {(['CONTINUITY', 'BALANCE_LOAD'] as const).map((key) => (
                <label key={key} className={s.check}>
                  <input
                    type='radio'
                    name='tie'
                    checked={prefs.tieBreakMode === key}
                    onChange={() => set({ ...prefs, tieBreakMode: key })}
                  />
                  {key === 'CONTINUITY' ? 'Ưu tiên người từng phục vụ' : 'Cân bằng thời gian bận'}
                </label>
              ))}
              <p>Áp dụng sau khi kiểm lịch trống, kỹ năng, thứ tự chờ, số lượt kịp ca và thời gian chờ.</p>
              <div className={s.pair}>
                <label>
                  Số lượt bị vượt
                  <input
                    type='number'
                    min={1}
                    value={prefs.waitAlertBypasses || ''}
                    onChange={(e) => set({ ...prefs, waitAlertBypasses: Number(e.target.value) })}
                  />
                </label>
                <label>
                  Số phút chờ
                  <input
                    type='number'
                    min={1}
                    value={prefs.waitAlertMinutes || ''}
                    onChange={(e) => set({ ...prefs, waitAlertMinutes: Number(e.target.value) })}
                  />
                </label>
              </div>
            </>
          )}
        </>
      )}
      {(mode || resume || ui.access.manage) && <Reason value={reason} change={change} />}
    </Drawer>
  )
}
function StationDetails({ ui, feedback }: Props) {
  const { board: b } = ui
  const bed = b.beds.find((x) => x.id === ui.bed)!
  const a = b.active.find((x) => x.bed === bed.id)
  const v = a ? person(b, a.visit) : b.visits.find((x) => x.examDesk === bed.id && x.state === 'IN_INITIAL_EXAM')
  const [reason, change] = useState(''),
    [verified, verify] = useState(false)
  const absent = b.employees.filter((e) => a?.employees.includes(e.id) && !working(e))
  const [departed, pick] = useState(absent[0]?.id ?? '')
  const permitted =
    a &&
    v &&
    a.source === 'AUTO_ASSIGN' &&
    a.status === 'RESERVED' &&
    !a.contact &&
    b.mode === 'AUTO_ASSIGN' &&
    !b.autoResumeRequired &&
    ui.access.lead &&
    departed
  return (
    <Drawer
      title={bed.code + ' · ' + bed.name}
      sub={bed.admin === 'ACTIVE' ? usage[bed.state] : management[bed.admin]}
      feedback={feedback}
      close={() => ui.open()}
      busy={ui.busy}
      footer={
        permitted && (
          <button
            className={base.primary}
            disabled={!verified || !reason.trim() || ui.stale || ui.busy}
            onClick={() =>
              void ui.send({
                path: 'dispatch/recheck-staff',
                reason,
                data: {
                  ...stamp(b),
                  visit: a.visit,
                  session: a.id,
                  version: a.version,
                  departed,
                  verifiedUnused: verified
                },
                message: 'Đã thay ' + who(b, departed) + ' tại ' + bed.code + ' · ' + v.code + ' bằng'
              })
            }
          >
            Xác minh và tìm người thay
          </button>
        )
      }
    >
      {v && <h3>{titleOf(v)}</h3>}
      {a?.review && (
        <Note warn>Đã quá giờ dự kiến. Giữ nguyên việc đang làm và kiểm tra lại lịch các bước tiếp theo.</Note>
      )}
      {a && (
        <>
          <p>Phụ trách · {who(b, a.primary)}</p>
          <p>
            Kế hoạch {hour(a.start)} – {hour(a.finish)}
          </p>
        </>
      )}
      {b.machines
        .filter((m) => m.location === bed.id)
        .map((m) => (
          <p key={m.id}>
            {m.code} · {m.name} · {management[m.admin]}
          </p>
        ))}
      {permitted ? (
        <>
          <Note warn>Chỉ thay nhân viên nghỉ khi có người phù hợp cùng giờ. Giữ nguyên phiên, giường và chỉ định.</Note>
          <label>
            Nhân viên nghỉ
            <SearchSelect
              value={departed}
              onChange={(e) => {
                pick(e.target.value)
                verify(false)
              }}
            >
              {absent.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} · {availability(e)}
                </option>
              ))}
            </SearchSelect>
          </label>
          <label className={s.check}>
            <input type='checkbox' checked={verified} onChange={(e) => verify(e.target.checked)} />
            Tôi đã kiểm tra thực tế và xác nhận {v.code} chưa sử dụng {bed.code}.
          </label>
          <Reason value={reason} change={change} label='Lý do thay nhân viên' />
        </>
      ) : (
        a && (
          <Note warn={!!absent.length}>
            Giữ nguyên phân công.{' '}
            {a.contact || a.status !== 'RESERVED'
              ? 'Đã tiếp xúc hoặc đang thực hiện. Cần xử lý tại phòng.'
              : absent.length
                ? 'Chưa đủ điều kiện thay người tự động. Báo điều phối viên.'
                : 'Chưa ghi nhận nhân viên nghỉ cần thay.'}
          </Note>
        )
      )}
      <Link to='/resources'>Xem nguồn lực</Link>
    </Drawer>
  )
}
