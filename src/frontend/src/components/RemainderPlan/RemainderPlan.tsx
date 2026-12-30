import LoadingSkeleton from '../../components/LoadingSkeleton'
import { duration, useClock } from '../../hooks/useClock'
import { useState } from 'react'
import { useConfirmation } from '../../hooks/useConfirmation'
import useClinicalRead from '../../hooks/useClinicalRead'
import { can, label, time, type Board, type BoardVisit, type Control, type Detail } from '../../features/clinical/types'
import { Action } from '../../features/clinical/Workspace'
import s from './RemainderPlan.module.css'

const waiting: Record<string, string> = {
  WAIT_REVIEW: 'Cần kiểm tra lại điều kiện điều trị.',
  WAIT_CURRENT: 'Chờ hoàn tất công đoạn đang làm.',
  WAIT_WINDOW: 'Ngoài ca điều trị.',
  WAIT_RESOURCES: 'Chưa đủ nguồn lực để phân lại.',
  WAIT_CLEANER: 'Chờ nhân viên có thể vệ sinh giường cũ.',
  WAIT_MACHINE: 'Chờ giường có máy phù hợp.'
}

type Props = { viewer: string; board: Board; visit: BoardVisit; patient: string; control: Control; blocked?: boolean }
export default function RemainderPlan({ viewer, board, visit, patient, control, blocked }: Props) {
  const read = useClinicalRead<Detail>({ id: viewer, position: board.position }, 'flow/' + visit.visitId, board, 0)
  const data = read?.data
  const result = data?.remainder
  const { plan, from, proposal, cleaner } = result ?? {}
  const [reason, note] = useState('')
  const held = result?.transfer
  const now = useClock(held?.now ?? board.now)
  const moving = !!held?.startedAt
  const expired = held && !moving && now >= held.expiresAt
  const { ask, modal } = useConfirmation(
    control.busy || !!blocked || !!read?.refreshing,
    [
      visit.visitId,
      visit.sessionVersion,
      board.configVersion,
      board.epoch,
      proposal,
      expired,
      can(board, 'ALLOCATE')
    ].join('/')
  )
  const current =
    data &&
    data.visitId === visit.visitId &&
    data.epoch === board.epoch &&
    data.configVersion === board.configVersion &&
    data.sessionVersion === visit.sessionVersion &&
    data.visitVersion === visit.version
  const bed = (id?: string) => board.beds.find((b) => b.id === id)?.code
  const name = (id: string) => board.staff.find((p) => p.id === id)?.name
  const move = plan?.bed !== from
  const where = move ? bed(from) + ' → ' + bed(plan?.bed) : 'Giữ giường ' + bed(from)
  const ready =
    current &&
    plan &&
    proposal &&
    from === visit.bed &&
    bed(from) &&
    bed(plan.bed) &&
    (!move || (cleaner && name(cleaner)))
  return (
    <section className={s.panel}>
      <header>
        <strong>Phần điều trị còn lại</strong>
        <button disabled={control.busy || !!read?.refreshing} onClick={control.refresh}>
          Tính lại
        </button>
      </header>
      {!read ? (
        <LoadingSkeleton variant='compact' label='Đang tính phương án…' />
      ) : !current || !result ? (
        <p role='alert'>{read.error ?? 'Lượt đã thay đổi. Hãy tính lại.'}</p>
      ) : result.status !== 'READY' ? (
        <p role='status'>{waiting[result.status] ?? 'Cần kiểm tra lại phương án.'}</p>
      ) : ready ? (
        <>
          <strong>
            {moving ? 'Đang chuyển' : expired ? 'Đã hết hạn' : held ? 'Đã giữ chỗ' : 'Đề xuất'} · {where}
          </strong>
          {move &&
            (moving ? (
              <p>Chờ đối chiếu. Giường, máy và nhân viên vẫn được giữ.</p>
            ) : expired ? (
              <p role='status'>Đã trả chỗ. Tính lại trước khi chuyển.</p>
            ) : held ? (
              <p>
                Bắt đầu chuyển trong <strong className={s.timer}>{duration(held.expiresAt - now)}</strong>
              </p>
            ) : result.holdMinutes ? (
              <p>Giữ giường, máy và nhân viên trong {result.holdMinutes} phút.</p>
            ) : (
              <p role='status'>Chưa đặt thời hạn giữ chỗ. Vào Hệ thống → Cấu hình nghiệp vụ → Chính sách vận hành.</p>
            ))}
          {plan.parts.map((part, i) => (
            <div key={i} className={s.phase}>
              <span>
                {visit.itemNames[part.item]} · {label[part.kind] ?? part.kind}
                <small>
                  {[name(part.employee), board.machines.find((m) => m.id === part.equipment)?.code]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              </span>
              <time>
                {time(part.start)} – {time(part.end)}
              </time>
            </div>
          ))}
          {move && cleaner && (
            <p>
              Vệ sinh {bed(from)} · {name(cleaner)}
            </p>
          )}
          {can(board, 'ALLOCATE') && !expired && (!move || held || result.holdMinutes) && (
            <>
              {!held && (
                <label>
                  Lý do phân lại
                  <textarea value={reason} maxLength={500} rows={2} onChange={(e) => note(e.target.value)} />
                </label>
              )}
              <Action
                busy={control.busy}
                disabled={(!held && !reason.trim()) || blocked || read.refreshing}
                onClick={() => {
                  const operation = !move || moving ? undefined : held ? 'BEGIN' : 'HOLD'
                  const command = {
                    action: 'ASSIGN_REMAINDER',
                    visitId: visit.visitId,
                    sessionVersion: data.sessionVersion,
                    proposal,
                    targetBedId: plan.bed,
                    transferred: moving,
                    operation,
                    reason: held?.reason ?? reason.trim()
                  }
                  if (operation === 'HOLD') {
                    void control.send(data, command, 'Đã giữ chỗ chuyển giường.')
                    return
                  }
                  ask({
                    title: moving
                      ? 'Đã chuyển người bệnh sang ' + bed(plan.bed) + '?'
                      : held
                        ? 'Bắt đầu chuyển giường?'
                        : 'Phân tiếp tại ' + bed(from) + '?',
                    message: patient + ' · ' + where,
                    details: (
                      <>
                        <p>{command.reason}</p>
                        <p>
                          {moving
                            ? 'Giường ' + bed(from) + ' sẽ chuyển sang vệ sinh.'
                            : held
                              ? 'Chỉ trả chỗ sau khi đối chiếu vị trí người bệnh.'
                              : 'Giữ nguyên giường và buổi đang thực hiện.'}
                        </p>
                      </>
                    ),
                    action: moving ? 'Đã chuyển · Phân tiếp' : held ? 'Bắt đầu chuyển' : 'Xác nhận phân tiếp',
                    run: () =>
                      void control.send(
                        data,
                        command,
                        operation
                          ? 'Đã bắt đầu chuyển. Đối chiếu khi đến nơi.'
                          : 'Đã phân phần còn lại tại ' + bed(plan.bed) + '.'
                      )
                  })
                }}
              >
                {moving
                  ? 'Xác nhận đã đến ' + bed(plan.bed)
                  : held
                    ? 'Bắt đầu chuyển'
                    : move
                      ? 'Giữ chỗ chuyển giường'
                      : 'Phân tiếp tại giường'}
              </Action>
              {held && (
                <button
                  disabled={control.busy || blocked || read.refreshing}
                  onClick={() =>
                    ask({
                      title: moving ? 'Người bệnh vẫn ở ' + bed(from) + '?' : 'Hủy giữ chỗ?',
                      message:
                        patient +
                        ' · Trả giường ' +
                        bed(plan.bed) +
                        ', máy và nhân viên. Giữ nguyên ' +
                        bed(from) +
                        '.',
                      action: moving ? 'Đã đối chiếu · Trả chỗ' : 'Hủy giữ chỗ',
                      run: () =>
                        void control.send(
                          data,
                          {
                            action: 'ASSIGN_REMAINDER',
                            visitId: visit.visitId,
                            sessionVersion: data.sessionVersion,
                            proposal,
                            targetBedId: plan.bed,
                            transferred: false,
                            operation: moving ? 'RECONCILE' : 'CANCEL',
                            reason: held.reason
                          },
                          'Đã trả chỗ chuyển giường.'
                        )
                    })
                  }
                >
                  {moving ? 'Vẫn ở ' + bed(from) : 'Hủy giữ chỗ'}
                </button>
              )}
            </>
          )}
        </>
      ) : (
        <p role='alert'>Kiểm tra lại giường và nhân viên.</p>
      )}
      {modal}
    </section>
  )
}
