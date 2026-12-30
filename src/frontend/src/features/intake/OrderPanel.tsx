import LoadingSkeleton from '../../components/LoadingSkeleton'
import SearchSelect from '../../components/SearchSelect'
import { useEffect, useRef, useState } from 'react'
import { ApiError, read, session } from '../resources/api'
import { Summary } from '../resources/Panel'
import b from '../resources/Resources.module.css'
import { Commit, type Props } from './Controls'
import { date, hour, messages, type Visit } from './desk'
import s from './Intake.module.css'

interface Option {
  id: string
  code: string
  version: number
  name: string
}
interface Rule {
  procedureId: string
  methodCount: number
  limit: number
  proposed: number
  inProgress: number
  allowed: boolean
  reason: string | null
  returnEligibleAt: number | null
  opensNextCycle: boolean
}
interface Options {
  actorId: string
  visitId: string
  version: number
  courseVersion: number
  epoch: string
  configVersion: number
  historyRevision: string
  packages: (Option & {
    procedureIds: string[]
    sequence: string
    defaultSessions: number | null
    available: boolean
    conditions: Rule[]
  })[]
  methods: (Option & {
    procedureId: string
    totalMinutes: number
    steps: { stepKind: string; durationMinutes: number }[]
  })[]
  diagnoses: Option[]
  policyVersion: number
  returnDays: number
  reviewAfter: number
  reviewRequired: boolean
  timeline: {
    visitId: string
    primaryCode: string
    catalogVersion: number | null
    completedAt: number
    source: string | null
    employeeId: string | null
  }[]
  consecutive: number
  lastCode: string | null
  previous: { from: number; employeeId: string; code: string; source: string } | null
}
const steps: Record<string, string> = {
  SETUP_DIRECT: 'Chuẩn bị',
  DIRECT: 'Trực tiếp',
  MACHINE_RUN: 'Chạy máy',
  CLOSEOUT: 'Kết thúc'
}
const explain: Record<string, string> = {
  ALTERNATIVE_REQUIRED: 'Chưa có thủ thuật khác hoàn tất sau lần gần nhất. Chưa có mốc quay lại.',
  HISTORY_REVIEW: 'Cần đối chiếu lịch sử trước khi duyệt.',
  IN_PROGRESS: 'Đang có lần thực hiện chưa kết thúc.',
  ORDER_EXCEEDS_LIMIT: 'Số lần trong chỉ định vượt giới hạn. Cần rà soát chỉ định.',
  WAIT_AFTER_ALTERNATIVE: 'Chưa đủ thời gian từ lúc hoàn tất thủ thuật khác.'
}
export function MethodEligibilityPanel({ rule: r, name, days }: { rule: Rule; name: string; days: number }) {
  return (
    <div className={r.allowed ? s.condition : b.warning}>
      <strong>
        {name} · {r.methodCount}/{r.limit} lần
      </strong>
      <p>
        Đang làm {r.inProgress} · Chỉ định thêm {r.proposed} lần
      </p>
      <p>
        {r.allowed
          ? r.opensNextCycle
            ? 'Đủ điều kiện quay lại theo dữ liệu vừa kiểm.'
            : 'Đủ điều kiện theo dữ liệu vừa kiểm.'
          : (explain[r.reason ?? ''] ?? 'Cần rà soát.')}
      </p>
      {r.reason === 'WAIT_AFTER_ALTERNATIVE' && r.returnEligibleAt && (
        <p>
          Đủ {days} ngày lúc {hour(r.returnEligibleAt)} ngày {date(r.returnEligibleAt)}. Đọc lại trước khi duyệt.
        </p>
      )}
    </div>
  )
}
export function OrderPanel({ ui, data, user, visit: v, back }: Props & { visit: Visit; back(): void }) {
  const [options, load] = useState<Options>(),
    [error, warn] = useState(''),
    [retry, again] = useState(0)
  const [result, record] = useState('')
  const [packageId, choose] = useState(''),
    [total, count] = useState(''),
    [allowReorder, permit] = useState(false)
  const [stage, show] = useState<'package' | 'diagnosis'>('package')
  const [diagnosisId, select] = useState(''),
    [employeeId, staff] = useState(''),
    [source, refer] = useState('')
  const [clinicalReason, why] = useState(''),
    [decision, decide] = useState(''),
    [reason, note] = useState(''),
    [evidence, proof] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const { expire } = ui
  useEffect(() => {
    heading.current?.focus()
  }, [stage, options])
  const path = 'visits/' + v.id + '/'
  useEffect(() => {
    let live = true
    warn('')
    void read<Options>(path + 'order-options?patientId=' + v.patientId)
      .then(async (o) => {
        const latest = await session()
        if (!live) return
        if (
          o.actorId !== user.id ||
          latest.id !== user.id ||
          latest.csrfToken !== user.csrfToken ||
          o.epoch !== data.recoveryEpoch
        )
          return expire()
        if (
          o.visitId !== v.id ||
          o.version !== v.version ||
          o.courseVersion !== v.courseVersion ||
          o.configVersion !== data.configVersion
        )
          return warn(messages.STALE_REVISION!)
        load(o)
      })
      .catch((e) => {
        if (!live) return
        if (e instanceof ApiError && [401, 403].includes(e.status)) return expire()
        warn((e instanceof ApiError && messages[e.code]) || 'Chưa đọc được điều kiện hiện tại.')
      })
    return () => {
      live = false
    }
  }, [
    path,
    v.patientId,
    v.id,
    v.version,
    v.courseVersion,
    user.id,
    user.csrfToken,
    data.configVersion,
    data.recoveryEpoch,
    retry,
    expire
  ])
  const completing = v.state === 'IN_INITIAL_EXAM'
  const external = v.state === 'PENDING_EXTERNAL'
  const header = (
    <>
      <button type='button' onClick={stage === 'diagnosis' ? () => show('package') : back}>
        {stage === 'diagnosis' ? 'Quay lại gói và thủ thuật' : 'Quay lại lượt chờ'}
      </button>
      <div className={s.identity}>
        <span>
          {v.internalCode} · {v.birthYear ?? 'Chưa có năm sinh'}
        </span>
        <h2>{v.displayName}</h2>
        <p>
          {external ? 'Xác minh y lệnh ngoài' : completing ? 'Kết thúc khám và lập chỉ định' : 'Bổ sung chỉ định'} ·{' '}
          {hour(v.arrivedAt)}
        </p>
      </div>
    </>
  )
  if (!options)
    return (
      <section>
        {header}
        {error ? (
          <>
            <p role='alert'>{error}</p>
            <button onClick={() => again(retry + 1)}>Đọc lại</button>
            <button onClick={ui.reload}>Đóng và tải lại</button>
          </>
        ) : (
          <LoadingSkeleton variant='detail' label='Đang kiểm tra lịch sử…' />
        )}
      </section>
    )
  const o = options,
    pkg = o.packages.find((p) => p.id === packageId)
  const valid =
    pkg?.available &&
    pkg.conditions.length > 0 &&
    pkg.conditions.every((r) => r.allowed) &&
    Number.isSafeInteger(+total) &&
    +total > 0
  const diagnosis = o.diagnoses.find((d) => d.id === diagnosisId)
  const ready =
    valid &&
    (!completing || (v.examId && result.trim())) &&
    diagnosis &&
    employeeId &&
    clinicalReason.trim() &&
    source.trim() &&
    (!o.reviewRequired || (decision && reason.trim() && evidence.trim()))
  if (stage === 'package')
    return (
      <section>
        {header}
        <h3 tabIndex={-1} ref={heading}>
          1 · Gói và thủ thuật
        </h3>
        <label className={b.field}>
          Gói đã duyệt
          <SearchSelect
            value={packageId}
            onChange={(e) => {
              const p = o.packages.find((r) => r.id === e.target.value)
              choose(e.target.value)
              permit(false)
              count(String(v.total ?? p?.defaultSessions ?? ''))
            }}
          >
            <option value=''>Chọn gói theo chỉ định</option>
            {o.packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · Bản {p.version}
              </option>
            ))}
          </SearchSelect>
        </label>
        {!o.packages.length && <p className={b.warning}>Chưa có gói được duyệt.</p>}
        {pkg && (
          <>
            <label className={b.field}>
              Số buổi được duyệt
              <input
                type='number'
                min={1}
                step={1}
                value={total}
                readOnly={v.total !== null}
                onChange={(e) => count(e.target.value)}
              />
            </label>
            <p>
              Gói đề xuất {pkg.defaultSessions ?? '—'} buổi · Đã tính {v.completed} buổi
            </p>
            {!pkg.available && (
              <p className={b.warning}>Gói thiếu thủ thuật đang hiệu lực. Cần rà soát trước khi duyệt.</p>
            )}
            {pkg.procedureIds.map((id, i) => {
              const m = o.methods.find((r) => r.procedureId === id)
              return m ? (
                <div key={i} className={s.method}>
                  <strong>
                    {i + 1}. {m.name} · Bản {m.version} · {m.totalMinutes} phút
                  </strong>
                  <p>
                    {m.steps
                      .map((a) => (steps[a.stepKind] ?? a.stepKind) + ' ' + a.durationMinutes + ' phút')
                      .join(' · ')}
                  </p>
                </div>
              ) : null
            })}
            {pkg.sequence === 'FLEXIBLE' ? (
              <label className={s.tick}>
                <input type='checkbox' checked={allowReorder} onChange={(e) => permit(e.target.checked)} />Y lệnh cho
                phép thay đổi thứ tự
              </label>
            ) : (
              <p>Thứ tự cố định theo chỉ định.</p>
            )}
            <h3>Điều kiện thủ thuật · Chính sách {o.policyVersion}</h3>
            {pkg.conditions.map((r) => (
              <MethodEligibilityPanel
                rule={r}
                name={o.methods.find((m) => m.procedureId === r.procedureId)!.name}
                days={o.returnDays}
                key={r.procedureId}
              />
            ))}
            <button
              onClick={() => {
                load(undefined)
                choose('')
                permit(false)
                select('')
                staff('')
                refer('')
                why('')
                decide('')
                note('')
                proof('')
                again(retry + 1)
              }}
            >
              Đọc lại điều kiện
            </button>
            <button className={b.primary} disabled={!valid} onClick={() => show('diagnosis')}>
              Tiếp tục xác nhận mã bệnh
            </button>
          </>
        )}
      </section>
    )
  return (
    <section>
      {header}
      <h3 ref={heading} tabIndex={-1}>
        2 · Mã bệnh và xác nhận
      </h3>
      <Summary
        rows={[
          ['Gói', pkg?.name],
          ['Số buổi', total],
          ['Thứ tự', allowReorder ? 'Được phép thay đổi' : 'Cố định']
        ]}
      />
      {o.previous && (
        <div className={s.method}>
          <strong>Đã xác nhận · {o.previous.code}</strong>
          <p>
            {date(o.previous.from)} ·{' '}
            {data.examiners.find((e) => e.id === o.previous?.employeeId)?.name ?? 'Theo hồ sơ'} · {o.previous.source}
          </p>
        </div>
      )}
      {!!o.timeline.length && (
        <details className={s.compare}>
          <summary>Lịch sử mã bệnh · {o.timeline.length} lượt</summary>
          {o.timeline.map((t) => (
            <div key={t.visitId}>
              <strong>
                {date(t.completedAt)} · {t.primaryCode} ·{' '}
                {t.catalogVersion ? 'Bản ' + t.catalogVersion : 'Chưa rõ phiên bản'}
              </strong>
              <span>
                {data.examiners.find((e) => e.id === t.employeeId)?.name ?? 'Chưa rõ người xác nhận'} ·{' '}
                {t.source ?? 'Chưa rõ nguồn'}
              </span>
            </div>
          ))}
        </details>
      )}
      <p className={o.reviewRequired ? b.warning : s.info}>
        {o.lastCode ? o.lastCode + ' · ' + o.consecutive + ' lượt hoàn tất liên tiếp' : 'Chưa có lượt hoàn tất'}.
        {o.reviewRequired ? ' Cần rà soát riêng cho lượt này.' : ' Ngưỡng rà soát ' + o.reviewAfter + ' lượt.'}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!ready) return
          void ui.send({
            path: path + 'confirm-order',
            data: {
              patientId: v.patientId,
              courseId: v.courseId,
              version: v.version,
              courseVersion: v.courseVersion,
              historyRevision: o.historyRevision,
              packageId,
              total: Number(total),
              employeeId,
              diagnosisId,
              source,
              clinicalReason,
              allowReorder,
              ...(completing ? { exam: { examId: v.examId, result } } : {}),
              externalVerified: external,
              review: o.reviewRequired ? { decision, reason, source: evidence } : null
            },
            reason: external ? 'Xác minh y lệnh ngoài' : 'Xác nhận chỉ định',
            message: v.internalCode + ' · Đã vào hàng chờ giường'
          })
        }}
      >
        <label className={b.field}>
          Mã bệnh chính
          <SearchSelect
            required
            value={diagnosisId}
            onChange={(e) => {
              select(e.target.value)
              decide('')
              note('')
              proof('')
            }}
          >
            <option value=''>Chọn theo hồ sơ</option>
            {o.diagnoses.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} · {d.name} · Bản {d.version}
              </option>
            ))}
          </SearchSelect>
        </label>
        <label className={b.field}>
          Người xác nhận chuyên môn
          <SearchSelect required value={employeeId} onChange={(e) => staff(e.target.value)}>
            <option value=''>Chọn người xác nhận</option>
            {data.examiners.map((e) => (
              <option key={e.id} value={e.id}>
                {e.code} · {e.name}
              </option>
            ))}
          </SearchSelect>
        </label>
        <label className={b.field}>
          {external ? 'Tham chiếu y lệnh ngoài' : 'Nguồn xác nhận'}
          <input required value={source} maxLength={external ? 64 : 120} onChange={(e) => refer(e.target.value)} />
        </label>
        {completing && (
          <label className={b.field}>
            Kết quả khám
            <textarea required value={result} rows={2} maxLength={1500} onChange={(e) => record(e.target.value)} />
          </label>
        )}
        <label className={b.field}>
          Căn cứ chuyên môn
          <textarea required value={clinicalReason} rows={2} maxLength={500} onChange={(e) => why(e.target.value)} />
        </label>
        {o.reviewRequired && (
          <>
            <h3>Rà soát riêng cho lượt hiện tại</h3>
            <label className={b.field}>
              Quyết định
              <select required value={decision} onChange={(e) => decide(e.target.value)}>
                <option value=''>Chọn quyết định</option>
                <option value='CONTINUE'>Giữ mã đúng thực tế</option>
                <option value='ADJUST'>Điều chỉnh theo hồ sơ</option>
              </select>
            </label>
            <label className={b.field}>
              Nguồn rà soát
              <input required value={evidence} maxLength={120} onChange={(e) => proof(e.target.value)} />
            </label>
            <label className={b.field}>
              Lý do rà soát
              <textarea required rows={2} value={reason} maxLength={500} onChange={(e) => note(e.target.value)} />
            </label>
          </>
        )}
        <label className={s.tick}>
          <input required type='checkbox' />
          {external ? 'Đã xác minh y lệnh ngoài và thông tin trên' : 'Đã đối chiếu chỉ định cho đúng lượt này'}
        </label>
        <p>Chuyển sang chờ giường. Chưa giữ giường hoặc cộng buổi.</p>
        <Commit ui={ui} disabled={!ready}>
          Xác nhận chỉ định
        </Commit>
      </form>
    </section>
  )
}
