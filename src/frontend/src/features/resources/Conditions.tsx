import SearchSelect from '../../components/SearchSelect'
import RecordDiffViewer from '../../components/RecordDiffViewer'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PhaseRules, type PhaseRule } from './PhaseRules'
import { access } from './administration'
import { writeIntent, type Version } from './api'
import type { Revision } from './catalog'
import { Feedback, Panel, PageHeader, Search } from './Panel'
import { format } from './format'
import { match as matchText } from '../../utils/search'
import { sameVersion, type Controls } from './useAdministration'
import { Icon } from './Art'
import { ActionMenu, AnimatedTabs, EmptyState } from '../../shared/ui/Workspace'
import { useConfirmation } from '../../hooks/useConfirmation'
import { Details, type Disease, type Room } from './Directory'
import { deleteDecision } from './deleteDecision'
import s from './Resources.module.css'
import { navigateResults } from '../../utils/navigateResults'
import c from './Conditions.module.css'
import { type GroupTab, type GroupView, initialGroupView } from './groupView'

export interface Group {
  id: string
  version: number
  code: string
  name: string
  notes: string
  active: boolean
}
interface Template {
  id: string
  groupId: string
  version: number
  fields: string[]
  notes: string
  sessions: number | null
  procedures: string[]
  diagnoses: string[]
  startedAt: string
  endedAt: string | null
}
export interface ConditionCatalog extends Version {
  groups: Group[]
  templates: Template[]
  procedures: Revision<'procedures'>[]
  details: Disease[]
  rooms: Room[]
  disposable: boolean
  rules: PhaseRule[]
  policy: Revision<'policies'> | null
  diagnoses: Revision<'diagnosis-codes'>[]
  packages: Revision<'packages'>[]
}
type Props = { ui: Controls; data: ConditionCatalog; remember(code: string): void }
type Mode = 'group' | 'update' | 'status' | 'publish' | 'withdraw' | 'history'
type Selection = { mode: Mode; source: ConditionCatalog; group?: Group }
const lookup = (items: Revision<'diagnosis-codes' | 'procedures'>[], id: string) => {
  const a = items.find((x) => x.id === id)
  return a ? a.data.name + (a.status === 'ACTIVE' ? '' : ' (bản cũ)') : 'Cần đối chiếu'
}

function TemplateSummary({ value, data }: { value: Template; data: ConditionCatalog }) {
  return (
    <div className={c.summary}>
      <p>
        <b>Phiên bản {value.version}</b> · {format.format(new Date(value.startedAt))}
        {value.endedAt ? ' – ' + format.format(new Date(value.endedAt)) : ' · Đang áp dụng'}
      </p>
      <ol>
        {value.procedures.map((id) => (
          <li key={id}>{lookup(data.procedures, id)}</li>
        ))}
      </ol>
      {value.sessions !== null && <p>{value.sessions} buổi dự kiến</p>}
      {value.diagnoses.map((id, n) => (
        <p key={id}>
          {n ? 'Mã kèm' : 'Mã chính'} gợi ý · {lookup(data.diagnoses, id)}
        </p>
      ))}
      {!!value.fields.length && <p>Mục ghi nhận · {value.fields.join(', ')}</p>}
      {value.notes && <p>{value.notes}</p>}
    </div>
  )
}

function TemplateHistory({ history, data }: { history: Template[]; data: ConditionCatalog }) {
  const versions = [...history].sort((a, b) => b.version - a.version)
  return (
    <div className={c.templateHistory}>
      {versions.map((value, index) => {
        const prior = versions[index + 1]
        const fields = prior
          ? [
              {
                id: 'sessions',
                label: 'Số buổi dự kiến',
                before: prior.sessions?.toString() ?? null,
                after: value.sessions?.toString() ?? null
              },
              {
                id: 'procedures',
                label: 'Thủ thuật theo thứ tự',
                before: prior.procedures.map((id) => lookup(data.procedures, id)).join(' → '),
                after: value.procedures.map((id) => lookup(data.procedures, id)).join(' → ')
              },
              {
                id: 'diagnoses',
                label: 'Mã gợi ý theo thứ tự',
                before: prior.diagnoses.map((id) => lookup(data.diagnoses, id)).join(', '),
                after: value.diagnoses.map((id) => lookup(data.diagnoses, id)).join(', ')
              },
              { id: 'fields', label: 'Mục ghi nhận', before: prior.fields.join(', '), after: value.fields.join(', ') },
              { id: 'notes', label: 'Ghi chú mẫu', before: prior.notes, after: value.notes }
            ]
          : []
        const changes = fields.filter((field) => field.before !== field.after)
        const summary = !prior
          ? 'Bản đầu' + (value.sessions == null ? '' : ' · ' + value.sessions + ' buổi')
          : changes
              .map((field) =>
                field.id === 'sessions' && prior.sessions != null && value.sessions != null
                  ? prior.sessions + ' → ' + value.sessions + ' buổi'
                  : field.label
              )
              .join(' · ') || 'Giữ nội dung của bản trước'
        return (
          <details key={value.id} className={c.version}>
            <summary>
              <span>
                <strong>Phiên bản {value.version}</strong>
                <small>{summary}</small>
              </span>
              <span data-current={!value.endedAt}>
                {value.endedAt ? (index === 0 ? 'Đã ngừng sử dụng' : 'Đã hết hiệu lực') : 'Đang áp dụng'}
              </span>
            </summary>
            <TemplateSummary value={value} data={data} />
            {prior && changes.length > 0 && (
              <RecordDiffViewer
                compact
                title='Thay đổi so với bản trước'
                fields={changes}
                beforeLabel={'v' + prior.version}
                afterLabel={'v' + value.version}
              />
            )}
          </details>
        )
      })}
    </div>
  )
}

function TemplateChoices({
  label,
  rows,
  ids,
  set
}: {
  label: string
  rows: Revision<'procedures' | 'diagnosis-codes'>[]
  ids: string[]
  set: (next: string[]) => void
}) {
  return (
    <div className={s.field}>
      <label>
        {label}
        <SearchSelect aria-label={label} value='' onChange={(e) => set([...ids, e.target.value])}>
          <option disabled value=''>
            Chọn để thêm
          </option>
          {rows
            .filter((r) => r.status === 'ACTIVE' && !ids.includes(r.id))
            .map((r) => (
              <option key={r.id} value={r.id}>
                {r.code} · {r.data.name}
              </option>
            ))}
        </SearchSelect>
      </label>
      {ids.map((id, n) => (
        <div key={id} className={c.choice}>
          <span>
            {n + 1}. {lookup(rows, id)}
          </span>
          {n > 0 && (
            <button
              type='button'
              data-edit
              aria-label={'Đưa lên ' + lookup(rows, id)}
              onClick={() => {
                const next = ids.filter((x) => x !== id)
                next.splice(n - 1, 0, id)
                set(next)
              }}
            >
              ↑
            </button>
          )}
          <button
            type='button'
            data-edit
            aria-label={'Bỏ ' + lookup(rows, id)}
            onClick={() => set(ids.filter((x) => x !== id))}
          >
            Bỏ
          </button>
        </div>
      ))}
    </div>
  )
}

function Edit({ ui, data, selection, close, remember }: Props & { selection: Selection; close(): void }) {
  const { mode, source, group } = selection
  const history = source.templates.filter((t) => t.groupId === group?.id)
  const current = history.find((t) => !t.endedAt)
  const [code, setCode] = useState(group?.code ?? '')
  const [name, setName] = useState(group?.name ?? '')
  const [notes, setNotes] = useState(group?.notes ?? '')
  const [description, describe] = useState(current?.notes ?? '')
  const [fields, setFields] = useState(current?.fields.join('\n') ?? '')
  const [sessions, count] = useState(current?.sessions?.toString() ?? '')
  const [procedures, choose] = useState(current?.procedures ?? [])
  const [diagnoses, codes] = useState(current?.diagnoses ?? [])
  const editing = mode === 'group' || mode === 'update'
  const conflict = source.groups.some(
    (x) => x.id !== group?.id && (x.code === code || x.name.toLowerCase() === name.trim().toLowerCase())
  )
  const inactive =
    procedures.some((id) => !source.procedures.some((p) => p.id === id && p.status === 'ACTIVE')) ||
    diagnoses.some((id) => !source.diagnoses.some((p) => p.id === id && p.status === 'ACTIVE'))
  const labels = fields
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
  const repeated = new Set(labels.map((x) => x.toLowerCase())).size !== labels.length
  const limit = source.policy?.data.maxOrderProcedures
  const exceedsLimit = limit != null && procedures.length > limit
  const invalid = editing
    ? conflict || !name.trim() || !/^[A-Z0-9_-]{1,32}$/.test(code)
    : mode === 'publish' &&
      (!procedures.length ||
        exceedsLimit ||
        inactive ||
        repeated ||
        labels.some((x) => x.length > 128) ||
        (!!sessions && (!Number.isSafeInteger(Number(sessions)) || Number(sessions) < 1)))
  const titles = {
    group: 'Thêm nhóm bệnh',
    update: 'Sửa nhóm bệnh',
    publish: current ? 'Sửa mẫu liệu trình' : 'Tạo mẫu liệu trình',
    withdraw: 'Ngừng áp dụng mẫu',
    history: 'Lịch sử mẫu',
    status: group?.active ? 'Ngừng dùng nhóm' : 'Dùng lại nhóm'
  }
  const target = { id: group?.id, version: group?.version }
  const action = mode === 'publish' ? 'Lưu phiên bản' : mode === 'update' ? 'Lưu thay đổi' : titles[mode]
  function commit(reason: string) {
    const change =
      mode === 'group'
        ? { kind: mode, code, name, notes }
        : mode === 'publish'
          ? {
              kind: mode,
              ...target,
              template: {
                fields: labels,
                sessions: sessions ? Number(sessions) : null,
                procedures,
                diagnoses,
                notes: description
              }
            }
          : mode === 'withdraw'
            ? { kind: mode, ...target }
            : { kind: 'update', ...target, name, notes, active: mode === 'status' ? !group?.active : group?.active }
    remember(code)
    ui.submit(writeIntent(source, 'POST', 'catalog/conditions', change, reason || titles[mode]))
  }
  const stale = !sameVersion(source, data)
  return (
    <Panel
      title={titles[mode]}
      subtitle={group ? group.code + ' · ' + group.name : 'Danh mục bệnh'}
      ui={ui}
      action={mode === 'history' ? undefined : action}
      close={close}
      commit={commit}
      optionalReason
      invalid={invalid || stale}
      danger={mode === 'withdraw' || (mode === 'status' && !!group?.active)}
    >
      {stale && <p role='alert'>Danh mục đã đổi. Đóng và mở lại để xem phiên bản hiện hành.</p>}
      {editing && (
        <>
          <label className={s.field}>
            Mã nhóm
            <input
              required
              value={code}
              maxLength={32}
              readOnly={!!group}
              onChange={(e) => setCode(e.target.value.trim().toUpperCase())}
            />
          </label>
          <small>Dùng chữ A–Z, số, gạch ngang hoặc gạch dưới.</small>
          <label className={s.field}>
            Tên nhóm
            <input required maxLength={128} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          {conflict && <p role='alert'>Mã hoặc tên nhóm đã có trong danh mục.</p>}
          <label className={s.field}>
            Ghi chú
            <textarea maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
        </>
      )}
      {mode === 'status' && (
        <p>
          {group?.active
            ? 'Ngừng gợi ý nhóm và mẫu hiện hành. Các phiên bản trước được giữ lại.'
            : 'Nhóm sẽ có thể chọn lại. Mẫu cũ vẫn nằm trong lịch sử.'}
        </p>
      )}
      {mode === 'history' && <TemplateHistory history={history} data={source} />}
      {mode === 'withdraw' && current && <TemplateSummary value={current} data={source} />}
      {mode === 'publish' && (
        <>
          <small>Gợi ý cho bác sĩ khi lập chỉ định. Bản đã ký được giữ nguyên.</small>
          {source.packages.length > 0 && (
            <label className={s.field}>
              Thêm nhanh từ gói
              <SearchSelect
                value=''
                onChange={(e) => {
                  const pack = source.packages.find((p) => p.id === e.target.value)
                  if (!pack) return
                  const ids = pack.data.procedureIds.map(
                    (id) => source.procedures.find((r) => r.status === 'ACTIVE' && r.procedureId === id)?.id
                  )
                  if (ids.every((id): id is string => !!id)) choose([...new Set([...procedures, ...ids])])
                  if (!sessions && pack.data.defaultSessions) count(String(pack.data.defaultSessions))
                }}
              >
                <option value='' disabled>
                  Chọn gói
                </option>
                {source.packages.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={
                      !p.data.procedureIds.every((id) =>
                        source.procedures.some((x) => x.status === 'ACTIVE' && x.procedureId === id)
                      )
                    }
                  >
                    {p.data.name}
                  </option>
                ))}
              </SearchSelect>
            </label>
          )}
          <TemplateChoices label='Thủ thuật theo thứ tự' rows={source.procedures} ids={procedures} set={choose} />
          {!procedures.length && <small>Chọn ít nhất một thủ thuật đang áp dụng.</small>}
          {exceedsLimit && (
            <p role='alert'>
              Đã chọn {procedures.length} mục. Tối đa {limit} mục theo chính sách.
            </p>
          )}
          <label className={s.field}>
            Số buổi dự kiến
            <input type='number' min='1' value={sessions} onChange={(e) => count(e.target.value)} />
          </label>
          <TemplateChoices label='Mã bệnh gợi ý' rows={source.diagnoses} ids={diagnoses} set={codes} />
          <small>Mã đầu tiên là gợi ý chính. Các mã sau là gợi ý kèm.</small>
          {inactive && <p role='alert'>Đổi các mục đã ngừng hoặc có phiên bản mới trước khi lưu.</p>}
          <label className={s.field}>
            Mục ghi nhận, mỗi dòng một mục
            <textarea value={fields} onChange={(e) => setFields(e.target.value)} />
          </label>
          {(repeated || labels.some((x) => x.length > 128)) && (
            <p role='alert'>Mỗi mục tối đa 128 ký tự và không trùng tên.</p>
          )}
          <label className={s.field}>
            Ghi chú cho bác sĩ
            <textarea maxLength={1000} value={description} onChange={(e) => describe(e.target.value)} />
          </label>
        </>
      )}
    </Panel>
  )
}

export function Conditions({
  ui,
  data,
  view,
  setView
}: Omit<Props, 'remember'> & { view: GroupView; setView(view: GroupView): void }) {
  const { query, status, code, tab } = view
  const [selection, edit] = useState<Selection>()
  const manage = access(ui.user).manage
  const confirm = useConfirmation(ui.busy)
  const details = useMemo(() => {
    const index = new Map<string, ConditionCatalog['details']>()
    for (const row of data.details) {
      const list = index.get(row.groupId)
      if (list) list.push(row)
      else index.set(row.groupId, [row])
    }
    return index
  }, [data.details])
  const rows = data.groups.filter(
    (g) =>
      (!status || g.active === (status === 'active')) &&
      (matchText(g.code + ' ' + g.name, query) ||
        details.get(g.id)?.some((d) => matchText(d.code + ' ' + d.name, query)))
  )
  const group = rows.find((g) => g.code === code) ?? rows[0]
  const selectedRow = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const item = selectedRow.current
    const list = item?.parentElement
    if (!item || !list) return
    function reveal(row: HTMLElement, pane: HTMLElement) {
      const r = row.getBoundingClientRect(),
        p = pane.getBoundingClientRect()
      if (r.bottom > p.bottom) pane.scrollTop += Math.ceil(r.bottom - p.bottom)
      else if (r.top < p.top) pane.scrollTop -= Math.ceil(p.top - r.top)
    }
    reveal(item, list)
    const observer = new ResizeObserver(() => reveal(item, list))
    observer.observe(list)
    return () => observer.disconnect()
  }, [group?.id, query, status])
  const history = data.templates.filter((t) => t.groupId === group?.id)
  const current = history.find((t) => !t.endedAt)
  function open(mode: Mode) {
    edit({ mode, source: data, ...(group && mode !== 'group' ? { group } : {}) })
  }
  function remember(next: string) {
    const retain = group?.code === next
    setView({ ...(retain ? view : initialGroupView), code: next })
  }
  const blocked =
    group &&
    (history.length || data.rules.some((r) => r.groupId === group.id)
      ? 'Nhóm đã có lịch sử duyệt. Hãy ngừng dùng để giữ lịch sử.'
      : details.has(group.id)
        ? 'Xóa hoặc chuyển các bệnh chi tiết trước khi xóa nhóm.'
        : '')
  return (
    <>
      <main className={s.main + ' ' + c.page}>
        <PageHeader title='Bệnh và mẫu liệu trình'>
          {manage && (
            <button className={data.groups.length ? c.addGroup : s.primary} onClick={() => open('group')}>
              <Icon name='plus' />
              Thêm nhóm bệnh
            </button>
          )}
        </PageHeader>
        {!selection && <Feedback ui={ui} />}
        <div className={c.panes}>
          <section aria-label='Nhóm bệnh' className={c.master} onKeyDown={navigateResults}>
            <div className={c.search}>
              <div>
                <h2>
                  Nhóm bệnh <span>{rows.length}</span>
                </h2>
                <select
                  value={status}
                  aria-label='Lọc trạng thái nhóm'
                  onChange={(e) => setView({ ...view, status: e.target.value })}
                >
                  <option value=''>Tất cả</option>
                  <option value='active'>Đang dùng</option>
                  <option value='inactive'>Đã ngừng</option>
                </select>
              </div>
              <Search query={query} set={(query) => setView({ ...view, query })} label='Tìm nhóm hoặc bệnh' />
            </div>
            <div className={c.list}>
              {rows.map((g) => (
                <button
                  data-open-result
                  key={g.id}
                  ref={group?.id === g.id ? selectedRow : null}
                  aria-pressed={group?.id === g.id}
                  onClick={() => setView({ ...view, code: g.code })}
                >
                  <span>
                    <strong>{g.name}</strong>
                    <small>
                      {g.code}
                      {!g.active ? ' · Đã ngừng' : ''}
                    </small>
                  </span>
                  <span className={c.count}>{details.get(g.id)?.length ?? 0} bệnh</span>
                </button>
              ))}
              {!rows.length &&
                (query || status ? (
                  <EmptyState
                    title='Không có nhóm phù hợp.'
                    reset={() => setView({ ...view, status: '', query: '' })}
                  />
                ) : (
                  <EmptyState title='Chưa có nhóm bệnh.' />
                ))}
            </div>
          </section>
          <section aria-label='Chi tiết nhóm' className={c.detail}>
            {group ? (
              <>
                <div className={c.identity}>
                  <div>
                    <h2>{group.name}</h2>
                    <small>
                      {group.code}
                      {!group.active ? ' · Đã ngừng' : ''}
                    </small>
                  </div>
                  {manage && (
                    <ActionMenu
                      key={group.id}
                      label='Thao tác nhóm'
                      disabled={ui.busy}
                      actions={[
                        { label: 'Sửa nhóm', run: () => open('update') },
                        { label: group.active ? 'Ngừng dùng nhóm' : 'Dùng lại nhóm', run: () => open('status') },
                        ...(data.disposable
                          ? [
                              {
                                label: 'Xóa nhóm',
                                name: 'Xóa nhóm ' + group.name,
                                danger: true,
                                blocked: blocked || '',
                                run: () => confirm.ask(deleteDecision(ui, data, 'group', group))
                              }
                            ]
                          : [])
                      ]}
                    />
                  )}
                  {group.notes && <p>{group.notes}</p>}
                </div>
                <AnimatedTabs<GroupTab>
                  label='Nội dung nhóm'
                  value={tab}
                  onChange={(tab) => setView({ ...view, tab })}
                  tabs={[
                    {
                      id: 'details',
                      label: 'Bệnh chi tiết',
                      content: <Details ui={ui} data={data} key={group.id} group={group} remember={remember} />
                    },
                    {
                      id: 'templates',
                      label: 'Mẫu liệu trình',
                      content: (
                        <>
                          <div className={c.header}>
                            {history.length > 0 && (
                              <button onClick={() => open('history')}>
                                <Icon name='history' />
                                Lịch sử mẫu
                              </button>
                            )}
                            {manage && current && <button onClick={() => open('withdraw')}>Ngừng mẫu</button>}
                            {manage && group.active && (
                              <button className={s.primary} onClick={() => open('publish')}>
                                {!current && <Icon name='plus' />}
                                {current ? 'Sửa mẫu' : 'Tạo mẫu'}
                              </button>
                            )}
                          </div>
                          {current ? (
                            <TemplateSummary value={current} data={data} />
                          ) : (
                            <EmptyState title='Chưa có mẫu đang áp dụng.'>
                              {manage && group.active ? 'Tạo mẫu để gợi ý thủ thuật khi bác sĩ lập chỉ định.' : null}
                            </EmptyState>
                          )}
                        </>
                      )
                    },
                    {
                      id: 'rules',
                      label: 'Quy tắc kết hợp',
                      content: <PhaseRules key={group.id} ui={ui} data={data} group={group} remember={remember} />
                    }
                  ]}
                />
              </>
            ) : (
              <EmptyState title={data.groups.length ? 'Chưa chọn nhóm bệnh' : 'Danh mục bệnh đang trống'}>
                {data.groups.length
                  ? 'Thử tìm bằng tên hoặc mã khác.'
                  : manage
                    ? 'Thêm nhóm bệnh trước khi tạo mẫu liệu trình.'
                    : null}
              </EmptyState>
            )}
          </section>
        </div>
      </main>
      {selection && (
        <Edit remember={remember} selection={selection} data={data} ui={ui} close={() => edit(undefined)} />
      )}
      {confirm.modal}
    </>
  )
}
