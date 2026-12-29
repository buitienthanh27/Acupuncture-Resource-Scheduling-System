import type { Plan, Placement } from '../../features/clinical/types'
import s from './StaffingReason.module.css'

export default function StaffingReason({ plan, placement }: { plan: Plan; placement: Placement }) {
  const choice = plan.assignments.find((a) => a.visit === placement.visit)
  if (!choice) return null
  const machine = placement.parts.some((p) => p.kind === 'MACHINE_RUN')
  return (
    <section className={s.reason} aria-label='Căn cứ đề xuất'>
      <strong>{choice.whole ? 'Một người phụ trách trọn lượt' : 'Chia việc theo công đoạn'}</strong>
      {machine && choice.whole && <p>Cùng người thiết lập, giám sát máy và thu máy.</p>}
      {!choice.whole && (
        <p>
          {choice.changes ? choice.changes + ' lần đổi người giữa các thủ thuật.' : 'Đổi người trong cùng thủ thuật.'}
        </p>
      )}
      {choice.nested && <p>{choice.shared ? 'Kiêm nhiệm trong pha máy.' : 'Có người khác thực hiện trong pha máy.'}</p>}
      <details>
        <summary>Vì sao đề xuất như vậy?</summary>
        <p>Kiểm lịch trống, năng lực và tải ở từng công đoạn. Giữ thứ tự chờ và cơ hội bắt đầu sớm.</p>
        <p>
          Khi số lượt kịp ca và thời gian chờ ngang nhau, ưu tiên làm trọn lượt, rồi ít đổi người giữa các thủ thuật.
          Nếu vẫn ngang nhau, ưu tiên {plan.preference === 'BALANCE_LOAD' ? 'cân bằng tải' : 'người từng phục vụ'}.
        </p>
      </details>
    </section>
  )
}
