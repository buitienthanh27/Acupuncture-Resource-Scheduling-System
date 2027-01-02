import ChoiceBar from '../ChoiceBar'

const preparation = ['Dụng cụ đã sẵn sàng', 'Người bệnh đã sẵn sàng']
const finish = ['Không cần chờ hỗ trợ', 'Đã có người hỗ trợ']

export default function EarlyCompletionReason({
  kind,
  value,
  onValue,
  focus
}: {
  kind: string
  value: string
  onValue: (text: string) => void
  focus?: boolean
}) {
  const choices = kind === 'SETUP_DIRECT' ? preparation : kind === 'DIRECT' || kind === 'CLOSEOUT' ? finish : []
  return (
    <>
      <label>
        Lý do hoàn tất sớm
        <textarea autoFocus={focus} rows={2} maxLength={300} value={value} onChange={(e) => onValue(e.target.value)} />
      </label>
      {choices.length > 0 && (
        <ChoiceBar
          label='Chọn lý do nếu phù hợp'
          items={choices.map((label) => ({ id: label, label }))}
          layout='situation'
          value={value}
          busy={!!value.trim() && !choices.includes(value)}
          choose={onValue}
        />
      )}
    </>
  )
}
