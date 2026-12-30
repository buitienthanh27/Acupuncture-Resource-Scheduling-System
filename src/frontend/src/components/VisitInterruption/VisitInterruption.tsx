import { useState, type ReactNode } from 'react'
import { useConfirmation } from '../../hooks/useConfirmation'
import { Action } from '../../features/clinical/Workspace'
import { can, type Board, type BoardVisit, type Control } from '../../features/clinical/types'
import s from '../../features/clinical/Clinical.module.css'
import w from '../../features/clinical/Work.module.css'

type Props = { data: Board; visit: BoardVisit; control: Control; patient: string; children?: ReactNode }
type Decision = 'PRESERVE' | 'COUNT'

export default function VisitInterruption({ data, visit, control, patient, children }: Props) {
  const [edit, open] = useState(false)
  const [decision, setDecision] = useState<Decision | ''>('')
  const [reason, note] = useState('')
  const [recheck, requireRecheck] = useState(false)
  const [version, rememberVersion] = useState<number | null>(null)
  const { ask, modal } = useConfirmation(
    control.busy,
    [visit.visitId, visit.sessionVersion, data.configVersion].join(':')
  )
  const history = children && (
    <details className={w.history}>
      <summary>Chi tiết thực hiện</summary>
      {children}
    </details>
  )
  const beforeStart = visit.sessionStatus === 'RESERVED' && visit.reservedContact === true
  const outcome = visit.treatmentOutcome
  if (visit.sessionStatus === 'AWAITING_CLEANUP' && outcome?.startsWith('INTERRUPTED')) {
    return (
      <>
        <p className={s.info} role='status'>
          {outcome === 'INTERRUPTED_COUNTED'
            ? 'Đã dừng lượt. Sẽ cộng một buổi sau khi xác nhận sạch.'
            : visit.hasStarted === false
              ? 'Đã dừng trước khi điều trị. Không tính buổi hoặc suất ngày.'
              : 'Đã bảo lưu. Giữ phần đã hoàn tất, không cộng buổi và vẫn tính suất ngày.'}{' '}
          Giường chưa sẵn sàng.
        </p>
        {history}
      </>
    )
  }
  if (
    visit.transferState ||
    !data.mayInterrupt ||
    !can(data, 'INTERRUPT') ||
    (!beforeStart && (visit.sessionStatus !== 'IN_PROGRESS' || !visit.phases.some((step) => step.actualStart !== null)))
  )
    return children

  const changed = recheck || version !== visit.sessionVersion
  const consequence = beforeStart
    ? 'Đã dùng giường, chưa điều trị. Không tính buổi hoặc suất ngày.'
    : decision === 'COUNT'
      ? 'Sẽ cộng một buổi sau khi xác nhận sạch.'
      : 'Bảo lưu, không cộng buổi. Lượt vẫn tính một suất điều trị trong ngày.'
  return (
    <>
      <section className={edit ? w.issue : w.interrupt} aria-label='Dừng lượt đang điều trị'>
        {edit ? (
          <fieldset disabled={control.busy} className={s.fields}>
            <legend>Dừng cả lượt</legend>
            {!beforeStart && (
              <fieldset className={w.decisions}>
                <legend>Cách tính buổi</legend>
                <label>
                  <input
                    type='radio'
                    name='countSession'
                    checked={decision === 'PRESERVE'}
                    onChange={() => setDecision('PRESERVE')}
                  />
                  Bảo lưu, không cộng buổi
                </label>
                <label>
                  <input
                    type='radio'
                    name='countSession'
                    checked={decision === 'COUNT'}
                    onChange={() => setDecision('COUNT')}
                  />
                  Tính một buổi sau vệ sinh
                </label>
              </fieldset>
            )}
            <label>
              Lý do dừng
              <textarea rows={2} maxLength={300} value={reason} onChange={(e) => note(e.target.value)} />
            </label>
            {changed ? (
              <div role='alert'>
                Cần đối chiếu trạng thái lượt trước khi gửi lại.
                <button
                  onClick={() => {
                    control.refresh()
                    rememberVersion(visit.sessionVersion)
                    requireRecheck(false)
                  }}
                >
                  Đọc lại trạng thái lượt
                </button>
              </div>
            ) : (
              <p>{beforeStart || decision ? consequence : 'Các công đoạn chưa làm sẽ bị hủy.'}</p>
            )}
            <div className={s.line}>
              <button
                onClick={() => {
                  open(false)
                  note('')
                  setDecision('')
                }}
              >
                Hủy
              </button>
              <Action
                className={w.stop}
                busy={control.busy}
                disabled={changed || (!beforeStart && !decision) || !reason.trim()}
                onClick={() =>
                  ask({
                    title: 'Dừng toàn bộ lượt điều trị?',
                    message:
                      patient +
                      '. ' +
                      consequence +
                      (beforeStart
                        ? ' Cần vệ sinh giường.'
                        : ' Giữ phần đã hoàn tất, hủy phần chưa làm và vệ sinh giường.'),
                    danger: true,
                    action: 'Dừng cả lượt',
                    run: async () => {
                      if (
                        await control.send(
                          data,
                          {
                            action: 'INTERRUPT',
                            visitId: visit.visitId,
                            sessionVersion: visit.sessionVersion,
                            decision: beforeStart ? 'PRESERVE' : decision,
                            reason: reason.trim()
                          },
                          'Đã ghi nhận dừng lượt.'
                        )
                      ) {
                        open(false)
                        note('')
                        setDecision('')
                      } else requireRecheck(true)
                    }
                  })
                }
              >
                Kiểm tra trước khi dừng
              </Action>
            </div>
          </fieldset>
        ) : (
          <button
            disabled={control.busy}
            onClick={() => {
              rememberVersion(visit.sessionVersion)
              requireRecheck(false)
              open(true)
            }}
          >
            Dừng cả lượt
          </button>
        )}
        {modal}
      </section>
      {edit ? history : children}
    </>
  )
}
