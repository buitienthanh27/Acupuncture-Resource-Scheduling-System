import type { ClosureOutcome, ClosureSummary, ClosureBlock } from '../../types/medical-record.type'
import s from '../../features/clinical/Clinical.module.css'
import { outcomes, dateLabel } from './closureLabels'

const pending: Record<ClosureBlock, string> = {
  RECORD_CHECK: 'Còn hồ sơ giữa đợt đang kiểm.',
  VISIT: 'Còn lượt khám hoặc lượt chờ trong đợt.',
  TREATMENT: 'Còn buổi đang điều trị hoặc đã giữ chỗ.',
  CLEANUP: 'Chờ xác nhận vệ sinh giường.',
  SESSION_COUNT: 'Chờ chốt tính buổi hoặc bảo lưu.',
  RESOURCE: 'Còn tài nguyên đang được giữ cho đợt này.'
}

export function ClosureWait({ reason }: { reason: ClosureBlock }) {
  return (
    <div className={s.warning} role='status'>
      <strong>Chưa thể kết thúc đợt</strong>
      <span>{pending[reason]}</span>
    </div>
  )
}

export function ClosureFields({
  outcome,
  destination,
  busy,
  mayComplete,
  change
}: {
  outcome: ClosureOutcome | ''
  destination: string
  busy: boolean
  mayComplete: boolean
  change: (outcome: ClosureOutcome, destination: string) => void
}) {
  return (
    <>
      <label>
        Hình thức kết thúc
        <select
          required
          value={outcome}
          disabled={busy}
          onChange={(event) => change(event.target.value as ClosureOutcome, '')}
        >
          {!outcome && (
            <option disabled value=''>
              Chọn hình thức
            </option>
          )}
          {Object.entries(outcomes).map(([value, name]) => (
            <option key={value} value={value} disabled={value === 'COMPLETE' && !mayComplete}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {outcome === 'TRANSFER' && (
        <label>
          Nơi chuyển đến (tùy chọn)
          <input
            value={destination}
            maxLength={120}
            disabled={busy}
            onChange={(e) => change(outcome, e.target.value)}
          />
        </label>
      )}
    </>
  )
}
export function ClosureDetails({ value }: { value: ClosureSummary }) {
  return (
    <>
      <p>
        {outcomes[value.outcome]} · {value.signer} · ký ngày {dateLabel(value.signedOn)}
      </p>
      <p>{value.decision}</p>
      {value.destination && <p>Nơi chuyển đến {value.destination}</p>}
    </>
  )
}
