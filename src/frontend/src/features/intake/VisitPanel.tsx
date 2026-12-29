import SearchSelect from '../../components/SearchSelect'
import type { Ask } from '../Confirmation'
import { useState } from 'react'
import { Summary } from '../resources/Panel'
import b from '../resources/Resources.module.css'
import { clock, date, hour, rights, states, waiting, type Visit } from './desk'
import { OrderPanel } from './OrderPanel'
import { ReviewPanel } from './ReviewPanel'
import { Reason, Commit, type Props } from './Controls'
import s from './Intake.module.css'

export function VisitPanel({ ui, data, user, visit: v, ask }: Props & { visit: Visit; ask: Ask }) {
  const [reason, set] = useState(''),
    [result, record] = useState('')
  const [deskId, desk] = useState(''),
    [examinerId, examiner] = useState('')
  const [mode, change] = useState('')
  const role = rights(user.roles),
    same = v.windowKey === data.window?.key && ui.now < data.window.end
  const patientId = v.patientId,
    target = { patientId, version: v.version, courseVersion: v.courseVersion, courseId: v.courseId }
  const visit = 'visits/' + v.id + '/',
    exam = 'initial-exams/' + v.examId + '/'
  const notUsed = v.state !== 'ALLOCATED' && v.state !== 'IN_TREATMENT' && v.state !== 'IN_INITIAL_EXAM'
  const release =
    role.presence && v.state === 'ALLOCATED' && !!v.reservedSessionId && !!v.bedId && !!v.bedCode && v.used === false
  const [unused, verify] = useState(false)
  const options: Record<string, string> = {}
  if (release) {
    if (same) options.absent = 'Tạm vắng và trả giường'
    options.defer = 'Trả giường và hẹn lại'
    options.leave = 'Trả giường và rời hàng'
  }
  if (role.clinical && same && ['QUEUED_FOR_BED', 'ALLOCATED', 'IN_TREATMENT'].includes(v.state))
    options.review = 'Rà soát chỉ định'
  if (role.clinical && v.state === 'WAITING_INITIAL_EXAM' && same) options.start = 'Bắt đầu khám'
  if (role.clinical && v.state === 'IN_INITIAL_EXAM') options.finish = 'Kết thúc khám'
  if (role.clinical && same && v.state === 'IN_INITIAL_EXAM') options.order = 'Kết thúc khám và lập chỉ định'
  if (role.clinical && same && ['PENDING_EXTERNAL', 'PENDING_ORDER_DETAILS'].includes(v.state)) {
    options.order = v.state === 'PENDING_EXTERNAL' ? 'Xác minh y lệnh ngoài' : 'Bổ sung chỉ định'
  }
  if (role.clinical && v.state === 'PENDING_EXTERNAL' && same) options.require = 'Chuyển sang khám đầu'
  if (role.presence && v.state === 'QUEUED_FOR_BED' && same) options.absent = 'Xác nhận tạm vắng'
  if (role.presence && v.state === 'TEMPORARILY_ABSENT' && same) options.back = 'Xác nhận đã trở lại'
  const over = v.total !== null && v.completed >= v.total
  if (over && same && role.lead && !v.acknowledged && notUsed && v.state !== 'TEMPORARILY_ABSENT')
    options.ack = 'Xác nhận vượt cho lượt này'
  if (role.write && notUsed) {
    options.defer = 'Hẹn lại ca khác'
    options.leave = 'Rời hàng chờ'
  }
  const taken = (id: string) =>
    data.holds.some(
      (h) =>
        h.id === id && (!v.examId || v.examId !== h.plannedExamId) && h.start <= ui.now && (!h.end || h.end > ui.now)
    )
  const label = mode ? options[mode] : undefined
  function submit() {
    if (!label) return
    const send = (path: string, fields: object, message: string) =>
      void ui.send({ path, data: fields, reason: reason.trim() || label!, message: v.internalCode + ' · ' + message })
    if (release) {
      if (!unused || !reason.trim()) return
      return send(
        visit + 'release-unused',
        {
          ...target,
          unused,
          sessionId: v.reservedSessionId,
          bedId: v.bedId,
          action: mode === 'absent' ? 'ABSENT' : mode === 'defer' ? 'DEFER' : 'CANCEL'
        },
        'Đã trả giường chưa sử dụng'
      )
    }
    if (mode === 'start')
      return send(exam + 'start', { ...target, visitId: v.id, examinerId, examDeskId: deskId }, 'Đang khám')
    if (mode === 'finish')
      return send(exam + 'complete', { ...target, visitId: v.id, result }, 'Đã khám, chờ bổ sung chỉ định')
    if (mode === 'require')
      return send(visit + 'verify-external-order', { ...target, decision: 'REQUIRE_EXAM' }, 'Chờ khám đầu')
    if (mode === 'ack')
      return send(
        visit + 'ack-course-overrun',
        { ...target, completed: v.completed, total: v.total },
        'Đã xác nhận vượt cho lượt này'
      )
    if (mode === 'absent' || mode === 'back')
      return send(
        visit + (mode === 'absent' ? 'temporary-absence' : 'return'),
        { ...target, confirmed: true },
        mode === 'absent' ? 'Tạm vắng' : 'Đã trở lại hàng chờ'
      )
    if (mode === 'defer' || mode === 'leave')
      send(
        visit + 'cancel-waiting',
        { patientId, version: v.version, confirmed: true, action: mode === 'defer' ? 'DEFER' : 'CANCEL' },
        mode === 'defer' ? 'Đã hẹn lại, chưa tạo lượt mới' : 'Đã rời hàng chờ'
      )
  }
  if (mode === 'review' && options.review)
    return <ReviewPanel ui={ui} data={data} user={user} visit={v} back={() => change('')} />
  if (mode === 'order' && options.order)
    return <OrderPanel ui={ui} data={data} user={user} visit={v} back={() => change('')} />
  return (
    <section>
      <div className={s.identity}>
        <span>
          {v.internalCode} · {v.birthYear ?? 'Chưa có năm sinh'}
        </span>
        <h2>{v.displayName}</h2>
        <p>
          {date(v.arrivedAt)} · Có mặt lúc {clock(v.arrivedAt)}
        </p>
      </div>
      <Summary
        rows={[
          ['Trạng thái', states[v.state]],
          ['Mốc chờ', hour(v.queuedAt ?? v.arrivedAt)],
          ['Đã bị vượt', v.bypassCount + ' lượt'],
          ['Đã tính', v.total ? v.completed + '/' + v.total + ' buổi' : 'Chưa xác định']
        ]}
      />
      {!same && <p className={b.warning}>Lượt thuộc ca khác. Kiểm tra việc thực tế trước khi xử lý.</p>}
      {v.state === 'IN_INITIAL_EXAM' && v.started && v.due && (
        <>
          <Summary
            rows={[
              ['Bàn khám', data.desks.find((d) => d.id === v.examDeskId)?.code],
              ['Người khám', data.examiners.find((e) => e.id === v.examinerId)?.name ?? 'Đang đối chiếu'],
              ['Bắt đầu lúc', clock(v.started)],
              ['Kết thúc dự kiến', clock(v.due)]
            ]}
          />
          {ui.now >= v.due && (
            <p className={b.warning}>Đã quá dự kiến {waiting(v.due, ui.now)}. Bàn và người khám vẫn đang bận.</p>
          )}
        </>
      )}
      {v.state === 'PENDING_EXTERNAL' && <p className={s.info}>Y lệnh đang chờ xác minh. Chưa giữ bàn hoặc giường.</p>}
      {v.state === 'PENDING_ORDER_DETAILS' && (
        <p className={s.info}>Chờ chuyên môn bổ sung chỉ định trước khi vào hàng chờ giường.</p>
      )}
      {!release && (v.state === 'ALLOCATED' || v.state === 'IN_TREATMENT') && (
        <p className={b.warning}>Cần xác minh việc sử dụng giường tại khu điều trị. Không thể trả giường tại quầy.</p>
      )}
      {over && (
        <p className={b.warning}>
          Buổi dự kiến {v.completed + 1}/{v.total} · Vượt {v.completed + 1 - v.total!} buổi.
          {v.acknowledged ? ' Đã xác nhận cho lượt này.' : ' Chờ xác nhận riêng cho lượt này.'}
        </p>
      )}
      {!!Object.keys(options).length && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (label && (release || mode === 'defer' || mode === 'leave'))
              ask({
                title: label + '?',
                message:
                  v.internalCode +
                  ' · ' +
                  v.displayName +
                  (release ? ' · ' + v.bedCode : '') +
                  '. ' +
                  (mode === 'absent'
                    ? 'Giữ thứ tự chờ trước khi tạm vắng.'
                    : 'Đóng lượt chờ, giữ lịch sử và không cộng buổi điều trị.'),
                danger: true,
                action: 'Xác nhận thao tác',
                run: submit
              })
            else submit()
          }}
        >
          <div className={s.pair}>
            {Object.entries(options).map(([k, text]) => (
              <button
                key={k}
                type='button'
                aria-pressed={mode === k}
                onClick={() => {
                  change(k)
                  set('')
                  verify(false)
                }}
              >
                {text}
              </button>
            ))}
          </div>
          {mode === 'start' && (
            <>
              <label className={b.field}>
                Bàn khám
                <SearchSelect required value={deskId} onChange={(e) => desk(e.target.value)}>
                  <option value=''>Chọn bàn</option>
                  {data.desks.map((d) => (
                    <option key={d.id} value={d.id} disabled={!d.available || taken(d.id)}>
                      {d.code} · {d.name}
                      {!d.available || taken(d.id) ? ' · Chưa trống' : ''}
                    </option>
                  ))}
                </SearchSelect>
              </label>
              <label className={b.field}>
                Người trực tiếp khám
                <SearchSelect required value={examinerId} onChange={(e) => examiner(e.target.value)}>
                  <option value=''>Chọn người khám</option>
                  {data.examiners.map((p) => (
                    <option key={p.id} value={p.id} disabled={!p.available || taken(p.id)}>
                      {p.code} · {p.name}
                      {!p.available ? ' · Không trực' : taken(p.id) ? ' · Đang bận' : ''}
                    </option>
                  ))}
                </SearchSelect>
              </label>
              <p>
                {data.examMinutes
                  ? 'Thời lượng dự kiến ' + data.examMinutes + ' phút.'
                  : 'Chưa có chính sách khám được duyệt.'}
              </p>
            </>
          )}
          {mode === 'finish' && (
            <>
              <label className={b.field}>
                Kết quả khám
                <textarea required maxLength={1500} rows={4} value={result} onChange={(e) => record(e.target.value)} />
              </label>
              <p className={s.info}>
                Lưu kết quả và chuyển sang chờ bổ sung chỉ định. Bàn và người khám được trả sau thời gian đệm.
              </p>
            </>
          )}
          {mode === 'defer' && (
            <p className={s.info}>
              Đóng lượt chờ, giữ lịch sử và không cộng buổi. Chỉ nhận lại khi người bệnh trở lại trong ca mới.
            </p>
          )}
          {mode === 'leave' && <p className={s.info}>Đóng lượt chờ mà không cộng buổi điều trị.</p>}
          {(mode === 'absent' || mode === 'back') && (
            <p className={s.info}>Giữ mốc chờ và số lần bị vượt. Không thu hồi giường của người khác.</p>
          )}
          {mode === 'ack' && (
            <p className={s.info}>Xác nhận này không tăng tổng đã duyệt và không thay thế điều kiện chuyên môn.</p>
          )}
          {release && label && (
            <label className={s.tick}>
              <input type='checkbox' required checked={unused} onChange={(e) => verify(e.target.checked)} />
              Đã kiểm tra tại chỗ, bệnh nhân chưa sử dụng giường {v.bedCode}
            </label>
          )}
          {label && mode !== 'start' && mode !== 'finish' && <Reason value={reason} set={set} />}
          {label && (
            <Commit
              ui={ui}
              disabled={
                release
                  ? !unused || !reason.trim()
                  : mode === 'start'
                    ? !data.examMinutes || !deskId || !examinerId
                    : mode === 'finish'
                      ? !result.trim()
                      : !reason.trim()
              }
            >
              {mode === 'start'
                ? 'Xác nhận bắt đầu'
                : mode === 'finish'
                  ? 'Lưu kết quả và kết thúc'
                  : 'Xác nhận · ' + label}
            </Commit>
          )}
        </form>
      )}
    </section>
  )
}
