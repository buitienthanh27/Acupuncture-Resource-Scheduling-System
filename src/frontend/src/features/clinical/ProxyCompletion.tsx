import LoadingSkeleton from '../../components/LoadingSkeleton'
import LocalDateField from '../../components/LocalDateField'
import { useEffect, useId, useState } from 'react'
import { useConfirmation } from '../../hooks/useConfirmation'
import { request } from '../resources/api'
import { Action, Sheet } from './Workspace'
import { useClock } from '../../hooks/useClock'
import { label, type Board, type BoardVisit, type Control, type Stamp } from './types'
import s from './Clinical.module.css'

const sources = {
  STAFF_REPORT: 'Nhân viên thực hiện báo trực tiếp',
  DIRECT_OBSERVATION: 'Điều phối đã trực tiếp xác minh'
} as const
type Source = keyof typeof sources
type Detail = Stamp & {
  sessionVersion: number
  steps?: {
    id: string
    method: string
    kind: string
    employeeId: string | null
    proxyAfter: number | null
  }[]
}
const vietnamTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
})
const inputTime = (at: number) => vietnamTime.format(at).replace(' ', 'T')
const displayTime = (at: number) => vietnamTime.format(at).replace(/^(\d{4})-(\d\d)-(\d\d)/, '$3/$2/$1')

export function ProxyCompletion({
  data,
  visit,
  stepId,
  viewer,
  recorder,
  caption,
  location,
  control,
  close
}: {
  recorder: string
  data: Board
  visit: BoardVisit
  stepId: string
  viewer: string
  caption: string
  location: string
  control: Control
  close: () => void
}) {
  const [detail, load] = useState<Detail>()
  const [failed, fail] = useState(false),
    [attempt, retry] = useState(0)
  const [source, choose] = useState<Source | ''>(''),
    [reason, note] = useState(''),
    [ended, setEnded] = useState('')
  const [submitFailed, submitFail] = useState(false)
  const errorId = useId()
  const sourceId = useId()
  const { ask, modal } = useConfirmation(
    control.busy,
    [visit.visitId, visit.sessionVersion, stepId, data.configVersion, data.epoch].join('/')
  )
  const { visitId, sessionVersion } = visit
  const now = useClock(data.now)
  useEffect(() => {
    const signal = new AbortController()
    void request<Detail>('flow/' + visitId, { signal: signal.signal, headers: { 'X-ClinicFlow-Viewer': viewer } })
      .then((next) => {
        if (!signal.signal.aborted) {
          load(next)
          fail(false)
        }
      })
      .catch(() => {
        if (!signal.signal.aborted) fail(true)
      })
    return () => signal.abort()
  }, [viewer, visitId, sessionVersion, data.configVersion, attempt])

  const step = detail?.steps?.find((p) => p.id === stepId)
  const performer = data.staff.find((person) => person.id === step?.employeeId)
  const method = step ? step.method + ' · ' + (label[step.kind] ?? step.kind) : ''
  const earliest = step?.proxyAfter
  const effectiveAt = ended ? Date.parse(ended + '+07:00') : NaN
  const invalidTime =
    !!ended && (earliest == null || !Number.isFinite(effectiveAt) || effectiveAt <= earliest || effectiveAt > now)
  const available =
    !!performer &&
    !!step &&
    earliest != null &&
    detail?.sessionVersion === sessionVersion &&
    detail.configVersion === data.configVersion &&
    detail.epoch === data.epoch
  const dismiss = () =>
    source || ended || reason.trim()
      ? ask({
          title: 'Bỏ nội dung ghi thay?',
          message: 'Thông tin chưa được lưu.',
          action: 'Bỏ thay đổi',
          cancel: 'Tiếp tục nhập',
          danger: true,
          run: close
        })
      : close()
  function submit() {
    if (!available || !detail || !step || !performer || !source || !reason.trim() || !ended || invalidTime) return
    ask({
      title: 'Xác nhận ghi thay công đoạn?',
      message: [caption, location].filter(Boolean).join(' · '),
      details: (
        <dl className={s.proxyFacts}>
          <dt>Thủ thuật</dt>
          <dd>{method}</dd>
          <dt>Người thực hiện</dt>
          <dd>{performer.name}</dd>
          <dt>Người ghi thay</dt>
          <dd>{recorder}</dd>
          <dt>Căn cứ</dt>
          <dd>{sources[source]}</dd>
          <dt>Hoàn tất thực tế</dt>
          <dd>{displayTime(effectiveAt)} (giờ Việt Nam)</dd>
          <dt>Lý do</dt>
          <dd>{reason.trim()}</dd>
        </dl>
      ),
      action: 'Xác nhận ghi thay',
      run: async () => {
        submitFail(false)
        if (
          await control.send(
            detail,
            {
              action: 'PROXY_COMPLETE',
              visitId,
              sessionVersion: detail.sessionVersion,
              stepId,
              employeeId: performer.id,
              source,
              reason: reason.trim(),
              effectiveAt
            },
            'Đã ghi nhận hoàn tất thay.'
          )
        )
          close()
        else submitFail(true)
      }
    })
  }
  return (
    <Sheet title='Ghi thay hoàn tất công đoạn' busy={control.busy} dismiss={dismiss}>
      <div className={s.fields}>
        <strong>
          {caption}
          {location ? ' · ' + location : ''}
        </strong>
        {!failed && !detail && <LoadingSkeleton variant='compact' label='Đang kiểm tra phân công…' />}
        {failed && (
          <div role='alert'>
            <p>Chưa đọc được công đoạn. Kiểm tra quyền và kết nối.</p>
            <button
              onClick={() => {
                fail(false)
                load(undefined)
                retry((n) => n + 1)
              }}
            >
              Thử lại
            </button>
          </div>
        )}
        {!failed && detail && !available && <p role='status'>Công đoạn đã thay đổi hoặc chưa đủ điều kiện ghi thay.</p>}
        {available && !failed && (
          <fieldset disabled={control.busy} className={s.fields}>
            <div>
              <strong>{method}</strong>
              <div>Người thực hiện · {performer.name}</div>
            </div>
            <label>
              <span id={sourceId}>Căn cứ</span>
              <select aria-labelledby={sourceId} value={source} onChange={(e) => choose(e.target.value as Source | '')}>
                <option value=''>Chọn căn cứ</option>
                {Object.entries(sources).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Giờ hoàn tất thực tế (giờ Việt Nam)
              <LocalDateField
                type='datetime-local'
                step='1'
                min={inputTime(Math.floor(earliest / 1000) * 1000 + 1000)}
                max={inputTime(Math.floor(now / 1000) * 1000)}
                value={ended}
                onValue={(value) => setEnded(value)}
                aria-invalid={invalidTime}
                aria-describedby={errorId}
              />
            </label>
            <div id={errorId} role={invalidTime ? 'alert' : undefined}>
              {invalidTime
                ? 'Nhập giờ sau ' + displayTime(earliest) + ' và không muộn hơn giờ hiện tại.'
                : 'Mốc bắt đầu phần việc hiện tại · ' + displayTime(earliest)}
            </div>
            <label>
              Lý do ghi thay
              <textarea value={reason} maxLength={255} rows={3} onChange={(e) => note(e.target.value)} />
            </label>
            <Action busy={control.busy} disabled={!source || !ended || invalidTime || !reason.trim()} onClick={submit}>
              Ghi nhận hoàn tất thay
            </Action>
          </fieldset>
        )}
        {submitFailed && (
          <p role='alert'>Chưa xác nhận được. Kiểm tra lại giờ và trạng thái công đoạn trước khi gửi lại.</p>
        )}
      </div>
      {modal}
    </Sheet>
  )
}
