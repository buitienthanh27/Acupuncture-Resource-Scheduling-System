import LoadingSkeleton from '../../components/LoadingSkeleton'
import SearchSelect from '../../components/SearchSelect'
import { useEffect, useRef, useState } from 'react'
import { ApiError, read, session } from '../resources/api'
import b from '../resources/Resources.module.css'
import { Commit, type Props } from './Controls'
import { messages, type Visit } from './desk'
import s from './Intake.module.css'

type Pair = [string, string]
interface Review {
  actorId: string
  epoch: string
  configVersion: number
  visitId: string
  version: number
  courseVersion: number
  orderVersion: number
  historyRevision: string
  historyChanged: boolean
  overrun: boolean
  blocked: boolean
  whole: boolean
  code: string
  decision: 'CONTINUE' | 'ADJUST' | null
  hold: string[]
  pairs: Pair[]
  possible: Pair[]
  methods: { id: string; name: string; code: string; version: number }[]
  items: {
    id: string
    name: string
    started: boolean
    retired: boolean
    limited: boolean
    versionId: string
    scope: string[]
  }[]
}
export function ReviewPanel({ ui, data, user, visit: v, back }: Props & { visit: Visit; back(): void }) {
  const [review, load] = useState<Review>(),
    [error, warn] = useState('')
  const [selected, set] = useState<Record<string, string>>({}),
    [pairs, permit] = useState<Pair[]>([])
  const [source, refer] = useState(''),
    [reason, note] = useState(''),
    [checked, confirm] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const path = 'visits/' + v.id + '/'
  const { expire } = ui
  useEffect(() => {
    let live = true
    void read<Review>(path + 'order-review?patientId=' + v.patientId)
      .then(async (r) => {
        const active = await session()
        if (!live) return
        if (
          r.actorId !== user.id ||
          active.id !== user.id ||
          active.csrfToken !== user.csrfToken ||
          r.epoch !== data.recoveryEpoch
        )
          return expire()
        if (
          r.visitId !== v.id ||
          r.version !== v.version ||
          r.courseVersion !== v.courseVersion ||
          r.configVersion !== data.configVersion
        )
          return warn(messages.STALE_REVISION!)
        load(r)
      })
      .catch((e) => {
        if (!live) return
        if (e instanceof ApiError && [401, 403].includes(e.status)) return expire()
        warn((e instanceof ApiError && messages[e.code]) || 'Chưa đọc được chỉ định.')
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
    data.recoveryEpoch,
    data.configVersion,
    expire
  ])
  useEffect(() => {
    heading.current?.focus()
  }, [review])
  const header = (
    <>
      <button type='button' onClick={back}>
        Quay lại lượt chờ
      </button>
      <div className={s.identity}>
        <span>
          {v.internalCode} · {v.birthYear ?? 'Chưa có năm sinh'}
        </span>
        <h2 tabIndex={-1} ref={heading}>
          {v.displayName}
        </h2>
        <p>Rà soát chỉ định{review && ' · Bản ' + review.orderVersion + ' · ' + review.code}</p>
      </div>
    </>
  )
  if (!review)
    return (
      <section>
        {header}
        {error ? (
          <>
            <p role='alert'>{error}</p>
            <button onClick={ui.reload}>Đóng và tải lại</button>
          </>
        ) : (
          <LoadingSkeleton variant='compact' label='Đang kiểm tra phiên bản…' />
        )}
      </section>
    )
  const r = review
  const replacements = Object.entries(selected)
    .filter(([, id]) => id)
    .map(([itemId, versionId]) => ({ itemId, versionId }))
  const scope = new Set(r.hold)
  for (const i of r.items) if (selected[i.id] || pairs.flat().includes(i.id)) i.scope.forEach((id) => scope.add(id))
  const canSubmit =
    scope.size > 0 &&
    !r.blocked &&
    checked &&
    source.trim() &&
    reason.trim() &&
    r.items.every((i) => !(i.retired || i.limited) || selected[i.id])
  const name = (id: string) => r.items.find((i) => i.id === id)?.name
  const describe = (id: string) => {
    const replacement = r.methods.find((m) => m.id === selected[id])
    return replacement ? name(id) + ' → ' + replacement.name + ' (bản ' + replacement.version + ')' : name(id)
  }
  return (
    <section>
      {header}
      {r.blocked && (
        <p role='alert' className={b.warning}>
          Cần đối chiếu hồ sơ trước khi duyệt lại.
        </p>
      )}
      {r.historyChanged && (
        <p className={b.warning}>Lịch sử đã thay đổi. Đối chiếu lại mã {r.code} và toàn bộ phần chưa bắt đầu.</p>
      )}
      {r.overrun && <p className={b.warning}>Lượt vượt số buổi cần được xác nhận riêng.</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!canSubmit) return
          void ui.send({
            path: path + 'review-order',
            reason: 'Rà soát lại chỉ định',
            message: v.internalCode + ' · Đã duyệt lại chỉ định',
            data: {
              patientId: v.patientId,
              version: v.version,
              courseId: v.courseId,
              courseVersion: v.courseVersion,
              orderVersion: r.orderVersion,
              historyRevision: r.historyRevision,
              source,
              clinicalReason: reason,
              replacements,
              scope: [...scope],
              approve: pairs,
              decision: r.decision
            }
          })
        }}
      >
        {r.items.map((i, n) => (
          <div key={i.id} className={s.method}>
            <strong>
              {n + 1}. {i.name}
            </strong>
            {i.started ? (
              <p>Đã bắt đầu · Giữ nguyên</p>
            ) : (
              <>
                <p className={i.retired || i.limited ? b.warning : undefined}>
                  {i.retired
                    ? 'Đã ngừng sử dụng'
                    : i.limited
                      ? 'Vượt giới hạn sử dụng'
                      : scope.has(i.id)
                        ? 'Chờ duyệt lại'
                        : 'Đã duyệt'}
                </p>
                <label className={b.field}>
                  Thủ thuật sau rà soát
                  <SearchSelect
                    value={selected[i.id] ?? ''}
                    onChange={(e) => {
                      set({ ...selected, [i.id]: e.target.value })
                      permit([])
                      confirm(false)
                    }}
                  >
                    <option value=''>{i.retired || i.limited ? 'Chọn thủ thuật thay thế' : 'Giữ nguyên'}</option>
                    {r.methods
                      .filter((m) => m.id !== i.versionId)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} · Bản {m.version}
                        </option>
                      ))}
                  </SearchSelect>
                </label>
              </>
            )}
          </div>
        ))}
        {r.pairs.some((pair) => pair.some((id) => scope.has(id))) && (
          <p className={b.warning}>Phê duyệt làm đồng thời cũ của cặp bị ảnh hưởng sẽ mất hiệu lực.</p>
        )}
        {user.roles.some((role) => role === 'OWNER' || role === 'ADMIN') &&
          !replacements.length &&
          r.possible.map((pair) => (
            <label key={pair.join()} className={s.tick}>
              <input
                type='checkbox'
                checked={pairs.includes(pair)}
                onChange={(e) => {
                  permit(e.target.checked ? [...pairs, pair] : pairs.filter((p) => p !== pair))
                  confirm(false)
                }}
              />
              Duyệt làm đồng thời {name(pair[0])} và {name(pair[1])}
            </label>
          ))}
        <p className={s.info} aria-live='polite'>
          {scope.size
            ? (r.whole ? 'Duyệt toàn bộ phần chưa bắt đầu' : 'Cần duyệt lại') +
              ' · ' +
              [...scope].map(describe).join(', ')
            : 'Chưa có mục cần duyệt lại.'}
        </p>
        {!!scope.size && (
          <>
            <label className={b.field}>
              Nguồn xác nhận
              <input required maxLength={120} value={source} onChange={(e) => refer(e.target.value)} />
            </label>
            <label className={b.field}>
              Căn cứ chuyên môn
              <textarea required rows={2} maxLength={500} value={reason} onChange={(e) => note(e.target.value)} />
            </label>
            <label className={s.tick}>
              <input type='checkbox' checked={checked} onChange={(e) => confirm(e.target.checked)} />
              {r.decision
                ? (r.decision === 'CONTINUE' ? 'Tiếp tục mã ' : 'Điều chỉnh sang mã ') +
                  r.code +
                  ' theo căn cứ đã đối chiếu cho lượt này'
                : 'Đã đối chiếu các mục cần duyệt cho đúng lượt này'}
            </label>
            <Commit ui={ui} disabled={!canSubmit}>
              Duyệt lại chỉ định
            </Commit>
          </>
        )}
      </form>
    </section>
  )
}
