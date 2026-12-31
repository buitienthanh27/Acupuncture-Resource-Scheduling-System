import { can, time, type Board, type Control } from '../../features/clinical/types'
import { useDeadline } from '../../hooks/useClock'
import { useConfirmation } from '../../hooks/useConfirmation'

export default function IntakeGate({ data, control }: { data: Board; control: Control }) {
  const { gate, windowKey, configVersion, epoch, cutoff } = data
  const until = data.intakeUntil ?? cutoff
  const closed = useDeadline(data.now, until)
  const intakeInHours = data.intakeInHours && until != null && !closed
  const { ask, modal } = useConfirmation(
    control.busy,
    [epoch, windowKey, configVersion, gate, intakeInHours, can(data, 'INTAKE_GATE')].join('/')
  )
  if (!gate || !windowKey || !can(data, 'INTAKE_GATE')) return null
  const paused = gate === 'PAUSED'
  const action = paused ? 'Mở lại tiếp nhận' : 'Tạm ngừng nhận'
  return (
    <>
      <button
        disabled={control.busy || !intakeInHours}
        title={!intakeInHours ? 'Ngoài giờ nhận bệnh' : undefined}
        onClick={() =>
          ask({
            title: action + '?',
            message: paused
              ? 'Cho phép quầy nhận lượt mới trong thời gian còn lại của ca.'
              : 'Quầy sẽ tạm dừng nhận lượt mới. Các lượt đã nhận vẫn tiếp tục.',
            details: (
              <span>
                Ca {time(data.start)} – {time(data.end)} · Ngừng nhận {time(until)}
              </span>
            ),
            action: paused ? 'Mở lại' : 'Tạm ngừng',
            run: () =>
              void control.send(
                data,
                { action: 'INTAKE_GATE', windowKey, gate: paused ? 'OPEN' : 'PAUSED' },
                paused ? 'Đã mở lại tiếp nhận.' : 'Đã tạm ngừng nhận.'
              )
          })
        }
      >
        {intakeInHours ? action : 'Ngoài giờ nhận'}
      </button>
      {modal}
    </>
  )
}
