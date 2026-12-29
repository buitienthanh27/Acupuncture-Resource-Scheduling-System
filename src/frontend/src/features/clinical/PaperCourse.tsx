import AssignRecordCheck from '../../components/AssignRecordCheck'
import LocalDateField from '../../components/LocalDateField'
import SearchSelect from '../../components/SearchSelect'
import { useEffect, useId, useState, type FormEvent } from 'react'
import { useConfirmation } from '../../hooks/useConfirmation'
import medicalRecordApi from '../../apis/medical-record.api'
import useClosurePaperDetail from '../../hooks/useClosurePaperDetail'
import type { ClosureWorkRow as Row } from '../../types/medical-record.type'
import { Action } from './Workspace'
import { ClosureDetails, ClosureFields, ClosureWait, closureLabel, dateLabel } from '../../components/CourseClosure'
import type { ClosureOutcome, Control, Detail, Job } from './types'
import s from './Clinical.module.css'
import r from '../../components/CourseRecord/CourseRecord.module.css'

const labels = {
  CHECK: 'Kiểm giữa đợt',
  OPEN: 'Đợt đang mở',
  PAPER: 'Đã ghi theo giấy',
  CORRECTION_REQUESTED: 'Hồ sơ yêu cầu sửa',
  REVIEW_PENDING: 'Chờ Hồ sơ kiểm lại'
}

export function PaperCourse({
  viewer,
  control,
  draft,
  leave,
  canAssignCheck,
  jobs = []
}: {
  canAssignCheck?: boolean
  viewer: string
  control: Control
  jobs?: Job[]
  draft: (value: boolean) => void
  leave: (next: () => void) => void
}) {
  const list = useId()
  const patients = new Map(jobs.filter((j) => j.patientCode).map((j) => [j.patientCode, j.patientName]))
  const [code, change] = useState('')
  const [search, query] = useState({ code: '', revision: 0 })
  const [rows, setRows] = useState<Row[]>()
  const [selected, select] = useState<Row>()
  const [error, fail] = useState('')
  useEffect(() => {
    if (!search.code) return
    const abort = new AbortController()
    void medicalRecordApi
      .getClosureWork(viewer, search.code, abort.signal)
      .then((data) => {
        if (!abort.signal.aborted) setRows(data)
      })
      .catch(() => {
        if (!abort.signal.aborted) fail('Chưa tra được đợt. Kiểm tra kết nối và quyền rồi thử lại.')
      })
    return () => abort.abort()
  }, [search, viewer])
  const visitId = selected?.visitId
  const paper = useClosurePaperDetail(viewer, visitId)
  function start(event: FormEvent) {
    event.preventDefault()
    if (!code.trim()) return
    leave(() => {
      select(undefined)
      paper.clear()
      setRows(undefined)
      fail('')
      query({ code: code.trim(), revision: search.revision + 1 })
    })
  }
  function pick(row?: Row) {
    if (row === selected) return
    leave(() => {
      fail('')
      if (row?.visitId !== visitId) paper.clear()
      select(row)
      draft(false)
    })
  }
  function refresh() {
    select(undefined)
    paper.clear()
    draft(false)
    setRows(undefined)
    query({ ...search, revision: search.revision + 1 })
  }
  return (
    <div className={s.split} data-selected={!!selected}>
      <section className={s.list} aria-label={canAssignCheck ? 'Hồ sơ điều trị' : 'Đợt theo giấy kết thúc'}>
        <div className={s.head}>
          <h2>Tra cứu theo mã bệnh nhân</h2>
        </div>
        <form className={r.paperSearch} onSubmit={start}>
          <label>
            Mã bệnh nhân
            <input
              list={list}
              autoComplete='off'
              value={code}
              onChange={(e) => change(e.target.value)}
              maxLength={32}
              disabled={control.busy}
            />
          </label>
          <datalist id={list}>
            {Array.from(patients, ([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </datalist>
          <Action type='submit' busy={control.busy} disabled={!code.trim()}>
            Tìm đợt
          </Action>
        </form>
        {search.code && !rows && !error && (
          <p className={s.empty} role='status'>
            Đang tải các đợt…
          </p>
        )}
        {rows?.length === 0 && <p className={s.empty}>Không tìm thấy đợt phù hợp trong phạm vi quyền.</p>}
        <div className={s.scroll}>
          {!paper.unavailable &&
            rows?.map((row) => (
              <button
                type='button'
                className={s.row}
                key={row.status + row.visitId}
                aria-current={row === selected}
                disabled={control.busy}
                onClick={() => pick(row)}
              >
                <strong>{row.patientName}</strong>
                <small>{row.patientCode}</small>
                <span>
                  {labels[row.status]}
                  {row.day ? ' · ' + dateLabel(row.day) : ''}
                  {row.discharged ? ' · Đã ra viện' : ''}
                </span>
                <small>
                  Đợt {row.courseNo} · {dateLabel(row.startedOn)} · {row.completed}
                  {row.total !== null ? '/' + row.total : ''} buổi
                </small>
              </button>
            ))}
        </div>
      </section>
      <section className={s.panel}>
        {error && (
          <p className={s.warning} role='alert'>
            {error}
          </p>
        )}
        {!selected ? (
          <p className={s.empty}>
            {canAssignCheck ? 'Chọn lượt cần kiểm tra.' : 'Chọn đợt để đối chiếu với giấy bác sĩ ký.'}
          </p>
        ) : (
          <>
            <div className={s.head}>
              <button className={s.back} disabled={control.busy} onClick={() => pick()}>
                Quay lại
              </button>
              {paper.unavailable ? (
                <h2>Không mở được đợt</h2>
              ) : (
                <>
                  <h2>{selected.patientName}</h2>
                  <small>
                    {selected.patientCode} · Đợt {selected.courseNo}
                  </small>
                </>
              )}
            </div>
            {paper.detail?.visitId === selected.visitId ? (
              selected.status === 'CHECK' ? (
                <AssignRecordCheck
                  key={selected.visitId}
                  data={paper.detail}
                  patient={selected.patientName}
                  control={control}
                  draft={draft}
                  saved={refresh}
                />
              ) : (
                <PaperForm
                  key={[paper.detail.visitId, paper.detail.courseVersion, paper.detail.closure?.revision].join(':')}
                  data={paper.detail}
                  patient={selected.patientName}
                  control={control}
                  draft={draft}
                  saved={refresh}
                  paper={paper}
                />
              )
            ) : paper.error ? (
              <div role='alert' className={s.warning}>
                {paper.error}
                <button disabled={paper.reading} onClick={paper.recheck}>
                  Kiểm tra bản đã lưu
                </button>
              </div>
            ) : (
              !error && (
                <p className={s.empty} role='status'>
                  Đang tải đợt…
                </p>
              )
            )}
          </>
        )}
      </section>
    </div>
  )
}

function PaperForm({
  data,
  patient,
  control,
  draft,
  saved,
  paper
}: {
  data: Detail
  patient: string
  control: Control
  draft: (value: boolean) => void
  saved: () => void
  paper: ReturnType<typeof useClosurePaperDetail>
}) {
  const { busy, send } = control
  const { closure } = data
  const mayComplete = data.total !== null && data.completed >= data.total
  const [outcome, choose] = useState<ClosureOutcome | ''>(closure?.outcome ?? '')
  const [destination, place] = useState(closure?.destination ?? '')
  const [decision, note] = useState(closure?.decision ?? '')
  const [signedBy, signer] = useState(closure?.signedBy ?? '')
  const [signedOn, date] = useState(closure?.signedOn ?? '')
  const [recipient, assign] = useState('')
  const [reason, explain] = useState('')
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(data.now)
  const [originalSeen, verify] = useState(false)
  const [needsCheck, waitForCheck] = useState<number>()
  const blocked = paper.reading || !!paper.error || (needsCheck !== undefined && needsCheck === paper.checked)
  const { ask, modal } = useConfirmation(
    busy || blocked,
    [data.visitId, data.visitVersion, data.courseVersion, closure?.revision, data.closureBlock].join(':')
  )
  const correcting = !!data.mayCorrectClosurePaper && !!closure
  const editing =
    !!data.mayCloseWithPaper ||
    (correcting && (!!closure.requestReason || closure.revision === 1 || closure.reviewedAt !== null))
  const changed =
    !!closure &&
    (decision.trim() !== closure.decision ||
      signedBy !== closure.signedBy ||
      signedOn !== closure.signedOn ||
      outcome !== closure.outcome ||
      destination.trim() !== (closure.destination ?? ''))
  useEffect(() => {
    draft(
      !!(
        changed ||
        (!closure && (decision || signedBy || signedOn || destination || outcome)) ||
        recipient ||
        reason ||
        originalSeen
      )
    )
  }, [draft, changed, closure, decision, signedBy, signedOn, destination, outcome, recipient, reason, originalSeen])
  const receiver = data.recipients?.find((person) => person.id === recipient)
  const signerName = data.signers?.find((person) => person.id === signedBy)?.name
  const valid =
    editing &&
    !blocked &&
    !data.closureBlock &&
    !!outcome &&
    !!data.courseId &&
    !!data.courseVersion &&
    !!decision.trim() &&
    !!signerName &&
    !!signedOn &&
    signedOn <= today &&
    originalSeen &&
    (correcting ? changed && !!reason.trim() : !!receiver)
  const title = correcting ? 'Gửi đính chính cho Hồ sơ' : 'Ghi nhận theo giấy ký'
  function submit() {
    if (!valid || !outcome) return
    const fields = {
      visitId: data.visitId,
      visitVersion: data.visitVersion,
      courseId: data.courseId,
      courseVersion: data.courseVersion,
      decision: decision.trim(),
      outcome,
      signedBy,
      signedOn,
      originalSeen: true,
      ...(destination.trim() ? { destination: destination.trim() } : {})
    }
    ask({
      title: title + '?',
      message:
        patient +
        '. ' +
        closureLabel(outcome, destination) +
        ' · ' +
        signerName +
        ' ký ' +
        dateLabel(signedOn) +
        '. ' +
        (correcting
          ? 'Hồ sơ sẽ đối chiếu phần sửa. Giữ mốc và người đã ghi ra viện nếu có.'
          : 'Giao hồ sơ cho ' + receiver?.name + '. Chưa ghi ra viện.'),
      action: title,
      run: () => {
        void send(
          data,
          correcting
            ? { ...fields, action: 'CORRECT_CLOSURE_PAPER', revision: closure.revision, reason: reason.trim() }
            : { ...fields, action: 'CLOSE_WITH_PAPER', recordRecipient: recipient },
          correcting ? 'Đã gửi đính chính cho Hồ sơ.' : 'Đã kết thúc đợt theo giấy.'
        ).then((ok) => {
          if (ok) saved()
          else waitForCheck(paper.checked)
        })
      }
    })
  }
  return (
    <>
      <div className={s.body}>
        <div className={r.content}>
          <div className={s.strip}>
            <strong>
              Đã thực hiện {data.completed}
              {data.total !== null ? ' / ' + data.total : ''} buổi
            </strong>
            {data.discharged && <span>Đã ghi ra viện</span>}
          </div>
          {correcting && editing && data.discharged && (
            <p className={s.info}>
              Đính chính giấy sau ra viện. Hồ sơ kiểm phần sửa, giữ nguyên mốc và người đã ghi ra viện.
            </p>
          )}
          {closure && (
            <section className={r.exchange}>
              <h3>Giấy đang lưu</h3>
              <ClosureDetails value={closure} />
              {closure.requestReason && <p>Hồ sơ yêu cầu sửa · {closure.requestReason}</p>}
            </section>
          )}
          {data.closureBlock ? (
            <ClosureWait reason={data.closureBlock} />
          ) : editing ? (
            <>
              <ClosureFields
                outcome={outcome}
                destination={destination}
                busy={busy}
                mayComplete={mayComplete}
                change={(next, value) => {
                  choose(next)
                  place(value)
                }}
              />
              <label>
                Căn cứ trên giấy
                <textarea
                  value={decision}
                  onChange={(e) => note(e.target.value)}
                  maxLength={255}
                  rows={3}
                  disabled={busy}
                />
              </label>
              <label>
                Bác sĩ ký
                <SearchSelect value={signedBy} onChange={(e) => signer(e.target.value)} disabled={busy}>
                  <option value=''>Chọn bác sĩ trên giấy</option>
                  {data.signers?.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
                </SearchSelect>
              </label>
              <label>
                Ngày bác sĩ ký
                <LocalDateField
                  type='date'
                  aria-invalid={signedOn > today}
                  max={today}
                  value={signedOn}
                  onValue={(value) => date(value)}
                  disabled={busy}
                />
              </label>
              {signedOn > today && <small role='alert'>Ngày ký không được sau hôm nay.</small>}
              {!correcting && (
                <label>
                  Người nhận hồ sơ
                  <SearchSelect value={recipient} onChange={(e) => assign(e.target.value)} disabled={busy}>
                    <option value=''>Chọn người phụ trách</option>
                    {data.recipients?.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.name}
                      </option>
                    ))}
                  </SearchSelect>
                </label>
              )}
              {correcting && (
                <label>
                  Lý do đính chính
                  <textarea
                    value={reason}
                    onChange={(e) => explain(e.target.value)}
                    maxLength={500}
                    rows={3}
                    disabled={busy}
                  />
                </label>
              )}
              <label className={r.checkbox}>
                <input
                  type='checkbox'
                  checked={originalSeen}
                  onChange={(e) => verify(e.target.checked)}
                  disabled={busy}
                />
                Tôi đã đối chiếu bản giấy gốc
              </label>
            </>
          ) : (
            <p role='status'>Chờ kiểm tra bản sửa</p>
          )}
        </div>
      </div>
      {(editing || blocked) && (
        <footer className={s.foot} aria-label='Thao tác với giấy kết thúc'>
          {data.closureBlock && !paper.error ? (
            <Action busy={busy || paper.reading} onClick={paper.recheck}>
              Kiểm tra lại đợt
            </Action>
          ) : blocked ? (
            <>
              <small role={paper.reading ? 'status' : 'alert'}>
                {paper.reading
                  ? 'Đang đọc bản đã lưu…'
                  : (paper.error ?? 'Chưa xác nhận được lần gửi. Đọc bản đang lưu trước khi gửi tiếp.')}
              </small>
              <Action busy={busy || paper.reading} onClick={paper.recheck}>
                Kiểm tra bản đã lưu
              </Action>
            </>
          ) : (
            <>
              {needsCheck !== undefined && (
                <small role='status'>Đã đọc bản đang lưu. Đối chiếu lại nội dung trước khi gửi.</small>
              )}
              <Action busy={busy} disabled={!valid} onClick={submit}>
                {title}
              </Action>
            </>
          )}
        </footer>
      )}
      {modal}
    </>
  )
}
