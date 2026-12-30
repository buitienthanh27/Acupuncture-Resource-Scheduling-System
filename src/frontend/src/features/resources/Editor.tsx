import LoadingSkeleton from '../../components/LoadingSkeleton'
import SearchSelect from '../../components/SearchSelect'
import { useDrawer } from '../../hooks/useConfirmation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError, history } from './api'
import {
  available,
  command,
  machineStatus,
  management,
  mounted,
  station,
  validate,
  type Assignment,
  type Bed,
  type Draft,
  type Machine,
  type Snapshot
} from './resources'
import { Equipment, Icon, Status } from './Art'
import s from './Resources.module.css'

const time = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit'
})
function History({ data, bed, expire }: { data: Snapshot; bed: Bed; expire(): void }) {
  const [rows, setRows] = useState<Assignment[] | null>()
  useEffect(() => {
    let active = true
    void history(bed.id)
      .then((items) => {
        if (active) setRows(items.filter((item) => item.bedId === bed.id))
      })
      .catch((e) => {
        if (!active) return
        if (e instanceof ApiError && [401, 403].includes(e.status)) expire()
        else setRows(null)
      })
    return () => {
      active = false
    }
  }, [bed.id, expire])
  const events = rows
    ?.flatMap((r) => {
      const code = data.machines.find((m) => m.id === r.machineId)?.code ?? 'máy'
      return [{ at: r.start, label: 'Gắn ' + code }, ...(r.end === null ? [] : [{ at: r.end, label: 'Tháo ' + code }])]
    })
    .sort((a, b) => b.at - a.at)
  return (
    <section className={s.history}>
      <h3>
        <Icon name='history' /> Lịch sử gắn và tháo
      </h3>
      {events?.length ? (
        events.map(({ at, label }) => (
          <p key={at + label}>
            {label}
            <time>{time.format(at)}</time>
          </p>
        ))
      ) : (
        <small>
          {rows === null ? (
            'Chưa tải được lịch sử. Hãy tải lại.'
          ) : rows ? (
            'Chưa có lần gắn máy nào.'
          ) : (
            <LoadingSkeleton variant='compact' label='Đang tải lịch sử…' />
          )}
        </small>
      )}
    </section>
  )
}

type Props = {
  value: Draft
  change(value: Draft): void
  data: Snapshot
  manage: boolean
  blocked: boolean
  busy: boolean
  feedback: ReactNode
  close(): void
  expire(): void
  submit(): void
  trigger: HTMLButtonElement | null
}

function choice(m: Machine, data: Snapshot) {
  if (m.mobility === 'PORTABLE_POOL') return 'Lưu động'
  if (m.location) return 'Đã gắn tại ' + (station(data, m)?.code ?? 'trạm khác')
  return available(m) ? 'Cố định · Chưa gắn' : machineStatus(m)
}

function MachineBox({ title, machine }: { title: string; machine: Machine | undefined }) {
  return (
    <div data-unavailable={machine && (machine.admin !== 'ACTIVE' || machine.occupied)}>
      <small>{title}</small>
      <strong>{machine?.code ?? '—'}</strong>
      <small>{machine ? machineStatus(machine) : 'Chưa chọn'}</small>
      <Equipment />
    </div>
  )
}

export function Editor({
  value: d,
  data,
  change,
  manage,
  busy,
  blocked,
  feedback,
  close,
  submit,
  expire,
  trigger
}: Props) {
  const panel = useRef<HTMLDialogElement>(null)
  const guard = useDrawer(panel, busy, close)
  const opener = useRef(trigger)
  const [attempted, attempt] = useState(false)
  const bed = data.beds.find((b) => b.id === d.bed?.id)
  const current = bed && mounted(data, bed)
  const next = data.machines.find((m) => m.id === d.install)
  const creating = d.mode === 'bed' || d.mode === 'machine'
  const restoring = d.original?.admin === 'MAINTENANCE'
  const machine = d.mode === 'machine' || d.mode === 'editMachine' || d.mode === 'retireMachine'
  const title = {
    bed: 'Thêm trạm',
    machine: 'Thêm máy',
    view: 'Thông tin trạm',
    swap: 'Thay máy',
    retire: 'Ngừng dùng trạm',
    edit: 'Sửa thông tin',
    detach: 'Tháo máy',
    editMachine: 'Sửa máy ' + d.code,
    retireMachine: 'Ngừng dùng máy',
    maintenance: restoring ? 'Kết thúc bảo trì' : 'Chuyển sang bảo trì'
  }[d.mode]
  const action = {
    detach: 'Tháo ' + current?.code,
    maintenance: (restoring ? 'Đưa vào sử dụng ' : 'Bảo trì ') + d.code,
    bed: 'Thêm trạm',
    machine: 'Thêm máy',
    view: 'Đóng',
    swap: next ? 'Gắn ' + next.code + ' vào ' + d.code : current ? 'Thay máy' : 'Gắn máy',
    editMachine: 'Lưu thay đổi',
    retireMachine: 'Ngừng dùng ' + d.code,
    retire: bed?.state === 'READY' ? 'Ngừng dùng ' + d.code : 'Chờ ngừng dùng ' + d.code,
    edit: 'Lưu thay đổi'
  }[d.mode]
  const errors = validate(d, data, bed)
  const patch = (fields: Partial<Draft>) => {
    guard.mark(true)
    change({ ...d, ...fields })
  }
  const hasChange = d.bed && bed && d.bed.version !== bed.version
  const readOnly = d.mode === 'view'

  useEffect(() => {
    const button = opener.current
    const dialog = panel.current!
    if (dialog.showModal) dialog.showModal()
    else dialog.setAttribute('open', '')
    dialog.querySelector('button')?.focus()
    return () => {
      if (dialog.open) dialog.close?.()
      const id = button?.dataset.station
      const source =
        id && !button?.isConnected ? document.querySelector<HTMLButtonElement>('[data-station="' + id + '"]') : button
      source?.focus()
    }
  }, [])

  const locations = [...new Set(data.machines.flatMap((m) => (m.storageZone ? [m.storageZone] : [])))]
  function field(key: 'code' | 'zone' | 'name' | 'device', label: string, max: number, options?: string[]) {
    const error = (attempted || d[key]) && errors[key]
    const list = options ? key + '-list' : undefined
    const required = key !== 'zone' || !machine
    const saved =
      hasChange && bed && d.mode === 'edit' && (key === 'zone' || key === 'name') && d[key].trim() !== bed[key]
        ? bed[key]
        : undefined
    return (
      <div className={s.field}>
        <label htmlFor={key}>
          {label}
          {required && <em> *</em>}
        </label>
        <input
          id={key}
          required={required}
          list={list}
          value={d[key]}
          maxLength={max}
          aria-invalid={!!error}
          data-changed={!!saved && !error}
          aria-describedby={error ? key + '-error' : saved ? key + '-saved' : undefined}
          onChange={(e) => patch({ [key]: key === 'code' ? e.target.value.toUpperCase().trim() : e.target.value })}
        />
        {options && (
          <datalist id={list}>
            {[...new Set(options)].map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        )}
        {error && (
          <small role='alert' id={key + '-error'}>
            {error}
          </small>
        )}
        {saved && !error && (
          <small className={s.difference} id={key + '-saved'}>
            Giá trị hiện tại · {saved}
          </small>
        )}
      </div>
    )
  }

  return (
    <dialog
      ref={panel}
      aria-labelledby='editor-title'
      className={s.drawer}
      {...guard.bind}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
          e.preventDefault()
          guard.leave()
        }
        if (e.key === 'Tab' && e.currentTarget.matches(':modal')) {
          const controls = e.currentTarget.querySelectorAll<HTMLElement>(
            'button:enabled,input:enabled,select:enabled,textarea:enabled'
          )
          const first = controls[0],
            last = controls[controls.length - 1]
          if (first && last && e.target === (e.shiftKey ? first : last)) {
            e.preventDefault()
            const destination = e.shiftKey ? last : first
            destination.focus()
          }
        }
      }}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          attempt(true)
          if (Object.keys(errors).length) {
            requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus())
          } else if (d.mode === 'retire' || d.mode === 'retireMachine') {
            guard.ask({
              title: action + '?',
              message: 'Ngừng nhận việc mới. Giữ công việc đang chạy đến khi hoàn tất và giữ nguyên lịch sử sử dụng.',
              action: 'Xác nhận ngừng dùng',
              danger: true,
              run: submit
            })
          } else submit()
        }}
      >
        <div className={s.panelHead}>
          {bed ? (
            <Equipment bed={bed} machine={!!current} />
          ) : (
            <Icon name={machine || d.mode === 'maintenance' ? 'machine' : 'bed'} />
          )}
          <div>
            <h2 id='editor-title'>{bed ? bed.code + ' · ' + bed.name : title}</h2>
            <small>
              {d.mode === 'maintenance' || d.mode === 'retireMachine'
                ? d.code + ' · ' + d.name
                : (bed?.zone ?? 'Bản nháp · Chưa lưu')}
            </small>
          </div>
          <button type='button' aria-label='Đóng ngăn' disabled={busy} onClick={guard.leave}>
            <Icon name='close' />
          </button>
        </div>
        <div className={s.body}>
          {feedback}
          {bed && manage && !readOnly && (
            <div className={s.actions}>
              {(['edit', 'swap', 'detach', 'retire'] as const).map((mode) =>
                (mode === 'detach' && !current && d.mode !== mode) ||
                ((mode === 'swap' || mode === 'detach') && bed.kind === 'EXAM_DESK') ? null : (
                  <button
                    type='button'
                    key={mode}
                    disabled={
                      busy ||
                      (mode === 'swap' && (!!current?.occupied || bed.admin !== 'ACTIVE' || bed.state !== 'READY')) ||
                      (mode === 'detach' && (!!current?.occupied || bed.state !== 'READY'))
                    }
                    aria-pressed={d.mode === mode}
                    onClick={() => {
                      attempt(false)
                      if (mode !== d.mode) patch({ mode, reason: '', install: '', storage: current?.storageZone ?? '' })
                    }}
                  >
                    {mode === 'edit'
                      ? 'Sửa thông tin'
                      : mode === 'swap'
                        ? current
                          ? 'Thay máy'
                          : 'Gắn máy'
                        : mode === 'detach'
                          ? 'Tháo máy'
                          : 'Ngừng dùng'}
                  </button>
                )
              )}
            </div>
          )}
          {bed && (
            <div className={s.heading}>
              <h2>{title}</h2>
              <Status bed={bed} />
            </div>
          )}
          {bed && (readOnly || d.mode === 'edit' || d.mode === 'retire') && (
            <div className={s.summary}>
              <p>
                Quản lý <strong>{management[bed.admin]}</strong>
              </p>
              {bed.kind !== 'EXAM_DESK' && (
                <p>
                  Máy gắn <strong>{current ? current.code + ' · ' + machineStatus(current) : 'Chưa gắn'}</strong>
                </p>
              )}
              {current?.admin === 'MAINTENANCE' && bed.admin === 'ACTIVE' && bed.state === 'READY' && (
                <small>{bed.code} vẫn có thể dùng cho thủ thuật không cần máy này.</small>
              )}
            </div>
          )}
          {readOnly && !manage && (
            <p className={s.hint}>
              <Icon name='eye' />
              Bạn có quyền xem thông tin trạm và máy.
            </p>
          )}
          {!readOnly && errors.form && (
            <p role='alert' className={s.warning}>
              {errors.form}
            </p>
          )}
          {!readOnly && hasChange && (
            <p role='status' className={s.warning}>
              Hiện tại là {bed.name} · {bed.zone}. Hãy đối chiếu với bản nháp bên dưới.
            </p>
          )}
          <fieldset disabled={busy || readOnly}>
            {(creating || d.mode === 'editMachine') && (
              <div className={s.options}>
                {machine
                  ? (['FIXED_TO_STATION', 'PORTABLE_POOL'] as const).map((mobility, i) => (
                      <button
                        key={mobility}
                        type='button'
                        aria-pressed={d.mobility === mobility}
                        onClick={() => patch({ mobility })}
                      >
                        <Equipment portable={!!i} />
                        {i ? 'Lưu động' : 'Cố định'}
                      </button>
                    ))
                  : (['TREATMENT_BED', 'EXAM_DESK'] as const).map((kind, i) => (
                      <button key={kind} type='button' aria-pressed={d.kind === kind} onClick={() => patch({ kind })}>
                        <Icon name={i ? 'book' : 'bed'} />
                        {i ? 'Bàn khám' : 'Giường'}
                      </button>
                    ))}
              </div>
            )}
            {(creating || d.mode === 'edit' || d.mode === 'editMachine') && (
              <>
                {creating && field('code', machine ? 'Mã máy' : 'Mã trạm', 32)}
                {field('name', machine ? 'Tên máy' : 'Tên trạm', 100)}
                {machine &&
                  field(
                    'device',
                    'Loại thiết bị',
                    32,
                    data.machines.map((m) => m.device)
                  )}
                {!machine && data.rooms ? (
                  <label className={s.field}>
                    Phòng
                    <SearchSelect required value={d.zone} onChange={(e) => patch({ zone: e.target.value })}>
                      <option value=''>Chọn phòng</option>
                      {data.rooms.map((r) => (
                        <option key={r.id} value={r.code}>
                          {r.name} · {r.code}
                        </option>
                      ))}
                    </SearchSelect>
                    {!data.rooms.length && <small>Thêm phòng trong Nguồn lực trước khi lập trạm.</small>}
                    {attempted && errors.zone && <small role='alert'>Chọn phòng cho trạm.</small>}
                  </label>
                ) : (
                  field(
                    'zone',
                    machine ? 'Vị trí cất máy' : 'Khu vực',
                    64,
                    machine ? locations : data.beds.map((b) => b.zone)
                  )
                )}
                {creating && (
                  <small>{machine ? 'Máy mới chưa gắn vào trạm.' : 'Trạm mới sẽ nằm cuối khu vực sau khi lưu.'}</small>
                )}
                {(creating || bed || d.mode === 'editMachine') && (
                  <small>Nhật ký · {command(d, data, bed).reason}</small>
                )}
              </>
            )}
            {d.mode === 'swap' && (
              <>
                <div className={s.pair}>
                  <MachineBox title='Đang gắn' machine={current} />
                  <Icon name='arrow' />
                  <MachineBox title='Dự kiến gắn' machine={next} />
                </div>
                <div className={s.field}>
                  <label htmlFor='install'>
                    {current ? 'Chọn máy thay thế' : 'Chọn máy cố định'} <em>*</em>
                  </label>
                  <SearchSelect
                    id='install'
                    required
                    value={d.install}
                    aria-describedby='machine-help'
                    aria-invalid={!!(attempted || d.install) && !!errors.install}
                    onChange={(e) => patch({ install: e.target.value })}
                  >
                    <option value=''>Chọn máy cố định còn trống</option>
                    {data.machines
                      .filter((m) => m.id !== current?.id || m.id === d.install)
                      .sort(
                        (a, b) =>
                          Number(available(b)) - Number(available(a)) ||
                          a.code.localeCompare(b.code, 'vi', { numeric: true })
                      )
                      .map((m) => (
                        <option key={m.id} value={m.id} disabled={!available(m)}>
                          {m.code} · {m.name} ({choice(m, data)})
                        </option>
                      ))}
                  </SearchSelect>
                  <small id='machine-help'>
                    {(attempted || d.install) && errors.install ? (
                      <span role='alert'>{errors.install}</span>
                    ) : current ? (
                      'Giữ máy hiện tại cho tới khi xác nhận thành công.'
                    ) : (
                      'Chỉ gắn máy cố định đang trống.'
                    )}
                  </small>
                </div>
              </>
            )}
            {d.mode === 'retire' && bed && (
              <p className={s.hint}>
                {bed.state !== 'READY'
                  ? 'Trạm sẽ chờ ngừng dùng và ngừng nhận việc mới. Giữ nguyên công việc hiện tại và máy đang gắn đến khi hoàn tất.'
                  : 'Trạm sẽ ngừng nhận việc mới. Lịch sử sử dụng vẫn được giữ.'}
              </p>
            )}
            {d.mode === 'detach' && (
              <>
                <p className={s.hint}>
                  Tháo {current?.code} khỏi {bed?.code}. Lịch sử gắn máy được giữ nguyên.
                </p>
                <label className={s.field}>
                  Vị trí cất máy
                  <datalist id='storage-zones'>
                    {locations.map((zone) => (
                      <option key={zone} value={zone} />
                    ))}
                  </datalist>
                  <input
                    list='storage-zones'
                    required
                    maxLength={64}
                    value={d.storage ?? ''}
                    onChange={(e) => patch({ storage: e.target.value })}
                  />
                  {attempted && errors.zone && <small role='alert'>{errors.zone}</small>}
                </label>
              </>
            )}
            {d.mode === 'maintenance' && (
              <p className={s.hint}>
                {restoring
                  ? 'Chỉ xác nhận sau khi kiểm tra máy đã sẵn sàng sử dụng.'
                  : 'Máy không nhận việc mới. Giường vẫn có thể dùng cho thủ thuật không cần máy này.'}
              </p>
            )}
            {(d.mode === 'swap' ||
              d.mode === 'retire' ||
              d.mode === 'retireMachine' ||
              d.mode === 'detach' ||
              d.mode === 'maintenance') && (
              <div className={s.field}>
                <label htmlFor='reason'>
                  Lý do <em>*</em>
                </label>
                <textarea
                  id='reason'
                  rows={2}
                  required
                  maxLength={255}
                  value={d.reason}
                  aria-invalid={attempted && !!errors.reason}
                  aria-describedby={attempted && errors.reason ? 'reason-error' : undefined}
                  onChange={(e) => patch({ reason: e.target.value })}
                />
                {attempted && errors.reason && (
                  <small role='alert' id='reason-error'>
                    {errors.reason}
                  </small>
                )}
              </div>
            )}
          </fieldset>
          {bed?.kind === 'TREATMENT_BED' && manage && (
            <History key={data.revision} data={data} bed={bed} expire={expire} />
          )}
        </div>
        <footer>
          <button type='button' disabled={busy} onClick={guard.leave}>
            {readOnly ? 'Đóng' : 'Hủy'}
          </button>
          {!readOnly && (
            <button
              type='submit'
              className={d.mode === 'retire' || d.mode === 'retireMachine' ? s.danger : s.primary}
              disabled={
                busy ||
                blocked ||
                !!errors.form ||
                !!(d.install && errors.install) ||
                !!(d.code && errors.code) ||
                (d.mode === 'editMachine' &&
                  d.original?.name === d.name.trim() &&
                  d.original.device === d.device.trim() &&
                  d.original.mobility === d.mobility &&
                  (d.original.storageZone ?? '') === d.zone.trim()) ||
                (d.mode === 'edit' && bed?.name === d.name.trim() && bed.zone === d.zone.trim())
              }
            >
              <Icon name={d.mode === 'swap' ? 'swap' : 'check'} />
              {busy ? 'Đang xử lý…' : action}
            </button>
          )}
        </footer>
      </form>
      {guard.modal}
    </dialog>
  )
}
