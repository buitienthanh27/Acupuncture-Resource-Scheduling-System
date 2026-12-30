import LoadingSkeleton from '../../components/LoadingSkeleton'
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
  const { ask, modal } = useConfirmation(
    control.busy || !!blocked || !!read?.refreshing,
    [visit.visitId, visit.sessionVersion, board.configVersion, board.epoch, proposal, can(board, 'ALLOCATE')].join('/')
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
          <strong>Đề xuất · {where}</strong>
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
          {can(board, 'ALLOCATE') && (
            <>
              <label>
                Lý do phân lại
                <textarea value={reason} maxLength={500} rows={2} onChange={(e) => note(e.target.value)} />
              </label>
              <Action
                busy={control.busy}
                disabled={!reason.trim() || blocked || read.refreshing}
                onClick={() =>
                  ask({
                    title: move
                      ? 'Đã chuyển người bệnh sang ' + bed(plan.bed) + '?'
                      : 'Phân tiếp tại ' + bed(from) + '?',
                    message: patient + ' · ' + where,
                    details: (
                      <>
                        <p>{reason.trim()}</p>
                        <p>
                          {move
                            ? 'Chỉ xác nhận sau khi chuyển thực tế. Giường ' + bed(from) + ' sẽ chuyển sang vệ sinh.'
                            : 'Giữ nguyên giường và buổi đang thực hiện.'}
                        </p>
                      </>
                    ),
                    action: move ? 'Đã chuyển · Phân tiếp' : 'Xác nhận phân tiếp',
                    run: () =>
                      void control.send(
                        data,
                        {
                          action: 'ASSIGN_REMAINDER',
                          visitId: visit.visitId,
                          sessionVersion: data.sessionVersion,
                          proposal,
                          targetBedId: plan.bed,
                          transferred: move,
                          reason: reason.trim()
                        },
                        'Đã phân phần còn lại tại ' + bed(plan.bed) + '.'
                      )
                  })
                }
              >
                {move ? 'Xác nhận chuyển giường' : 'Phân tiếp tại giường'}
              </Action>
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
