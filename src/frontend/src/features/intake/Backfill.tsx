import LoadingSkeleton from '../../components/LoadingSkeleton'
import LocalDateField from '../../components/LocalDateField'
import SearchSelect from '../../components/SearchSelect'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, useOutletContext } from 'react-router'
import { Drawer } from '../dispatch/Workspace'
import { IntakeTabs } from './IntakeTabs'
import { DeskPage } from '../resources/DeskLayout'
import type { Session } from '../resources/resources'
import { paperPatients, paperOptions, submitPaper } from '../../apis/paper.api'
import { ApiError } from '../resources/api'
import { useConfirmation } from '../../hooks/useConfirmation'
import HistoryDetail from '../../components/HistoryDetail'
import type { ImportPreview, Mapping } from '../../types/history.type'
import { canMap, problems, initial } from './history'
import base from '../resources/Resources.module.css'
import s from '../account/Desk.module.css'
import b from './Backfill.module.css'

interface Patient {
  id: string
  internalCode: string
  displayName: string
  active: boolean
  birthYear?: number
  phoneTail?: string
}
type Code = { code: string; name: string; status: string; version: number }
interface Options {
  code: string
  name: string
  courses: { id: string; number: number; completed: number; total: number; status: string }[]
  methods: Code[]
  diagnoses: Code[]
  employees: { code: string; name: string; employment: string }[]
}
const person = () => ({ code: '', role: '' })
const step = () => ({ method: '', start: '', end: '', outcome: '', people: [person()] })
const fresh = () => ({
  courseId: '',
  reference: '',
  diagnosis: '',
  originalConfirmer: '',
  sourceRef: '',
  outcome: '',
  items: [step()]
})
type Visit = ReturnType<typeof fresh>
function Codes({ options }: { options: Code[] }) {
  const groups = new Map<string, Code[]>()
  for (const o of options) groups.set(o.code, [...(groups.get(o.code) ?? []), o])
  return (
    <>
      {[...groups.entries()].map(([code, versions]) => {
        const current = versions.find((v) => v.status === 'ACTIVE')
        return (
          <option key={code} value={code}>
            {code} · {(current ?? versions[0]!).name}
            {current ? '' : ' · Đã ngừng'}
          </option>
        )
      })}
    </>
  )
}
function Entries({
  visit: v,
  options: o,
  update
}: {
  visit: Visit
  options: Options
  update(changes: Partial<Visit>): void
}) {
  const confirmerList = useId()
  function patch(index: number, change: Partial<Visit['items'][number]>) {
    update({ items: v.items.map((it, i) => (index === i ? { ...it, ...change } : it)) })
  }
  return (
    <>
      <div className={b.pair}>
        <label>
          Mã phiếu
          <input required maxLength={100} value={v.reference} onChange={(e) => update({ reference: e.target.value })} />
        </label>
        <label>
          Liệu trình
          <SearchSelect required value={v.courseId} onChange={(e) => update({ courseId: e.target.value })}>
            <option value=''>Chọn đợt theo phiếu</option>
            {o.courses.map((c) => (
              <option key={c.id} value={c.id}>
                Đợt {c.number} · {c.completed}/{c.total} buổi{c.status === 'COMPLETED' ? ' · Đã đóng' : ''}
              </option>
            ))}
          </SearchSelect>
        </label>
        <label>
          Người xác nhận trên phiếu
          <input
            list={confirmerList}
            required
            maxLength={100}
            value={v.originalConfirmer}
            onChange={(e) => update({ originalConfirmer: e.target.value })}
          />
        </label>
        <datalist id={confirmerList}>
          {o.employees
            .filter((e) => e.name.length <= 100)
            .map((e) => (
              <option key={e.code} value={e.name}>
                {e.code}
              </option>
            ))}
        </datalist>
        <label>
          Căn cứ xác nhận
          <input required maxLength={100} value={v.sourceRef} onChange={(e) => update({ sourceRef: e.target.value })} />
        </label>
        <label>
          Mã bệnh
          <SearchSelect required value={v.diagnosis} onChange={(e) => update({ diagnosis: e.target.value })}>
            <option value=''>Chọn theo chứng từ</option>
            <Codes options={o.diagnoses} />
          </SearchSelect>
        </label>
        <label>
          Kết quả buổi
          <select required value={v.outcome} onChange={(e) => update({ outcome: e.target.value })}>
            <option value=''>Chọn kết quả thực tế</option>
            <option>Hoàn tất</option>
            <option>Gián đoạn tính buổi</option>
            <option>Gián đoạn bảo lưu</option>
          </select>
        </label>
      </div>
      {v.items.map((item, i) => {
        function change(n: number, fields: Partial<ReturnType<typeof person>>) {
          patch(i, { people: item.people.map((p, j) => (j === n ? { ...p, ...fields } : p)) })
        }
        return (
          <section key={i} className={b.entry}>
            <header>
              <h3>Lần thực hiện {i + 1}</h3>
              {v.items.length > 1 && (
                <button type='button' onClick={() => update({ items: v.items.filter((_, j) => i !== j) })}>
                  Bỏ thủ thuật {i + 1}
                </button>
              )}
            </header>
            <div className={b.pair}>
              <label>
                Thủ thuật
                <SearchSelect required value={item.method} onChange={(e) => patch(i, { method: e.target.value })}>
                  <option value=''>Chọn đúng mã trên phiếu</option>
                  <Codes options={o.methods} />
                </SearchSelect>
              </label>
              <label>
                Kết quả thủ thuật
                <select required value={item.outcome} onChange={(e) => patch(i, { outcome: e.target.value })}>
                  <option value=''>Chọn kết quả</option>
                  <option>Hoàn tất</option>
                  <option>Gián đoạn</option>
                </select>
              </label>
              <label>
                Bắt đầu thực tế
                <LocalDateField
                  type='datetime-local'
                  required
                  value={item.start}
                  onValue={(value) => patch(i, { start: value })}
                />
              </label>
              <label>
                Kết thúc thực tế
                <LocalDateField
                  type='datetime-local'
                  required
                  value={item.end}
                  onValue={(value) => patch(i, { end: value })}
                />
              </label>
            </div>
            {item.people.map((p, j) => (
              <div className={b.people} key={j}>
                <label>
                  Nhân viên {j + 1}
                  <SearchSelect required value={p.code} onChange={(e) => change(j, { code: e.target.value })}>
                    <option value=''>Chọn người thực hiện</option>
                    {o.employees.map((e) => (
                      <option
                        key={e.code}
                        disabled={item.people.some((x, n) => j !== n && x.code === e.code)}
                        value={e.code}
                      >
                        {e.code} · {e.name}
                        {e.employment === 'ACTIVE' ? '' : ' · Đã nghỉ'}
                      </option>
                    ))}
                  </SearchSelect>
                </label>
                <label>
                  Vai trò {j + 1}
                  <select required value={p.role} onChange={(e) => change(j, { role: e.target.value })}>
                    <option value=''>Chọn vai trò</option>
                    <option>Trực tiếp</option>
                    <option>Giám sát</option>
                    <option>Cả hai</option>
                  </select>
                </label>
                {item.people.length > 1 && (
                  <button type='button' onClick={() => patch(i, { people: item.people.filter((_, k) => k !== j) })}>
                    Bỏ người {j + 1}
                  </button>
                )}
              </div>
            ))}
            <button type='button' onClick={() => patch(i, { people: [...item.people, person()] })}>
              + Thêm người tham gia
            </button>
          </section>
        )
      })}
      <button type='button' onClick={() => update({ items: [...v.items, step()] })}>
        + Thêm thủ thuật
      </button>
    </>
  )
}

function PaperForm({
  patient,
  user,
  close,
  complete
}: {
  patient: Patient
  user: Session
  close(): void
  complete(ref: string): void
}) {
  const [visit, change] = useState(fresh),
    [options, show] = useState<Options>()
  const [reason, note] = useState(''),
    [busy, writing] = useState(false),
    [error, warn] = useState('')
  const [preview, display] = useState<ImportPreview>(),
    [mapping, assign] = useState<Mapping>()
  const [over, ack] = useState(false),
    [uncertain, check] = useState(false)
  const [retry, reload] = useState(0)
  const active = useRef(false)
  const { ask, modal } = useConfirmation(busy)
  useEffect(() => {
    let live = true
    const abort = new AbortController()
    void paperOptions<Options>(user, patient.id, abort.signal)
      .then((o) => {
        if (!live) return
        if (o.code !== patient.internalCode || o.name !== patient.displayName)
          warn('Hồ sơ đã thay đổi. Đóng phiếu và tìm lại.')
        else show(o)
      })
      .catch(() => {
        if (live) warn('Chưa đọc được hồ sơ và danh mục. Hãy tải lại.')
      })
    return () => {
      live = false
      abort.abort()
    }
  }, [patient, retry, user])
  const course = options?.courses.find((c) => c.id === visit.courseId)
  const g = preview?.groups[0]
  const confirmed = !!g?.verified
  const alreadyRecorded = !!user.position && !!g && !g.pending && !g.problems.length
  const overrun = !!g?.courses.some((c) => c.over)
  const mayVerify = !user.position || user.paper?.includes('PAPER_VERIFY') === true
  const permitted = !g || (confirmed ? !user.position || user.paper?.includes('PAPER_CONFIRM') === true : mayVerify)
  const blocked =
    busy ||
    !options?.courses.length ||
    !!(g && (!g.pending || g.problems.length || !canMap(g, mapping) || !reason.trim() || (overrun && !over)))
  const op = confirmed ? 'confirm' : g ? 'verify' : 'preview'
  async function send(mode: 'preview' | 'verify' | 'confirm') {
    if (active.current) return
    active.current = true
    writing(true)
    warn('')
    const data = { visit: { ...visit, patientId: patient.id } }
    const post = <T,>(body: { op: 'preview' | 'verify' | 'confirm'; [field: string]: unknown }) =>
      submitPaper<T>(user, { ...data, ...body })
    try {
      if (mode !== 'preview' && g && preview) {
        const out = await post<{ results: { status: string }[] }>({
          op: mode,
          reason,
          expectedConfigVersion: preview.configVersion,
          expectedRecoveryEpoch: preview.epoch,
          decisions: [
            { group: g.group, token: g.token, acknowledgeOverrun: over, ...(mode === 'verify' ? { mapping } : {}) }
          ]
        })
        const status = out.results[0]!.status
        if (status === 'IMPORTED') {
          complete(visit.reference)
          return
        }
        if (status !== 'VERIFIED') {
          warn(problems[status] ?? 'Chưa thể ghi phiếu. Đối chiếu lại.')
          check(true)
          return
        }
      }
      const view = await post<ImportPreview>({ op: 'preview' })
      const next = view.groups[0]
      if (!next) throw Error()
      display(view)
      assign(initial(next))
      if (mode === 'verify') {
        note('')
        ack(false)
      }
      check(false)
    } catch (e) {
      if (e instanceof ApiError) warn(problems[e.code] ?? 'Chưa thể xử lý phiếu. Kiểm tra hồ sơ và dữ liệu nhập.')
      else warn('Chưa xác nhận được kết quả. Đối chiếu lại phiếu trước khi gửi tiếp.')
      if (mode !== 'preview') check(true)
    } finally {
      active.current = false
      writing(false)
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    if (alreadyRecorded) return
    if (uncertain || !permitted) {
      void send('preview')
      return
    }
    if (blocked) return
    if (op === 'preview') {
      void send(op)
      return
    }
    const save = op === 'confirm'
    ask({
      title: save ? 'Xác nhận nhập bù lượt điều trị?' : 'Xác minh theo phiếu gốc?',
      message:
        patient.internalCode +
        ' · ' +
        patient.displayName +
        ' · Phiếu ' +
        visit.reference +
        ' · ' +
        visit.items.length +
        ' lần thực hiện. ' +
        (save
          ? 'Cập nhật lịch sử và ngày báo cáo liên quan. Không giữ giường, máy hoặc đổi lịch trực.'
          : 'Đã đối chiếu người thực hiện, nguồn và mã bệnh. Chưa ghi buổi điều trị.'),
      action: save ? 'Xác nhận nhập bù' : 'Xác minh phiếu',
      cancel: 'Quay lại kiểm tra',
      run: () => void send(op)
    })
  }
  return (
    <Drawer
      wide
      title='Nhập bù từ phiếu giấy'
      sub={patient.internalCode + ' · ' + patient.displayName}
      busy={busy}
      close={close}
      feedback={
        error ? (
          <p className={s.alert} role='alert'>
            {error}
          </p>
        ) : null
      }
      footer={
        <>
          {!options && error && (
            <button
              onClick={() => {
                warn('')
                reload((v) => v + 1)
              }}
            >
              Tải lại
            </button>
          )}
          {preview && !uncertain && !alreadyRecorded && (
            <button
              disabled={busy}
              onClick={() => {
                display(undefined)
                assign(undefined)
                ack(false)
                warn('')
              }}
            >
              Sửa phiếu
            </button>
          )}
          {!alreadyRecorded && (
            <button
              className={base.primary}
              form='paper-form'
              type='submit'
              disabled={uncertain || !permitted ? busy : blocked}
            >
              {busy
                ? 'Đang kiểm tra…'
                : uncertain || !permitted
                  ? 'Đối chiếu lại'
                  : confirmed
                    ? 'Ghi nhập bù'
                    : g
                      ? 'Xác minh chứng từ'
                      : 'Kiểm tra phiếu'}
            </button>
          )}
        </>
      }
    >
      {!options && !error && <LoadingSkeleton variant='detail' label='Đang đọc hồ sơ…' />}
      {options && !options.courses.length && (
        <p className={s.note}>
          Hồ sơ chưa có liệu trình được duyệt. Kiểm tra lại hồ sơ hoặc nhập lịch sử ban đầu trước khi ghi phiếu.
        </p>
      )}
      <form autoComplete='off' id='paper-form' className={b.form} onSubmit={submit}>
        <fieldset disabled={busy || uncertain}>
          {options && !preview && (
            <>
              <p>Giờ Việt Nam · Chọn đúng người và mã trên phiếu, kể cả danh mục đã ngừng.</p>
              <Entries visit={visit} options={options} update={(p) => change({ ...visit, ...p })} />
            </>
          )}
          {preview && g && mapping && (
            <>
              <p className={g.problems.length ? s.note : s.summary} role='status'>
                {g.pending || g.problems.length ? 'Đối chiếu' : 'Đã có trong lịch sử'} · Phiếu {visit.reference} ·{' '}
                {visit.outcome}
              </p>
              {!permitted && !!g.pending && !g.problems.length && (
                <p className={s.note} role='status'>
                  {confirmed ? 'Đã xác minh. Chờ người có quyền ghi phiếu.' : 'Chờ bác sĩ xác minh phiếu gốc.'}
                </p>
              )}
              <p>
                Người xác nhận gốc · {visit.originalConfirmer} · {visit.sourceRef}
              </p>
              <p>Tài khoản hiện tại · {user.displayName}</p>
              {visit.items.map((item, i) => (
                <p key={i}>
                  {item.method} · {item.start.replace('T', ' ')} – {item.end.replace('T', ' ')} ·{' '}
                  {item.people.map((p) => p.code + ' (' + p.role + ')').join(', ')}
                </p>
              ))}
              <HistoryDetail
                g={g}
                preview={preview}
                mapping={mapping}
                edit={mayVerify && !confirmed && !!g.pending && !g.problems.length}
                update={assign}
                {...(course ? { courseNumber: course.number } : {})}
              />
              {!alreadyRecorded && permitted && overrun && (
                <label className={s.check}>
                  <input type='checkbox' checked={over} onChange={(e) => ack(e.target.checked)} />
                  Đã đối chiếu số buổi vượt theo chứng từ
                </label>
              )}
              {permitted && !g.problems.length && !!g.pending && (
                <label>
                  Lý do nhập bù
                  <input required maxLength={255} value={reason} onChange={(e) => note(e.target.value)} />
                </label>
              )}
            </>
          )}
        </fieldset>
      </form>
      {modal}
    </Drawer>
  )
}

export function Backfill({ station }: { station?: Session } = {}) {
  const deskUser = useOutletContext<Session>()
  const user = station ?? deskUser
  const [query, search] = useState(''),
    [found, list] = useState<Patient[]>()
  const [selected, open] = useState<Patient>(),
    [notice, tell] = useState(''),
    [error, fail] = useState(false)
  const [refresh, load] = useState(0)
  useEffect(() => {
    const q = query.trim()
    if (!q) return
    const cancel = new AbortController()
    const timer = setTimeout(
      () =>
        void paperPatients<{ value: Patient[] }>(user, q, AbortSignal.any([cancel.signal, AbortSignal.timeout(12000)]))
          .then((v) => {
            if (!cancel.signal.aborted) list(v.value)
          })
          .catch(() => {
            if (!cancel.signal.aborted) fail(true)
          }),
      250
    )
    return () => {
      clearTimeout(timer)
      cancel.abort()
    }
  }, [query, refresh, user])
  function reload() {
    fail(false)
    list(undefined)
    load((v) => v + 1)
  }
  const content = (
    <>
      <main className={s.page}>
        {!station && <IntakeTabs current='backfill' />}
        <header>
          <div>
            <h1>Nhập bù từ phiếu giấy</h1>
            <small>Đối chiếu lệnh đã ghi và chọn đúng hồ sơ trước khi nhập.</small>
          </div>
        </header>
        {notice && (
          <p role='status' className={s.summary}>
            {notice} {!station && <Link to='/reports/pending'>Kiểm tra ngày cần xuất lại</Link>}
          </p>
        )}
        <div className={s.filters}>
          <label>
            Tìm bệnh nhân
            <input
              type='search'
              value={query}
              maxLength={120}
              placeholder='Mã, họ tên hoặc 4 số cuối điện thoại'
              onChange={(e) => {
                search(e.target.value)
                tell('')
                fail(false)
                list(undefined)
              }}
            />
          </label>
        </div>
        {error ? (
          <p role='alert' className={s.alert}>
            Chưa đọc được hồ sơ. Hãy tải lại.
          </p>
        ) : !query.trim() ? (
          <p>Nhập thông tin trên phiếu để tìm hồ sơ đã có.</p>
        ) : !found ? (
          <LoadingSkeleton variant='list' label='Đang tìm hồ sơ…' />
        ) : !found.length ? (
          <p>Chưa có hồ sơ phù hợp. Kiểm tra lại mã hoặc họ tên.</p>
        ) : (
          <div className={s.table}>
            <table>
              <thead>
                <tr>
                  <th>Mã bệnh nhân</th>
                  <th>Họ và tên</th>
                  <th>Năm sinh</th>
                  <th>Cuối điện thoại</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {found.map((p) => (
                  <tr key={p.id}>
                    <td>{p.internalCode}</td>
                    <td>{p.displayName}</td>
                    <td>{p.birthYear ?? '—'}</td>
                    <td>{p.phoneTail ?? '—'}</td>
                    <td>
                      <button
                        disabled={!p.active}
                        onClick={() => {
                          tell('')
                          open(p)
                        }}
                      >
                        {p.active ? 'Chọn hồ sơ' : 'Ngừng dùng'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
      {selected && (
        <PaperForm
          user={user}
          patient={selected}
          close={() => open(undefined)}
          complete={(ref) => {
            open(undefined)
            tell('Đã nhập bù phiếu ' + ref + ' · ' + selected.internalCode + ' · ' + selected.displayName + '.')
            reload()
          }}
        />
      )}
    </>
  )
  return station ? (
    content
  ) : (
    <DeskPage section='intake' user={user} readOnly={false} busy={!!selected} refresh={reload}>
      {content}
    </DeskPage>
  )
}
