import LoadingSkeleton from '../../components/LoadingSkeleton'
import SearchSelect from '../../components/SearchSelect'
import { useEffect, useState } from 'react'
import { read } from '../resources/api'
import { date } from '../intake/desk'
import { bedName, device, person, who, working } from './dispatch'
import { current } from './careState'
import { Note } from './Workspace'
import { ClinicalSource, StaffChoice, type Controls } from './CareFields'
import c from './Care.module.css'

export function Transfer({ ui, a, act }: Controls) {
  const b = ui.board
  const fault = a.incidents?.find((x) => x.kind === 'BED' && x.resource === a.bed)
  const [id, pick] = useState(''),
    [employee, set] = useState(''),
    [machine, swap] = useState('')
  if (!fault)
    return (
      <details className={c.box}>
        <summary>Sự cố giường</summary>
        <Note warn>Giữ giường đang sử dụng. Cần xác nhận chuyên môn trước khi chuyển.</Note>
        {act('Báo hỏng giường', 'incidents', { incident: 'BED' }, { danger: true, reason: true })}
      </details>
    )
  const options = b.beds.filter(
    (x) => x.admin === 'ACTIVE' && x.state === 'READY' && x.kind === 'TREATMENT_BED' && x.id !== a.bed
  )
  const approved = options.find((x) => x.id === a.transferTarget && x.version === a.transferVersion)
  const target = options.find((x) => x.id === (id || approved?.id))
  const fields = { incidentId: fault.id, targetBedId: target?.id, targetVersion: target?.version }
  const live = current(a)
  const required = a.steps?.find(
    (x) =>
      x.machine &&
      (x.status === 'PLANNED' || x.status === 'PAUSED' || x.status === 'IN_PROGRESS') &&
      !b.machines.some((m) => m.id === x.machine && m.location === target?.id)
  )
  const machines = b.machines.filter(
    (m) => m.location === target?.id && m.device === required?.device && m.admin === 'ACTIVE' && !m.occupied
  )
  const paused = live?.kind === 'MACHINE_RUN' && live.status !== 'PAUSED'
  return (
    <div className={c.box}>
      <Note warn>
        Giường hỏng · {paused ? 'Tạm dừng máy trước khi chuyển. ' : ''}
        {a.transferTarget && !approved
          ? 'Giường đã duyệt không còn trống hoặc đã thay đổi. Chọn và xác nhận lại đích.'
          : 'Giường cũ vẫn cần vệ sinh sau khi chuyển.'}
      </Note>
      <label>
        Chuyển từ {bedName(b, a.bed)} đến
        <SearchSelect
          value={target?.id ?? ''}
          onChange={(e) => {
            pick(e.target.value)
            set('')
            swap('')
          }}
        >
          <option value='' disabled>
            {options.length ? 'Chọn giường trống' : 'Chưa có giường phù hợp'}
          </option>
          {options.map((x) => (
            <option key={x.id} value={x.id}>
              {x.code} · {x.name}
            </option>
          ))}
        </SearchSelect>
      </label>
      {target &&
        (target !== approved ? (
          <ClinicalSource ui={ui}>
            {(employeeId, source) =>
              act(
                'Duyệt chuyển giường',
                'transfer-approval',
                { ...fields, employeeId, source },
                {
                  reason: true,
                  fixed: true,
                  disabled: !employeeId || !source,
                  summary: target.code + ' · ' + who(b, employeeId)
                }
              )
            }
          </ClinicalSource>
        ) : (
          <>
            <StaffChoice
              ui={ui}
              label='Người thực hiện chuyển'
              value={employee}
              choose={set}
              ids={b.employees
                .filter((e) => e.canTreat && working(e) && (live ? live.employee === e.id : !e.busy))
                .map((e) => e.id)}
            />
            {required && (
              <label>
                Máy tại giường đích
                <SearchSelect value={machine} onChange={(e) => swap(e.target.value)}>
                  <option value=''>{machines.length ? 'Chọn máy thay' : 'Chưa có máy phù hợp'}</option>
                  {machines.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.code} · {x.name}
                    </option>
                  ))}
                </SearchSelect>
              </label>
            )}
            {act(
              'Ghi nhận chuyển giường',
              'transfer-bed',
              { ...fields, employeeId: employee, ...(required ? { replacementId: machine } : {}) },
              {
                disabled: !employee || (!!required && !machine) || paused,
                to: target.id,
                reason: true,
                primary: true,
                summary: target.code + ' · ' + who(b, employee) + ' ' + (device(b, machine) ?? '')
              }
            )}
          </>
        ))}
    </div>
  )
}

type Limit = {
  reason: string | null
  procedureId: string
  methodCount: number
  limit: number
  policyVersion: number
  allowed: boolean
  blockedUntil: number | null
}
export function Amendment({ ui, a, act }: Controls) {
  const { handle } = ui
  const [removed, remove] = useState('')
  const [id, pick] = useState(''),
    [limit, show] = useState<Limit>()
  const b = ui.board,
    method = b.methods?.find((x) => x.id === id),
    patient = person(b, a.visit)?.patientId
  useEffect(() => {
    if (!method || !patient) return
    let live = true
    void read<Limit[]>('patients/' + patient + '/method-eligibility?procedureId=' + method.procedureId)
      .then((rows) => {
        if (live) show(rows[0])
      })
      .catch((e) => {
        if (live) handle(e)
      })
    return () => {
      live = false
    }
  }, [method, patient, handle])
  const removable =
    a.steps?.filter(
      (x, n, all) =>
        x.item &&
        x.status === 'PLANNED' &&
        !all.some((y) => y.item === x.item && y.start !== null) &&
        all.findIndex((y) => y.item === x.item && y.status === 'PLANNED') === n
    ) ?? []
  const selected = removable.find((x) => x.item === removed)
  const valid = id
    ? limit?.procedureId === method?.procedureId && limit?.allowed
    : !!selected || a.review || a.orderChanged
  return (
    <details className={c.box}>
      <summary>Cập nhật chỉ định</summary>
      <p>Giữ phần đã thực hiện. Kiểm lại toàn bộ phần chưa làm theo cấu hình đang áp dụng.</p>
      {removable.length > 0 && (
        <label>
          Bỏ mục chưa bắt đầu
          <SearchSelect value={removed} onChange={(e) => remove(e.target.value)}>
            <option value=''>Giữ nguyên các mục</option>
            {removable.map((x, n) => (
              <option key={x.id} value={x.item}>
                {n + 1} · {x.name}
              </option>
            ))}
          </SearchSelect>
        </label>
      )}
      <label>
        Thủ thuật bổ sung
        <SearchSelect
          value={id}
          onChange={(e) => {
            pick(e.target.value)
            show(undefined)
          }}
        >
          <option value=''>Không thêm thủ thuật</option>
          {b.methods?.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} · {x.totalMinutes} phút
            </option>
          ))}
        </SearchSelect>
      </label>
      {id &&
        (limit ? (
          <Note warn={!limit.allowed}>
            Đã dùng {limit.methodCount}/{limit.limit} · Chính sách v{limit.policyVersion}
            {!limit.allowed &&
              (limit.blockedUntil
                ? ' · Xét lại từ ' + date(limit.blockedUntil)
                : limit.reason === 'ALTERNATIVE_REQUIRED'
                  ? ' · Cần hoàn tất một thủ thuật khác trước khi tính thời gian chờ.'
                  : ' · Chưa đủ điều kiện, kiểm tra lịch sử và chỉ định.')}
          </Note>
        ) : (
          <LoadingSkeleton variant='compact' label='Đang kiểm tra giới hạn…' />
        ))}
      <ClinicalSource ui={ui}>
        {(employeeId, source) =>
          act(
            'Cập nhật phần chưa làm',
            'amend-order',
            {
              employeeId,
              source,
              orderVersion: a.orderVersion,
              appendVersionIds: id ? [id] : [],
              removeItemIds: removed ? [removed] : []
            },
            {
              reason: true,
              disabled: !valid || !employeeId || !source,
              fixed: true,
              summary:
                (selected ? 'Bỏ ' + selected.name + ' · ' : '') +
                (method ? 'Thêm ' + method.name : 'Kiểm lại') +
                ' · ' +
                who(b, employeeId)
            }
          )
        }
      </ClinicalSource>
    </details>
  )
}
