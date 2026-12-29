import { Sheet } from '../../features/clinical/Workspace'
import type { Board, Control } from '../../features/clinical/types'
import { useWorkPreferences } from '../../hooks/useWorkPreferences'
import { ToggleSwitch } from '../../shared/ui/ToggleSwitch'
import s from './WorkPreferences.module.css'

const duty = { ON_DUTY: 'Đi làm', ON_BREAK: 'Tạm nghỉ', OFF_DUTY: 'Nghỉ' }
const labels = { exam: 'Nhận khám', treat: 'Nhận điều trị' }

export default function WorkPreferences({
  data,
  control,
  close
}: {
  data: Board
  control: Control
  close: () => void
}) {
  const { query, search, rows, toggle, busy, saving, feedback } = useWorkPreferences(data, control)
  const active = !!data.windowKey && !!data.start && !!data.end && data.start <= data.now && data.now < data.end
  return (
    <Sheet title='Nhận việc' busy={saving} dismiss={close}>
      <div className={s.panel}>
        <p>Thay đổi được lưu ngay và giữ qua các ca. Việc đang làm và trạng thái đi làm được giữ nguyên.</p>
        <input
          type='search'
          aria-label='Tìm nhân viên'
          placeholder='Tìm tên hoặc mã nhân viên'
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {!active ? (
          <p role='alert'>Cần mở ca để điều chỉnh nhận việc.</p>
        ) : (
          <div role={feedback?.failed ? 'alert' : 'status'} className={s.feedback}>
            {saving ? 'Đang lưu…' : (feedback?.message ?? 'Chỉ bật nhiệm vụ trong năng lực đã duyệt.')}
          </div>
        )}
      </div>
      {rows.length ? (
        <table className={s.table} aria-label='Nhiệm vụ nhân viên'>
          <thead>
            <tr>
              <th>Nhân viên · {rows.length}</th>
              <th>Nhận khám</th>
              <th>Nhận điều trị</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id}>
                <th scope='row'>
                  <strong>{e.name}</strong>
                  <small>
                    {e.code} · {e.pending ? 'Chờ bàn giao' : duty[e.duty]}
                  </small>
                  {e.exam && !e.doctor && <small className={s.warning}>Kiểm tra tài khoản Bác sĩ</small>}
                  {e.treat && !e.technician && <small className={s.warning}>Kiểm tra tài khoản KTV</small>}
                </th>
                {(['exam', 'treat'] as const).map((field) => (
                  <td key={field}>
                    {(field === 'exam' ? e.canExamine : e.canTreat) ? (
                      <ToggleSwitch
                        aria-label={labels[field] + ' · ' + e.name + ' · ' + e.code}
                        aria-checked={e[field]}
                        disabled={!active}
                        aria-disabled={busy || !active}
                        onClick={() => void toggle(e, field)}
                      />
                    ) : (
                      <span aria-label='Không có năng lực này' title='Không có năng lực này'>
                        —
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>{query ? 'Không tìm thấy nhân viên phù hợp.' : 'Chưa có nhân viên có nhiệm vụ phù hợp.'}</p>
      )}
      <p className={s.note}>
        Dấu — chỉ nhiệm vụ ngoài năng lực. Khi phân công, hệ thống vẫn kiểm tra lịch trống, liên kết và tải đang nhận.
      </p>
    </Sheet>
  )
}
