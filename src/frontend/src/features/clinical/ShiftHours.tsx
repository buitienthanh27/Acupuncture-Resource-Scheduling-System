import SearchSelect from '../../components/SearchSelect'
import { useState } from 'react'
import { useConfirmation } from '../../hooks/useConfirmation'
import { Action, Sheet } from './Workspace'
import { can, time, type Control, type Stamp, type Station } from './types'
import s from './Clinical.module.css'

const minute = 60000
function onDate(day: number, clock: string) {
  const date = new Date(day + 7 * 60 * minute).toISOString().slice(0, 10)
  return Date.parse(date + 'T' + clock + ':00+07:00')
}

function ClockField({ label, value, change }: { label: string; value: string; change: (v: string) => void }) {
  const [hour, minutes] = value.split(':')
  return (
    <div role='group' aria-label={label} className={s.clockField}>
      <span>{label}</span>
      <div>
        {(['Giờ', 'Phút'] as const).map((unit, i) => (
          <SearchSelect
            key={unit}
            aria-label={unit + ' · ' + label}
            value={i ? minutes : hour}
            onChange={(e) => change(i ? hour + ':' + e.target.value : e.target.value + ':' + minutes)}
          >
            {Array.from({ length: i ? 60 : 24 }, (_, n) => String(n).padStart(2, '0')).map((option) => (
              <option value={option} key={option}>
                {option}
              </option>
            ))}
          </SearchSelect>
        ))}
      </div>
    </div>
  )
}

export function ShiftHours({ data, control }: { data: Station; control: Control }) {
  const [source, set] = useState<Stamp | null>(null)
  const overtime = data.position === 'DISPATCH'
  if (!data.windowKey || !data.start || !data.end || !can(data, overtime ? 'OVERTIME' : 'MY_HOURS')) return null
  const title = overtime ? 'Tăng ca' : 'Giờ của tôi'
  return (
    <>
      <button disabled={control.busy} onClick={() => set(data)}>
        {title}
      </button>
      {source && (
        <HoursForm
          source={source}
          title={title}
          overtime={overtime}
          control={control}
          close={() => set(null)}
          workPreferences={data.workPreferences}
          stale={
            source.configVersion !== data.configVersion ||
            source.windowKey !== data.windowKey ||
            source.epoch !== data.epoch
          }
        />
      )}
    </>
  )
}

function HoursForm({
  source,
  title,
  overtime,
  control,
  close,
  stale,
  workPreferences
}: {
  source: Stamp
  title: string
  overtime: boolean
  control: Control
  close: () => void
  stale: boolean
  workPreferences: Station['workPreferences']
}) {
  const { ask, modal } = useConfirmation(control.busy)
  const from = source.start!,
    until = source.end!,
    original = source.originalEnd ?? until
  const [start, inputStart] = useState(time(source.personal?.start ?? from))
  const [end, inputEnd] = useState(time(overtime ? until + 10 * minute : (source.personal?.end ?? until)))
  const a = onDate(from, start),
    b = onDate(until, end)
  const valid = overtime ? b > until : a >= from && b <= until && a < b && b > source.now
  const cutoff = b - (until - source.cutoff!)
  const save = async () => {
    const ok = await control.send(
      source,
      {
        windowKey: source.windowKey,
        end: b,
        ...(overtime ? { action: 'OVERTIME' } : { action: 'MY_HOURS', start: a })
      },
      overtime ? 'Đã cập nhật giờ kết thúc ca.' : 'Đã lưu giờ làm trong ca này.'
    )
    if (ok) close()
  }
  return (
    <Sheet title={title} dismiss={close} busy={control.busy}>
      <strong>
        Ca hiện tại · {time(from)} – {time(until)}
      </strong>
      {!overtime && workPreferences && (
        <div className={s.info} role='group' aria-label='Lựa chọn nhận việc hiện tại'>
          <span>Nhận khám · {workPreferences.exam ? 'Bật' : 'Tắt'}</span>
          <span> · Nhận điều trị · {workPreferences.treat ? 'Bật' : 'Tắt'}</span>
        </div>
      )}
      <div className={s.fields}>
        {!overtime && <ClockField label='Bắt đầu làm' value={start} change={inputStart} />}
        <ClockField label={overtime ? 'Kết thúc ca lúc' : 'Làm đến'} value={end} change={inputEnd} />
      </div>
      {stale ? (
        <p role='alert'>Ca đã thay đổi. Đóng và mở lại để xem giờ mới.</p>
      ) : !valid ? (
        <p role='alert'>
          {overtime ? 'Chọn giờ sau ' + time(until) + ' trong ngày.' : 'Giờ làm phải nằm trong ca và còn hiệu lực.'}
        </p>
      ) : overtime ? (
        <div className={s.info}>
          Ngừng nhận lúc <strong>{time(cutoff)}</strong>. Sau {time(original)}, chỉ xếp người đã khai đủ giờ làm, tính
          cả thời gian đệm.
        </div>
      ) : (
        <p>Giờ làm chỉ áp dụng cho ca này. Trạng thái đi làm và lựa chọn nhận việc được giữ qua ca.</p>
      )}
      <Action
        busy={control.busy}
        disabled={stale || !valid}
        onClick={() =>
          overtime
            ? ask({
                title: 'Kéo dài ca đến ' + time(b) + '?',
                message:
                  'Mốc ngừng nhận chuyển sang ' +
                  time(cutoff) +
                  '. Quầy tạm ngừng sẽ giữ nguyên. Giờ làm cá nhân không thay đổi.',
                action: 'Xác nhận tăng ca',
                run: () => void save()
              })
            : void save()
        }
      >
        {overtime ? 'Xem lại thay đổi' : 'Lưu giờ làm'}
      </Action>
      {modal}
    </Sheet>
  )
}
