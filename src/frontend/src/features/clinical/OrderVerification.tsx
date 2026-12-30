import LoadingSkeleton from '../../components/LoadingSkeleton'
import type { Duration } from '../../types/order-draft.type'
import { OrderScope } from '../../components/BookFields'
import SecondaryDiagnoses from '../../components/SecondaryDiagnoses'
import SearchSelect from '../../components/SearchSelect'
import { useEffect, useState } from 'react'
import { useConfirmation } from '../../hooks/useConfirmation'
import { request } from '../resources/api'
import buttons from '../resources/Resources.module.css'
import type { Control, VerificationDetail, VerificationRow } from './types'
import s from './Clinical.module.css'
import { verificationLabel } from './verificationLabels'

export function OrderVerification({
  row,
  viewer,
  control,
  draft
}: {
  row: VerificationRow
  viewer: string
  control: Control
  draft: (dirty: boolean) => void
}) {
  const [data, set] = useState<VerificationDetail>()
  const [error, fail] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    void request<VerificationDetail>('clinical-reviews/orders/' + row.id, {
      headers: { 'X-ClinicFlow-Viewer': viewer },
      signal: controller.signal
    })
      .then((result) => {
        if (!controller.signal.aborted) {
          set(result)
          fail(false)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          set(undefined)
          fail(true)
        }
      })
    return () => controller.abort()
  }, [row, viewer])
  if (!data)
    return (
      <p className={s.empty} role='status'>
        {error ? (
          'Phiếu không còn chờ hoặc không đủ quyền xem.'
        ) : (
          <LoadingSkeleton variant='compact' label='Đang tải phiếu…' />
        )}
      </p>
    )
  return <VerificationForm row={row} data={data} control={control} draft={draft} />
}

function VerificationForm({
  row,
  data,
  control,
  draft
}: {
  row: VerificationRow
  data: VerificationDetail
  control: Control
  draft: (dirty: boolean) => void
}) {
  const { ask, modal } = useConfirmation(control.busy)
  const [duration, choose] = useState<Duration | ''>('')
  const [reason, note] = useState('')
  const [original, seen] = useState(false)
  const [packageId, setPackage] = useState('')
  const [diagnosis, setDiagnosis] = useState('')
  const [secondaryDiagnosisIds, setSecondaryDiagnoses] = useState<string[]>([])
  const [total, setTotal] = useState('')
  const [group, setGroup] = useState(data.options?.currentCategoryId ?? '')
  const [procedures, setProcedures] = useState<string[]>([])
  const options = data.options
  const selected = options?.packages.find((p) => p.id === packageId)
  const sessions = data.total ?? Number(total)
  const changesGroup = !!options?.currentCategoryId && group !== options.currentCategoryId
  const usesPackage =
    selected?.procedureIds.every((id, n) => id === procedures[n]) && selected.procedureIds.length === procedures.length
  const limit = options?.maxOrderProcedures
  const exceedsLimit = limit != null && procedures.length > limit
  const blockedPackage = !!usesPackage && !!selected?.conditions.some((c) => !c.allowed)
  const signable =
    (!data.orderBase || duration) &&
    original &&
    (!packageId || selected?.available) &&
    procedures.length &&
    !exceedsLimit &&
    !blockedPackage &&
    diagnosis &&
    Number.isSafeInteger(sessions) &&
    sessions > 0 &&
    !options?.reviewRequired &&
    !changesGroup
  function resolve(decision: 'REUSE' | 'EXAM' | 'SIGN') {
    if (!reason.trim() || (decision === 'SIGN' && !signable) || (decision === 'REUSE' && !data.prior)) return
    const action =
      decision === 'EXAM'
        ? 'Chuyển chờ khám'
        : decision === 'REUSE'
          ? 'Dùng chỉ định còn hiệu lực'
          : 'Ký theo phiếu đã đối chiếu'
    ask({
      title: action + '?',
      message:
        row.patientCode +
        (decision === 'EXAM'
          ? ' · Lượt sẽ về hàng chờ khám.'
          : data.measured
            ? ' · Kiểm lại điều kiện trước khi phân giường.'
            : ' · Lượt vẫn cần xác nhận đo huyết áp.'),
      action,
      run: async () => {
        const sent = await control.send(
          data,
          {
            action: 'RESOLVE_ORDER_VERIFICATION',
            verificationId: data.id,
            verificationVersion: data.version,
            visitId: data.visitId,
            visitVersion: data.visitVersion,
            decision,
            reason: reason.trim(),
            ...(decision === 'REUSE' && data.prior
              ? { sourceOrderId: data.prior.orderId, sourceVersion: data.prior.version }
              : {}),
            ...(decision === 'SIGN' && options
              ? {
                  originalSeen: true,
                  order: {
                    historyRevision: options.historyRevision,
                    packageId: packageId || null,
                    diagnosisId: diagnosis,
                    total: sessions,
                    procedures,
                    ...(secondaryDiagnosisIds.length ? { secondaryDiagnosisIds } : {}),
                    ...(data.orderBase ? { orderScope: { ...data.orderBase, duration } } : {}),
                    ...(group ? { primaryGroupId: group } : {})
                  }
                }
              : {})
          },
          'Đã ghi kết quả xác minh.'
        )
        if (sent) draft(false)
      }
    })
  }
  return (
    <div className={s.body}>
      <div className={s.fields}>
        <h3>
          {row.patientName} · {row.patientCode}
        </h3>
        <p>
          {verificationLabel[data.kind]} · {data.source}
        </p>
        {data.orderUnavailable && (
          <p className={s.warning}>Hồ sơ cần đối chiếu trước khi ký. Có thể chuyển người bệnh sang chờ khám.</p>
        )}
        {data.kind === 'FORGOT_BOOK' && (
          <p>
            {data.prior
              ? 'Chỉ định gần nhất · ' + data.prior.methods.filter(Boolean).join(' · ')
              : 'Chưa có chỉ định còn hiệu lực để dùng lại.'}
          </p>
        )}
        <label>
          Căn cứ của bác sĩ
          <textarea
            value={reason}
            rows={2}
            maxLength={255}
            onChange={(e) => {
              note(e.target.value)
              draft(true)
            }}
          />
        </label>
        {options && (
          <section className={s.reviewFields} aria-label='Chỉ định theo phiếu'>
            <h3>Chỉ định theo phiếu</h3>
            <label className={s.reviewToggle}>
              <input
                type='checkbox'
                checked={original}
                onChange={(e) => {
                  seen(e.target.checked)
                  draft(true)
                }}
              />
              Đã đối chiếu phiếu gốc
            </label>
            <label>
              Gói điều trị
              <SearchSelect
                value={packageId}
                onChange={(e) => {
                  const id = e.target.value
                  const pkg = options.packages.find((p) => p.id === id)
                  setPackage(id)
                  if (pkg) {
                    setProcedures(pkg.procedureIds)
                    setTotal(String(pkg.defaultSessions ?? ''))
                  }
                  draft(true)
                }}
              >
                <option value=''>Không dùng gói</option>
                {options.packages.map((p) => (
                  <option key={p.id} value={p.id} disabled={!p.available}>
                    {p.name}
                  </option>
                ))}
              </SearchSelect>
            </label>
            <>
              <ol>
                {procedures.map((id) => (
                  <li key={id} className={s.line}>
                    <span>{options.methods.find((m) => m.procedureId === id)?.name}</span>
                    <button
                      onClick={() => {
                        setProcedures(procedures.filter((value) => value !== id))
                        draft(true)
                      }}
                    >
                      Bỏ
                    </button>
                  </li>
                ))}
              </ol>
              <label>
                Thêm thủ thuật
                <SearchSelect
                  value=''
                  onChange={(e) => {
                    setProcedures([...procedures, e.target.value])
                    draft(true)
                  }}
                >
                  <option value=''>Chọn thủ thuật trên phiếu</option>
                  {options.methods
                    .filter((m) => !procedures.includes(m.procedureId))
                    .map((m) => (
                      <option key={m.procedureId} value={m.procedureId}>
                        {m.name}
                      </option>
                    ))}
                </SearchSelect>
              </label>
            </>
            {options.primaryGroups.length > 0 && (
              <label>
                Nhóm bệnh chính
                <SearchSelect
                  value={group}
                  onChange={(e) => {
                    setGroup(e.target.value)
                    draft(true)
                  }}
                >
                  <option value=''>Chưa ghi nhóm bệnh</option>
                  {options.primaryGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </SearchSelect>
              </label>
            )}
            <label>
              Mã bệnh
              <SearchSelect
                value={diagnosis}
                onChange={(e) => {
                  setDiagnosis(e.target.value)
                  setSecondaryDiagnoses((ids) => ids.filter((id) => id !== e.target.value))
                  draft(true)
                }}
              >
                <option value=''>Chọn mã đã đối chiếu</option>
                {options.diagnoses.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} · {d.name}
                  </option>
                ))}
              </SearchSelect>
            </label>
            <SecondaryDiagnoses
              codes={options.diagnoses}
              ids={secondaryDiagnosisIds}
              primaryId={diagnosis}
              change={(ids) => {
                setSecondaryDiagnoses(ids)
                draft(true)
              }}
            />
            <label>
              Tổng số buổi
              <input
                type='number'
                min='1'
                readOnly={data.total !== null}
                value={data.total ?? total}
                onChange={(e) => {
                  setTotal(e.target.value)
                  draft(true)
                }}
              />
            </label>
            {data.orderBase && (
              <OrderScope
                value={duration}
                change={(v) => {
                  choose(v)
                  draft(true)
                }}
              />
            )}
            {options.reviewRequired && <p className={s.warning}>Cần rà chuỗi mã tại Bàn khám trước khi ký lượt này.</p>}
            {exceedsLimit && (
              <p className={s.warning} role='alert'>
                Đã chọn {procedures.length} mục. Tối đa {limit} mục theo chính sách.
              </p>
            )}
            {blockedPackage && <p className={s.warning}>Có thủ thuật đã chạm giới hạn.</p>}
            {changesGroup && <p className={s.warning}>Cần khám và rà nhóm bệnh trước khi ký đổi nhóm.</p>}
          </section>
        )}
        <div className={s.line}>
          <button disabled={control.busy || !reason.trim()} onClick={() => resolve('EXAM')}>
            Chuyển chờ khám
          </button>
          {data.prior && (
            <button
              className={buttons.primary}
              disabled={control.busy || !reason.trim()}
              onClick={() => resolve('REUSE')}
            >
              Dùng chỉ định còn hiệu lực
            </button>
          )}
          {options && (
            <button
              className={buttons.primary}
              disabled={control.busy || !reason.trim() || !signable}
              onClick={() => resolve('SIGN')}
            >
              Ký theo phiếu đã đối chiếu
            </button>
          )}
        </div>
      </div>
      {modal}
    </div>
  )
}
