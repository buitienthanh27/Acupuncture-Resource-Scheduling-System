import type { Ask } from '../../features/Confirmation'
import { ToggleSwitch } from '../../shared/ui/ToggleSwitch'
import s from '../../features/account/System.module.css'

const switches = [
  ['qr', 'Quét QR căn cước', 'Tắt quét vẫn cho phép nhập tay.'],
  ['history', 'Nhập lịch sử Excel', 'Vẫn tra được lịch sử đã nhập.'],
  ['simulation', 'Mô phỏng công suất', 'Dự báo ca thực tế vẫn hoạt động.'],
  ['services', 'Báo cáo giá trị dịch vụ', 'Tắt xem và xuất tệp, vẫn lưu căn cứ.'],
  ['allocation', 'Phân bổ theo nhân viên', 'Ẩn phần theo người, giữ lịch sử thực hiện.'],
  ['drafts', 'Nháp qua Hồ sơ', 'Bác sĩ vẫn có thể tự nhập.']
] as const
type Key = (typeof switches)[number][0]
type Props = {
  flags: Record<Key, boolean> & { pendingDrafts: number }
  disabled: boolean
  ask: Ask
  onChange: (key: Key, value: boolean) => void
}

export default function WorkflowSwitches({ flags, disabled, ask, onChange }: Props) {
  return switches.map(([key, title, hint]) => {
    const enable = !flags[key]
    const remaining = flags.pendingDrafts
    const deferred = key === 'allocation' && !flags.services
    const description = deferred
      ? enable
        ? 'Cần bật báo cáo để xem phân bổ.'
        : 'Đã bật, chờ bật báo cáo giá trị dịch vụ.'
      : hint
    const pending = remaining > 0 ? remaining + ' yêu cầu đang chờ' : 'Không có yêu cầu đang chờ'
    const impact =
      key === 'drafts' && !enable ? pending + '. Ngừng giao mới. Người được giao vẫn làm nốt việc cũ.' : hint
    return (
      <div key={key} className={s.between}>
        <div>
          <strong>{title}</strong>
          <p id={'hint-' + key}>{key === 'drafts' && remaining > 0 ? pending : description}</p>
        </div>
        <ToggleSwitch
          aria-label={title}
          aria-describedby={'hint-' + key}
          aria-checked={flags[key]}
          disabled={disabled}
          onClick={() =>
            ask({
              title: (enable ? 'Bật ' : 'Tắt ') + title.toLocaleLowerCase('vi') + '?',
              message: !enable
                ? impact
                : deferred
                  ? 'Lưu lựa chọn cho toàn phòng khám. Phân bổ chỉ hiện khi bật báo cáo giá trị dịch vụ.'
                  : key === 'services' && flags.allocation
                    ? 'Người có quyền xem báo cáo sẽ thấy cả phân bổ theo nhân viên.'
                    : 'Áp dụng cho toàn phòng khám.',
              action: enable ? 'Bật chức năng' : 'Tắt chức năng',
              run: () => onChange(key, enable)
            })
          }
        />
      </div>
    )
  })
}
