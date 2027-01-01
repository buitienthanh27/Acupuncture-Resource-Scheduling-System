import type { ScanPreview } from '../../types/patientIdentity.type'
import LocalDateField from '../../components/LocalDateField'
import { useLayoutEffect, useRef, useState } from 'react'
import usePatientFieldErrors from '../../hooks/usePatientFieldErrors'
import type { PatientDraft as Draft } from '../../types/patient.type'
import { useDrawer } from '../../hooks/useConfirmation'
import { useEditorState } from '../account/EditorMemory'
import { ApiError } from '../resources/api'
import type { Session } from '../resources/resources'
import { deskPost, deskProblem, displayDay, localDay, type DeskState, type Review } from './web-desk'
import base from '../resources/Resources.module.css'
import s from './WebDesk.module.css'

const empty: Draft = { displayName: '', phone: '', birthYear: '', birthDate: '', unknown: false }

export function WebPatientForm({
  scan,
  user,
  state,
  term,
  arrive,
  busy,
  close,
  save,
  lookup,
  canLookup,
  canReceive
}: {
  scan?: ScanPreview | undefined
  user: Session
  state: DeskState
  term: string
  arrive: boolean
  busy: boolean
  close: () => void
  save: (draft: object, arrive: boolean) => Promise<boolean>
  lookup: (id: string) => void
  canLookup: boolean
  canReceive: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null),
    running = useRef(false)
  const nameField = useRef<HTMLInputElement>(null)
  const [draft, set, restored] = useEditorState<Draft>('patients-create-draft', {
    ...empty,
    birthDate: scan?.fields.birthDate ?? '',
    displayName: scan?.fields.displayName ?? (/\p{L}/u.test(term) ? term : '')
  })
  const [number, setNumber] = useState(scan?.fields.nationalId ?? '')
  const [review, setReview] = useState<Review | null>(scan?.review ?? null),
    [seen, setSeen] = useState(scan?.review.items.length ?? 0)
  const [matchedNumber, foundNumber] = useState(scan?.review.items.some((p) => p.numberMatched) ?? false)
  const [notice, report] = useState(''),
    [loading, wait] = useState(false)
  const [fileOnly, setFileOnly] = useEditorState('patients-create-file-only', !arrive)
  const drawer = useDrawer(ref, busy || loading, close, restored)
  // Open before focusing a preloaded QR match. Otherwise the reader's second Enter hits Close.
  useLayoutEffect(() => {
    const dialog = ref.current!,
      trigger = document.activeElement
    dialog.showModal()
    nameField.current?.focus({ preventScroll: true })
    return () => {
      dialog.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])
  const reviewPanel = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (!review?.items.length || loading) return
    reviewPanel.current?.focus({ preventScroll: true })
    reviewPanel.current?.scrollIntoView({ block: 'start' })
  }, [review, loading])
  function resetReview() {
    setReview(null)
    setSeen(0)
    foundNumber(false)
    report('')
  }
  function edit<K extends keyof Draft>(key: K, value: Draft[K]) {
    set((current) => ({ ...current, [key]: value }))
    resetReview()
  }
  const identity = {
    displayName: draft.displayName.trim(),
    phone: draft.phone.trim() || undefined,
    birthYear: !draft.unknown && !draft.birthDate && draft.birthYear ? Number(draft.birthYear) : undefined,
    birthDate: !draft.unknown && draft.birthDate ? draft.birthDate : undefined,
    nationalId: number || undefined
  }
  const today = localDay.format(state.now)
  const { field, errors, touched, prefix, invalid: missing } = usePatientFieldErrors(draft, number, today)
  const error = (key: keyof typeof errors) =>
    touched[key] && errors[key] ? (
      <span className={s.fieldError} id={prefix + key} role='alert'>
        {errors[key]}
      </span>
    ) : null
  async function prepare(cursor?: string) {
    if (running.current || missing) return
    running.current = true
    wait(true)
    report('')
    try {
      const next = await deskPost<Review>(user, 'patients/duplicate-review', { ...identity, cursor })
      setReview(next)
      setSeen((count) => (cursor ? count : 0) + next.items.length)
      foundNumber((previous) => (!!cursor && previous) || next.items.some((row) => row.numberMatched))
      return next
    } catch (e) {
      if (e instanceof ApiError && [403, 409].includes(e.status)) {
        setReview(null)
        setSeen(0)
        foundNumber(false)
      }
      report(deskProblem(e))
    } finally {
      running.current = false
      wait(false)
    }
  }
  function write(proof?: string | null) {
    const submit = async () => {
      const saved = await save(
        {
          ...identity,
          identityChecked: true,
          unknownYear: draft.unknown || undefined,
          reviewProof: proof ?? undefined
        },
        !fileOnly
      )
      if (saved) drawer.mark(false)
      else if (proof) {
        setReview(null)
        setSeen(0)
      }
    }
    if (seen)
      drawer.ask({
        title: 'Xác nhận người bệnh khác',
        message: `Đã mở ${seen.toLocaleString('vi-VN')} hồ sơ để đối chiếu. Xác nhận thông tin đang nhập thuộc về một người khác.`,
        action: fileOnly ? 'Lưu hồ sơ' : 'Tạo và tiếp nhận',
        run: () => void submit()
      })
    else void submit()
  }
  const matched = review?.items.find((row) => row.numberMatched)
  const year = identity.birthDate?.slice(0, 4) ?? identity.birthYear
  const otherYear = matched?.birthDate?.slice(0, 4) ?? matched?.birthYear
  const fullDate = identity.birthDate && matched?.birthDate
  const nameKey = (name: string) => name.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi')
  const differences = matched
    ? [
        {
          label: 'Họ tên',
          draft: identity.displayName,
          saved: matched.displayName,
          different: nameKey(identity.displayName) !== nameKey(matched.displayName)
        },
        {
          label: fullDate ? 'Ngày sinh' : 'Năm sinh',
          draft: identity.birthDate ? displayDay(identity.birthDate) : (year ?? 'Chưa rõ'),
          saved: matched.birthDate ? displayDay(matched.birthDate) : (otherYear ?? 'Chưa rõ'),
          different: fullDate
            ? identity.birthDate !== matched.birthDate
            : !!year && !!otherYear && String(year) !== String(otherYear)
        }
      ]
    : []
  const count = differences.filter((row) => row.different).length
  function revise() {
    resetReview()
    requestAnimationFrame(() => nameField.current?.focus())
  }
  function chooseExisting(code: string, verify = false) {
    drawer.ask({
      title: verify ? 'Xác minh đúng người bệnh?' : 'Mở hồ sơ đã có?',
      message:
        (verify ? 'Chỉ tiếp tục nếu đã kiểm tra giấy tờ và xác minh đúng người của hồ sơ ' + code + '. ' : '') +
        'Nháp tạo mới sẽ bị bỏ. Hồ sơ cũ giữ nguyên, chưa mở lượt tiếp nhận.',
      action: verify ? 'Đã xác minh, mở hồ sơ' : 'Mở hồ sơ',
      run: () => lookup(code)
    })
  }
  const closed = !fileOnly && (!state.accepting || !state.windowKey)
  return (
    <dialog ref={ref} {...drawer.bind} className={s.drawer} aria-labelledby='web-patient-title'>
      <form
        onKeyDown={(e) => {
          // A reader can emit CR followed by LF. Require an explicit save action.
          if (scan && e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault()
        }}
        onSubmit={(e) => {
          e.preventDefault()
          if (busy || loading || missing || closed || matchedNumber || review?.cursor) return
          if (review?.proof || !canLookup) {
            write(review?.proof)
            return
          }
          void prepare().then((value) => {
            if (value?.proof && !value.items.length) write(value.proof)
          })
        }}
      >
        <header className={s.panelHeader}>
          <div>
            <h2 id='web-patient-title'>
              {matched ? 'Đối chiếu bệnh nhân' : fileOnly ? 'Tạo hồ sơ bệnh nhân' : 'Tạo và tiếp nhận'}
            </h2>
            <p>
              {matched
                ? 'Hồ sơ ' + matched.internalCode
                : fileOnly
                  ? 'Lưu vào Danh sách bệnh nhân'
                  : 'Lưu hồ sơ và ghi nhận có mặt tại quầy'}
            </p>
          </div>
          <button type='button' onClick={drawer.leave} disabled={busy || loading}>
            Đóng
          </button>
        </header>
        <div className={s.drawerBody}>
          {scan && !restored && !matched && (
            <p role='status' className={s.subtle}>
              Đã đọc QR · Kiểm tra thông tin trước khi lưu.
            </p>
          )}
          {restored && (
            <p role='status' className={s.subtle}>
              Đã khôi phục nháp. Nhập lại số căn cước nếu cần và đối chiếu trước khi lưu.
            </p>
          )}
          <fieldset hidden={!!review && seen > 0} disabled={busy || loading}>
            <div>
              <label>
                Họ và tên
                <input
                  ref={nameField}
                  {...field('name')}
                  required
                  maxLength={120}
                  value={draft.displayName}
                  onChange={(e) => edit('displayName', e.target.value)}
                />
              </label>
              {error('name')}
            </div>
            <div>
              <label>
                Điện thoại <small>Không bắt buộc</small>
                <input
                  {...field('phone')}
                  type='tel'
                  maxLength={30}
                  value={draft.phone}
                  onChange={(e) => edit('phone', e.target.value)}
                />
              </label>
              {error('phone')}
            </div>
            <label className={s.check}>
              <input type='checkbox' checked={draft.unknown} onChange={(e) => edit('unknown', e.target.checked)} /> Chưa
              rõ năm sinh
            </label>
            {!draft.unknown && (
              <div>
                <div className={s.fields}>
                  <label>
                    Ngày sinh
                    <LocalDateField
                      {...field('birth')}
                      type='date'
                      min='1900-01-01'
                      max={today}
                      disabled={!!draft.birthYear}
                      value={draft.birthDate}
                      onValue={(value) => edit('birthDate', value)}
                    />
                  </label>
                  <label>
                    Năm sinh
                    <input
                      {...field('birth')}
                      type='number'
                      min={1900}
                      max={today.slice(0, 4)}
                      disabled={!!draft.birthDate}
                      value={draft.birthYear}
                      onChange={(e) => edit('birthYear', e.target.value)}
                    />
                  </label>
                </div>
                {error('birth')}
              </div>
            )}
            {canLookup && (
              <div>
                <label>
                  Số căn cước <small>Không bắt buộc</small>
                  <input
                    {...field('number')}
                    inputMode='numeric'
                    autoComplete='off'
                    value={number}
                    pattern='[0-9]{12}'
                    maxLength={12}
                    onChange={(e) => {
                      setNumber(e.target.value)
                      resetReview()
                    }}
                  />
                </label>
                {error('number')}
              </div>
            )}
          </fieldset>
          <section ref={reviewPanel} className={s.reviewPanel} tabIndex={-1} aria-label='Đối chiếu hồ sơ nghi trùng'>
            {notice && (
              <p role='alert' className={s.warning}>
                {notice}
              </p>
            )}
            {matched && (
              <div className={s.identityReview}>
                <div className={s.warning} role='status'>
                  <strong>Trùng số căn cước</strong>
                  <p>
                    {count ? 'Có ' + count + ' thông tin khác nhau. ' : ''}Kiểm tra giấy tờ trước khi dùng hồ sơ đã có.
                  </p>
                </div>
                <table aria-label='So sánh thông tin nhận diện'>
                  <thead>
                    <tr>
                      <th>Thông tin</th>
                      <th>Đang nhập</th>
                      <th>Đã lưu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {differences.map((row) => (
                      <tr key={row.label} data-different={row.different}>
                        <th scope='row'>
                          {row.label}
                          {row.different && <small>Khác</small>}
                        </th>
                        <td>{row.draft}</td>
                        <td>{row.saved}</td>
                      </tr>
                    ))}
                    <tr>
                      <th scope='row'>Căn cước</th>
                      <td colSpan={2}>Trùng khớp</td>
                    </tr>
                  </tbody>
                </table>
                <p className={s.subtle}>Không thể tạo thêm hồ sơ với số này.</p>
              </div>
            )}
            {matchedNumber && !matched && (
              <p className={s.warning}>Số căn cước trùng ở trang trước. Quay lại trang đầu để đối chiếu.</p>
            )}
            {review &&
              seen > 0 &&
              (!matched || review.items.length > 1 || !!review.cursor || seen > review.items.length) && (
                <>
                  {!matched && (
                    <div className={s.reviewSummary}>
                      <button type='button' disabled={loading || busy} onClick={revise}>
                        Sửa thông tin
                      </button>
                      <small>Thông tin đang nhập</small>
                      <strong>{identity.displayName}</strong>
                      <span>
                        {identity.birthDate
                          ? displayDay(identity.birthDate)
                          : (identity.birthYear ?? 'Chưa rõ năm sinh')}
                        {identity.phone && ' · •••• ' + identity.phone.slice(-4)}
                      </span>
                    </div>
                  )}
                  <h3>{matched ? 'Hồ sơ khác cần đối chiếu' : 'Hồ sơ cần đối chiếu'}</h3>
                  {seen > 1 && (
                    <p role='status'>
                      Đã mở {seen.toLocaleString('vi-VN')} hồ sơ
                      {review.cursor ? ' · Còn hồ sơ' : ' · Đã đến trang cuối'}
                    </p>
                  )}
                  <ul className={s.reviewList}>
                    {review.items
                      .filter((p) => !p.numberMatched)
                      .map((p) => {
                        const entered = identity.birthDate?.slice(0, 4) ?? identity.birthYear
                        const known = p.birthDate?.slice(0, 4) ?? p.birthYear
                        const differs =
                          identity.birthDate && p.birthDate
                            ? identity.birthDate !== p.birthDate
                            : !!entered && !!known && String(entered) !== String(known)
                        return (
                          <li key={p.id}>
                            <div>
                              <strong>{p.displayName}</strong>
                              <small>
                                {p.internalCode} ·{' '}
                                {p.birthDate ? displayDay(p.birthDate) : (p.birthYear ?? 'Chưa rõ năm sinh')}
                                {p.phoneTail && ` · •••• ${p.phoneTail}`}
                              </small>
                              {differs && <small className={s.mismatch}>Thông tin ngày sinh khác</small>}
                            </div>
                            <button
                              type='button'
                              disabled={busy || loading || matchedNumber}
                              onClick={() => chooseExisting(p.internalCode)}
                            >
                              Chọn hồ sơ
                            </button>
                          </li>
                        )
                      })}
                  </ul>
                  {seen > review.items.length && (
                    <button type='button' disabled={loading || busy} onClick={() => void prepare()}>
                      Về trang đầu
                    </button>
                  )}
                </>
              )}
          </section>
          {closed && (
            <div className={s.warning}>
              <p>Ca đã ngừng nhận. Anh/chị có thể lưu hồ sơ để tiếp nhận sau.</p>
              <button type='button' disabled={busy || loading} onClick={() => setFileOnly(true)}>
                Chuyển sang chỉ lưu hồ sơ
              </button>
            </div>
          )}
        </div>
        <footer className={s.panelHeader}>
          {matched ? (
            <>
              <button type='button' disabled={loading || busy} onClick={revise}>
                Sửa thông tin vừa nhập
              </button>
              <button
                type='button'
                className={base.primary}
                disabled={busy || loading}
                onClick={() => chooseExisting(matched.internalCode, count > 0)}
              >
                Kiểm tra hồ sơ đã có
              </button>
            </>
          ) : (
            <button type='button' disabled={busy || loading} onClick={drawer.leave}>
              Hủy
            </button>
          )}
          {review?.cursor && (
            <button
              type='button'
              className={base.primary}
              disabled={loading || busy}
              onClick={() => void prepare(review.cursor!)}
            >
              Xem trang tiếp
            </button>
          )}
          <button
            hidden={!!matched}
            type='submit'
            className={review?.cursor ? '' : base.primary}
            disabled={busy || loading || missing || closed || matchedNumber || !!review?.cursor}
          >
            {loading
              ? 'Đang đối chiếu…'
              : busy
                ? 'Đang lưu…'
                : review?.proof || !canLookup
                  ? fileOnly
                    ? 'Lưu hồ sơ'
                    : 'Tạo và tiếp nhận'
                  : 'Kiểm tra và lưu'}
          </button>
          {!matched && fileOnly && arrive && canReceive && state.accepting && (
            <button type='button' disabled={busy || loading} onClick={() => setFileOnly(false)}>
              Quay lại tiếp nhận
            </button>
          )}
        </footer>
      </form>
      {drawer.modal}
    </dialog>
  )
}
