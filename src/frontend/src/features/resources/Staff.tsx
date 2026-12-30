import LoadingSkeleton from '../../components/LoadingSkeleton'
import LocalDateField from '../../components/LocalDateField'
import SearchSelect from '../../components/SearchSelect'
import { useEffect, useState } from 'react'
import {
  access,
  editEmployee,
  newEmployee,
  qualificationHistory,
  type Duty,
  type Employee,
  type Skill,
  type Staffing,
  type Term
} from './administration'
import { catalog, type Revision } from './catalog'
import { ApiError } from './api'
import type { Controls } from './useAdministration'
import { EmptyState } from '../../shared/ui/Workspace'
import { DataTable, PageHeader, Comparison, Feedback, Panel, Search, Summary } from './Panel'
import { format } from './format'
import { match as matchText } from '../../utils/search'
import { Icon } from './Art'
import ResetFilters from '../../components/ResetFilters'
import { navigateResults } from '../../utils/navigateResults'
import s from './Resources.module.css'

const duties: Record<Duty, string> = { ON_DUTY: 'Đi làm', ON_BREAK: 'Tạm nghỉ', OFF_DUTY: 'Nghỉ' }
const skills: Record<Skill, string> = {
  DIRECT: 'Trực tiếp',
  SETUP_DIRECT: 'Thiết lập',
  MACHINE_RUN: 'Giám sát',
  CLOSEOUT: 'Kết thúc'
}
const status = (e: Employee) =>
  e.pending ? 'Đang bàn giao' : e.employment === 'INACTIVE' ? 'Ngừng hoạt động' : duties[e.duty]
const capacity = (e: Employee) =>
  e.monitorLimit === null ? e.monitors + ' giường · Chưa duyệt' : e.monitors + ' / ' + e.monitorLimit + ' giường'
const yes = (flag: boolean) => (flag ? 'Có' : 'Không')
type Mode = 'detail' | 'profile' | 'duty' | 'limit' | 'skill'
interface Selection {
  mode: Mode
  member?: Employee
  target?: Duty
}
interface Props {
  data: Staffing
  ui: Controls
}
type Item = Revision<'procedures'>
function Qualifications({
  member,
  ui,
  now,
  reasonReady
}: {
  member: Employee
  ui: Controls
  now: number
  reasonReady(t: Term | null): void
}) {
  const [procedures, set] = useState<Item[]>([])
  const [id, choose] = useState('')
  const [terms, show] = useState<Term[]>()
  const [failed, fail] = useState(false)
  const [values, select] = useState<Skill[]>([])
  const [start, from] = useState('')
  const [end, to] = useState('')
  const [selected, edit] = useState<Term>()
  function selectPeriod(t?: Term, change?: Term['change']) {
    edit(t && change ? { ...t, change } : undefined)
    select(t?.skills ?? [])
    to(t?.end ? new Date(t.end + 7 * 3600000).toISOString().slice(0, 16) : '')
    from('')
  }
  const { user, expire } = ui
  useEffect(() => {
    let live = true
    async function read() {
      try {
        const rows = (await catalog(user)).procedures.filter((r) => r.status === 'ACTIVE')
        if (!live) return
        set(rows)
        if (!id) {
          choose(rows[0]?.procedureId ?? '')
          return
        }
        const list = await qualificationHistory(member, id)
        if (live) show(list)
      } catch (e) {
        if (!live) return
        if (e instanceof ApiError && [401, 403].includes(e.status)) expire()
        else fail(true)
      }
    }
    void read()
    return () => {
      live = false
    }
  }, [member, id, user, expire])
  const ms = (t: string) => Date.parse(t + '+07:00')
  const until = end ? ms(end) : null
  const fromTime = selected ? Math.max(selected.start, now) : ms(start)
  const invalid = !!end && !(fromTime < ms(end))
  const conflict = terms?.some(
    (t) =>
      t.start !== t.end &&
      t.start !== selected?.start &&
      fromTime < (t.end ?? Infinity) &&
      t.start < (until ?? Infinity)
  )
  const valid = !!terms && !!id && Number.isFinite(fromTime) && !invalid && !conflict && values.length > 0 && !failed
  useEffect(() => {
    reasonReady(
      selected?.change === 'withdraw'
        ? selected
        : valid
          ? {
              procedureId: id,
              skills: values,
              start: selected?.start ?? fromTime,
              end: until,
              ...(selected?.change ? { change: selected.change } : {})
            }
          : null
    )
  }, [selected, valid, id, values, fromTime, until, reasonReady])
  if (failed)
    return (
      <p role='alert' className={s.warning}>
        Chưa đọc được năng lực. Đóng và mở lại để thử lại.
      </p>
    )
  return (
    <>
      <label className={s.field}>
        Thủ thuật đã duyệt
        <SearchSelect
          value={id}
          onChange={(e) => {
            choose(e.target.value)
            show(undefined)
            selectPeriod()
          }}
        >
          {procedures.map((p) => (
            <option key={p.id} value={p.procedureId!}>
              {p.code} · {p.data.name}
            </option>
          ))}
        </SearchSelect>
      </label>
      {terms?.map((t) => (
        <div key={t.start} className={s.summary}>
          <strong>
            {t.start === t.end
              ? 'Đã rút'
              : t.start > now
                ? 'Sắp hiệu lực'
                : t.end !== null && t.end <= now
                  ? 'Hết hiệu lực'
                  : 'Đang hiệu lực'}
          </strong>
          <p>{t.skills.map((k) => skills[k]).join(' · ')}</p>
          <small>
            {format.format(t.start)} – {t.end === null ? 'Không thời hạn' : format.format(t.end)}
          </small>
          {t.start !== t.end && (t.end === null || t.end > now) && !selected && (
            <div className={s.inline}>
              <button type='button' data-edit onClick={() => selectPeriod(t, 'revise')}>
                Sửa kỹ năng
              </button>
              <button type='button' data-edit onClick={() => selectPeriod(t, 'withdraw')}>
                Thu hồi
              </button>
            </div>
          )}
        </div>
      ))}
      {!terms?.length && (
        <small>
          {terms ? (
            'Chưa có khoảng hiệu lực.'
          ) : id ? (
            <LoadingSkeleton variant='compact' label='Đang đọc lịch sử…' />
          ) : (
            'Chưa có thủ thuật để chọn.'
          )}
        </small>
      )}
      {selected && (
        <button type='button' onClick={() => selectPeriod()}>
          Quay lại thêm khoảng
        </button>
      )}
      {selected?.change === 'withdraw' ? (
        <p className={s.warning}>
          Thu hồi khoảng từ {format.format(selected.start)}. Giữ lịch sử đã làm và kiểm lại việc chưa bắt đầu.
        </p>
      ) : (
        <>
          {selected && (
            <small>
              Thay đổi từ {selected.start > now ? format.format(selected.start) : 'lúc duyệt'}. Lịch sử trước đó được
              giữ nguyên.
            </small>
          )}
          <h3>Kỹ năng được duyệt</h3>
          <div className={s.twos}>
            {(Object.keys(skills) as Skill[]).map((k) => (
              <label key={k} className={s.choice}>
                <input
                  type='checkbox'
                  checked={values.includes(k)}
                  onChange={(e) => select(e.target.checked ? [...values, k] : values.filter((v) => v !== k))}
                />
                {skills[k]}
              </label>
            ))}
          </div>
          {!selected && (
            <label className={s.field}>
              Hiệu lực từ
              <LocalDateField type='datetime-local' required value={start} onValue={(value) => from(value)} />
            </label>
          )}
          <label className={s.field}>
            Kết thúc (có thể để trống)
            <LocalDateField type='datetime-local' value={end} onValue={(value) => to(value)} />
          </label>
          <small>Giờ Việt Nam · Khoảng mới có thể bắt đầu ngay khi khoảng trước kết thúc.</small>
          {(invalid || conflict) && (
            <p role='alert' className={s.warning}>
              {invalid ? 'Kết thúc phải sau thời điểm bắt đầu.' : 'Trùng khoảng kỹ năng đã duyệt.'}
            </p>
          )}
        </>
      )}
    </>
  )
}

function StaffEditor({ selected, data, ui, close }: { selected: Selection; close(): void } & Props) {
  const { member } = selected
  const now = data.employees.find((e) => e.id === member?.id)
  const [mode, setMode] = useState(selected.mode)
  const [target, change] = useState<Duty>(selected.target ?? 'ON_DUTY')
  const [code, setCode] = useState(member?.code ?? '')
  const [name, setName] = useState(member?.name ?? '')
  const [jobTitle, job] = useState(member?.jobTitle ?? '')
  const [canTreat, treat] = useState(member?.canTreat ?? false)
  const [canExamine, examine] = useState(member?.canExamine ?? false)
  const [active, activate] = useState(member?.employment !== 'INACTIVE')
  const [limit, setLimit] = useState(String(member?.monitorLimit ?? ''))
  const [term, setTerm] = useState<Term | null>(null)
  const rights = access(ui.user)
  const stale = !!now && now.version !== member?.version
  const duplicate = !member && data.employees.some((e) => e.code === code)
  const title = {
    profile: member ? 'Sửa thông tin' : 'Thêm nhân viên',
    detail: now?.name ?? 'Nhân viên',
    limit: 'Giới hạn giám sát',
    skill: 'Năng lực chuyên môn',
    duty: duties[target]
  }[mode]
  const pending = now && target !== 'ON_DUTY' && now.actual > 0
  const action = {
    profile: member ? 'Lưu thay đổi' : 'Thêm nhân viên',
    detail: undefined,
    limit: 'Duyệt giới hạn',
    skill: term?.change === 'withdraw' ? 'Thu hồi năng lực' : term?.change ? 'Duyệt thay đổi' : 'Duyệt kỹ năng',
    duty: pending ? 'Yêu cầu ' + duties[target].toLowerCase() : 'Xác nhận ' + duties[target]
  }[mode]
  const submittedProfile = { name: name.trim(), jobTitle: jobTitle.trim(), canTreat, canExamine }
  const invalid =
    (!!member && !now) ||
    (mode === 'profile' &&
      (duplicate ||
        !name.trim() ||
        !jobTitle.trim() ||
        !/^[A-Z0-9_-]{1,32}$/.test(code) ||
        (!active && !!now?.actual))) ||
    (mode === 'skill' && !term) ||
    (mode === 'limit' && (!limit || !Number.isSafeInteger(+limit) || +limit < 0)) ||
    (mode === 'duty' && now?.employment !== 'ACTIVE')
  function submit(reason: string) {
    if (!now && !member && mode === 'profile') ui.submit(newEmployee(data, { code, ...submittedProfile }, reason))
    if (!now) return
    if (mode === 'profile')
      ui.submit(
        editEmployee(
          data,
          now,
          { type: 'profile', profile: submittedProfile, employment: active ? 'ACTIVE' : 'INACTIVE' },
          reason
        )
      )
    if (mode === 'limit') ui.submit(editEmployee(data, now, { type: 'monitor-limit', limit: +limit }, reason))
    if (mode === 'duty') ui.submit(editEmployee(data, now, { type: 'duty', target }, reason))
    if (mode === 'skill' && term) ui.submit(editEmployee(data, now, { type: 'qualifications', term }, reason))
  }
  return (
    <Panel
      title={title}
      subtitle={now ? now.code + ' · ' + (mode === 'detail' ? now.jobTitle : now.name) : 'Hồ sơ mới · Mặc định nghỉ'}
      optionalReason={mode === 'profile' && !member}
      danger={mode === 'skill' && term?.change === 'withdraw'}
      close={close}
      ui={ui}
      action={action}
      invalid={invalid}
      commit={submit}
      stale={stale && mode !== 'detail'}
    >
      {now && mode !== 'profile' && mode !== 'skill' && (
        <>
          <Summary
            rows={[
              ['Trạng thái trực', now.pending ? 'Chờ ' + duties[now.pending].toLowerCase() : status(now)],
              ['Đang thực hiện', now.actual + ' việc'],
              ['Đã xếp', now.planned + ' việc'],
              ['Giám sát', capacity(now)]
            ]}
          />
          {now.pending && (
            <p className={s.warning}>Giữ trách nhiệm hiện tại. Không nhận việc mới trong lúc bàn giao.</p>
          )}
        </>
      )}
      {now && mode === 'detail' && (
        <>
          {rights.operate && now.employment === 'ACTIVE' && (
            <div className={s.actions}>
              {(Object.keys(duties) as Duty[]).map((d) => (
                <button
                  type='button'
                  key={d}
                  aria-pressed={!now.pending && d === now.duty}
                  disabled={!now.pending && d === now.duty}
                  onClick={() => {
                    change(d)
                    setMode('duty')
                  }}
                >
                  {duties[d]}
                </button>
              ))}
            </div>
          )}
          <Summary
            rows={[
              ['Có thể khám', yes(now.canExamine)],
              ['Có thể điều trị', yes(now.canTreat)]
            ]}
          />
          {rights.manage && (
            <button type='button' onClick={() => setMode('profile')}>
              Sửa thông tin
            </button>
          )}
          {rights.clinical && (
            <>
              <button type='button' onClick={() => setMode('limit')}>
                Duyệt giới hạn
              </button>
              <button type='button' onClick={() => setMode('skill')}>
                Năng lực chuyên môn
              </button>
            </>
          )}
        </>
      )}
      {mode === 'profile' && (
        <>
          <label className={s.field}>
            Mã nhân viên
            <input
              disabled={!!member}
              required
              maxLength={32}
              value={code}
              onChange={(e) => setCode(e.target.value.trim().toUpperCase())}
            />
          </label>
          {duplicate && <small role='alert'>Mã nhân viên đã tồn tại.</small>}
          <label className={s.field}>
            Họ và tên
            <input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className={s.field}>
            Chức danh
            <input list='jobs' required maxLength={80} value={jobTitle} onChange={(e) => job(e.target.value)} />
          </label>
          <datalist id='jobs'>
            {[...new Set(data.employees.map((e) => e.jobTitle))].map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          <div className={s.twos}>
            <label className={s.choice}>
              <input type='checkbox' checked={canExamine} onChange={(e) => examine(e.target.checked)} />
              Có thể khám
            </label>
            <label className={s.choice}>
              <input type='checkbox' checked={canTreat} onChange={(e) => treat(e.target.checked)} />
              Có thể điều trị
            </label>
          </div>
          {now ? (
            <>
              <label className={s.choice}>
                <input type='checkbox' checked={active} onChange={(e) => activate(e.target.checked)} />
                Hồ sơ hoạt động
              </label>
              {!active && now.actual > 0 && (
                <p className={s.warning}>Cần hoàn tất hoặc bàn giao công việc trước khi ngừng hồ sơ.</p>
              )}
            </>
          ) : (
            <p className={s.hint}>Hồ sơ mới ở trạng thái Nghỉ. Tài khoản đăng nhập được quản lý riêng.</p>
          )}
        </>
      )}
      {mode === 'duty' && now && (
        <>
          <Comparison rows={[['Trạng thái', status(now), pending ? 'Chờ bàn giao' : duties[target]]]} />
          <p className={s.hint}>
            {target === 'ON_DUTY'
              ? 'Chỉ xếp việc khi đủ kỹ năng và trống lịch.'
              : 'Ngừng giao mới. Giữ việc đang thực hiện và xét lại ' + now.planned + ' việc chưa bắt đầu.'}
          </p>
        </>
      )}
      {mode === 'limit' && now && (
        <>
          <label className={s.field}>
            Giới hạn giám sát đồng thời
            <input type='number' required min='0' step='1' value={limit} onChange={(e) => setLimit(e.target.value)} />
          </label>
          <p className={limit && +limit < now.monitors ? s.warning : s.hint}>
            {limit && +limit < now.monitors
              ? 'Đang vượt trần mới. Giữ các giường hiện tại, ngừng giao thêm.'
              : 'Đặt 0 để ngừng giao giám sát mới.'}
          </p>
        </>
      )}
      {mode === 'skill' && now && <Qualifications member={now} now={data.now} ui={ui} reasonReady={setTerm} />}
      {stale && mode === 'profile' && (
        <Comparison
          rows={[
            ['Tên', now.name, name],
            ['Chức danh', now.jobTitle, jobTitle],
            ['Khám', yes(now.canExamine), yes(canExamine)],
            ['Điều trị', yes(now.canTreat), yes(canTreat)],
            ['Hoạt động', yes(now.employment === 'ACTIVE'), yes(active)]
          ]}
        />
      )}
    </Panel>
  )
}
export function Staff({ data, ui }: Props) {
  const [selection, pick] = useState<Selection>()
  const [query, search] = useState(''),
    [job, filter] = useState(''),
    [duty, show] = useState('')
  const rights = access(ui.user)
  const rows = data.employees
    .filter(
      (e) => matchText(e.code + ' ' + e.name, query) && (!job || e.jobTitle === job) && (!duty || status(e) === duty)
    )
    .sort((a, b) => a.code.localeCompare(b.code, 'vi', { numeric: true }))
  return (
    <>
      <main className={s.main + ' ' + s.directory} onKeyDown={navigateResults}>
        <PageHeader title='Nhân viên'>
          {rights.manage && (
            <button className={s.primary} onClick={() => pick({ mode: 'profile' })}>
              <Icon name='plus' />
              Thêm nhân viên
            </button>
          )}
        </PageHeader>
        {!selection && <Feedback ui={ui} />}
        <Search query={query} set={search} label='Tìm theo mã hoặc tên nhân viên'>
          <SearchSelect aria-label='Lọc chức danh' value={job} onChange={(e) => filter(e.target.value)}>
            <option value=''>Mọi chức danh</option>
            {[...new Set(data.employees.map((e) => e.jobTitle))].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </SearchSelect>
          <select aria-label='Lọc trực' value={duty} onChange={(e) => show(e.target.value)}>
            <option value=''>Mọi trạng thái</option>
            {[...new Set(data.employees.map(status))].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          {(job || duty) && !!rows.length && (
            <ResetFilters
              className={s.clearStaff}
              reset={() => {
                search('')
                filter('')
                show('')
              }}
            />
          )}
        </Search>
        <DataTable
          label='Nhân viên'
          empty={
            !rows.length &&
            (data.employees.length ? (
              <EmptyState
                title='Không tìm thấy nhân viên phù hợp.'
                reset={() => {
                  search('')
                  filter('')
                  show('')
                }}
              />
            ) : (
              <EmptyState title='Chưa có nhân viên.' />
            ))
          }
        >
          <thead>
            <tr>
              <th>Nhân viên · {rows.length}</th>
              <th>Trạng thái trực</th>
              <th>Đang làm / đã xếp</th>
              <th>Giám sát / trần</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id} className={s.staffRow} data-picked={selection?.member?.id === e.id}>
                <td>
                  <button data-open-result onClick={() => pick({ member: e, mode: 'detail' })}>
                    <span>
                      <strong>{e.name}</strong>
                      <small>
                        {e.code} · {e.jobTitle}
                      </small>
                    </span>
                  </button>
                </td>
                <td>
                  {rights.operate && !e.pending && e.employment === 'ACTIVE' && !selection ? (
                    <div className={s.duty}>
                      {(Object.keys(duties) as Duty[]).map((target) => (
                        <button
                          key={target}
                          aria-label={e.code + ' · ' + duties[target]}
                          aria-pressed={target === e.duty}
                          disabled={target === e.duty}
                          onClick={() => pick({ member: e, mode: 'duty', target })}
                        >
                          {duties[target]}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className={e.pending ? s.amber : s.badge}>
                      <Icon name={e.pending ? 'swap' : 'time'} />
                      {status(e)}
                    </span>
                  )}
                </td>
                <td>
                  {e.actual} đang làm<small>{e.planned} đã xếp</small>
                </td>
                <td data-caption='Giám sát'>
                  {capacity(e)}
                  {e.monitorLimit !== null && e.monitors >= e.monitorLimit && (
                    <small className={s.amber}>
                      {e.monitors > e.monitorLimit ? 'Vượt giới hạn' : !e.monitorLimit ? 'Không giám sát' : 'Đã đủ'}
                    </small>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
        <p className={s.footnote}>Đi làm chưa đồng nghĩa với trống lịch. Chọn tên để xem chi tiết.</p>
      </main>
      {selection && (
        <StaffEditor
          key={selection.member?.id ?? 'new'}
          selected={selection}
          data={data}
          ui={ui}
          close={() => pick(undefined)}
        />
      )}
    </>
  )
}
