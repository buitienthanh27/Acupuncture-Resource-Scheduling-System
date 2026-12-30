import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useState } from 'react'
import { ActionMenu, EmptyState } from '../../shared/ui/Workspace'
import { access } from './administration'
import { impact, saveDraft, retireVersion, type Catalog, type Kind, type Revision } from './catalog'
import { ApiError, writeIntent } from './api'
import { blank, problem, types, values } from './definitionForm'
import { Definition, VersionSummary } from './Definition'
import { Comparison, DataTable, Feedback, PageHeader, Panel, Search } from './Panel'
import { format } from './format'
import { match as matchText } from '../../utils/search'
import { sameVersion, type Controls } from './useAdministration'
import { Icon, StatusBadge } from './Art'
import ResetFilters from '../../components/ResetFilters'
import { navigateResults } from '../../utils/navigateResults'
import s from './Resources.module.css'

const states = { ACTIVE: 'Đang áp dụng', DRAFT: 'Bản nháp', SUPERSEDED: 'Đã thay thế', RETIRED: 'Đã ngừng' }
const headings = {
  procedures: 'Thủ thuật',
  packages: 'Gói điều trị',
  policies: 'Chính sách điều trị',
  'diagnosis-codes': 'Mã bệnh'
}
const nameOf = (r: Revision) => ('name' in r.data ? r.data.name : 'Chính sách điều trị')
function describe(r: Revision) {
  switch (r.kind) {
    case 'procedures':
      return (
        r.data.steps.length +
        ' bước · ' +
        r.data.totalMinutes +
        ' phút · ' +
        (r.data.requiredDeviceType ?? 'Không cần máy')
      )
    case 'packages':
      return (
        r.data.procedureIds.length +
        ' thủ thuật · ' +
        (r.data.defaultSessions === null ? 'Chưa đặt số buổi' : r.data.defaultSessions + ' buổi') +
        (r.data.sequence === 'FIXED' ? ' · Cố định' : ' · Linh hoạt')
      )
    case 'diagnosis-codes':
      return r.endedAt
        ? 'Kết thúc ' + format.format(r.endedAt)
        : r.approvedAt
          ? 'Áp dụng từ ' + format.format(r.approvedAt)
          : 'Chưa công bố'
    case 'policies':
      return r.data.uses + ' lần · ' + r.data.returnDays + ' ngày · rà soát sau ' + r.data.reviewAfter + ' buổi'
  }
}
interface Props {
  data: Catalog
  ui: Controls
  kind: Kind
}
interface Selection {
  mode: 'edit' | 'detail' | 'retire' | 'approve'
  row?: Revision
  source: Catalog
}
function CatalogEditor({
  selection,
  ui,
  data,
  kind,
  close,
  select
}: Props & {
  selection: Selection
  close(): void
  select(v: Selection): void
}) {
  const { mode, source, row } = selection
  const [code, change] = useState(row?.code ?? (kind === 'policies' ? 'DEFAULT' : ''))
  const [approver, sign] = useState('')
  const [form, set] = useState(() => row ?? blank(kind))
  const rights = access(ui.user)
  const latest = data[kind].find((r) => r.id === row?.id)
  const active = data[kind].find((r) => r.code === code && r.status === 'ACTIVE')
  const records = data[kind].filter((r) => r.code === code).sort((a, b) => b.version - a.version)
  const [affected, show] = useState<{ revision: string; orders: string[] | null }>()
  const decision = mode === 'approve' || mode === 'retire'
  const edit = mode === 'edit'
  const creating = edit && row?.status !== 'DRAFT'
  const stale = !sameVersion(source, data)
  const changed = !!row && (latest?.rowVersion !== row.rowVersion || latest?.status !== row.status)
  const compare = changed ? latest : active
  const left = compare ? values(compare, data) : {}
  const right = values(form, data)
  const status = problem(form, data)
  const savedCode = code.trim()
  const duplicate = !row && records.length > 0 && kind !== 'policies'
  const error = duplicate
    ? 'Mã đã có trong lịch sử. Chọn phiên bản trong danh sách để chỉnh sửa.'
    : (kind !== 'diagnosis-codes' && !/^[A-Z0-9_-]{1,32}$/.test(code)) || !savedCode
      ? 'Nhập mã hợp lệ.'
      : 'name' in form.data && !form.data.name.trim()
        ? 'Nhập tên hiển thị.'
        : status
  const version = creating ? (records[0]?.version ?? 0) + 1 : row?.version
  const action = edit
    ? 'Lưu bản nháp'
    : mode === 'approve'
      ? 'Phê duyệt và công bố'
      : mode === 'retire'
        ? row?.status === 'DRAFT'
          ? 'Ngừng bản nháp'
          : 'Ngừng sử dụng'
        : undefined
  const title = edit
    ? (row ? 'Soạn ' : 'Thêm ') + types[kind]
    : decision
      ? (mode === 'approve' ? 'Duyệt ' : 'Ngừng ') + types[kind]
      : nameOf(row!)
  const affectedOrders = affected?.revision === data.revision ? affected.orders : undefined
  const count = !row ? 0 : affectedOrders === null ? null : affectedOrders?.length
  const { expire } = ui
  useEffect(() => {
    if (!row || !rights.draft) return
    let live = true
    void impact(row)
      .then((rows) => {
        if (live) show({ revision: data.revision, orders: rows })
      })
      .catch((e) => {
        if (!live) return
        if (e instanceof ApiError && [401, 403].includes(e.status)) expire()
        else show({ revision: data.revision, orders: null })
      })
    return () => {
      live = false
    }
  }, [row, rights.draft, edit, data, expire])
  function save(reason: string) {
    if (edit)
      ui.submit(saveDraft(data, form.kind, savedCode, form.data, reason, row?.status === 'DRAFT' ? row : undefined))
    else if (row && mode === 'retire') ui.submit(retireVersion(data, row, reason))
    else if (row && mode === 'approve') publish(reason)
  }
  function publish(reason: string) {
    ui.submit(
      writeIntent(
        data,
        'POST',
        'catalog/' + kind + '/apply',
        {
          definition: { code: savedCode, data: form.data },
          draft: row?.status === 'DRAFT' ? { id: row.id, rowVersion: row.rowVersion } : null,
          replaces: active?.id ?? null,
          approver: approver.trim(),
          affected: affectedOrders ?? []
        },
        reason
      )
    )
  }
  const apply = edit
    ? {
        disabled: count == null || !approver.trim() || !!status || !!(stale && row),
        message: [
          savedCode + ' · ' + ('name' in form.data ? form.data.name : 'Chính sách') + ' · v' + version,
          ...Object.entries(right)
            .filter(([k, v]) => v !== left[k])
            .map(([k, v]) => k + ' · ' + (left[k] ? left[k] + ' → ' : '') + v),
          count + ' chỉ định cần kiểm tra lại. Lịch sử đã ghi được giữ nguyên.',
          'Người duyệt · ' + approver.trim()
        ].join('\n'),
        run: publish
      }
    : undefined
  const switchTo = (mode: Selection['mode']) => {
    if (latest) select({ mode, row: latest, source: data })
  }
  const editable = rights.draft && (row?.status === 'DRAFT' || row?.status === 'ACTIVE')
  const clinical = rights.clinical && row?.status === 'DRAFT'
  const canRetire =
    row?.status === 'DRAFT'
      ? rights.draft && (kind !== 'policies' || rights.clinical)
      : row?.status === 'ACTIVE' && rights.draft && kind !== 'policies'
  const rows = [...new Set([...Object.keys(left), ...Object.keys(right)])].map((k): [string, string, string] => [
    k,
    left[k] ?? '—',
    right[k] ?? '—'
  ])
  return (
    <Panel
      title={title}
      subtitle={(code || 'Mã mới') + ' · v' + version + ' · ' + (edit ? 'Bản nháp' : states[row!.status])}
      ui={ui}
      close={close}
      wide={decision || (edit && (kind === 'procedures' || kind === 'packages' || kind === 'policies'))}
      action={action}
      danger={mode === 'retire'}
      apply={apply}
      compactActions={kind === 'policies' && !!apply}
      invalid={
        changed ||
        (edit && !!error) ||
        (decision && count == null) ||
        (mode === 'approve' && (!!status || !approver.trim()))
      }
      stale={stale && !changed && (edit || decision)}
      commit={save}
    >
      {edit && (
        <>
          <div className={s.twos}>
            <label className={s.field}>
              {kind === 'diagnosis-codes' ? 'Mã bệnh' : 'Mã ' + types[kind]}
              <input
                required
                value={code}
                disabled={!!row || kind === 'policies'}
                maxLength={kind === 'diagnosis-codes' ? 64 : 32}
                onChange={(e) =>
                  change(kind === 'diagnosis-codes' ? e.target.value.trim() : e.target.value.toUpperCase().trim())
                }
              />
            </label>
            {'name' in form.data && (
              <label className={s.field}>
                Tên hiển thị
                <input
                  required
                  value={form.data.name}
                  maxLength={kind === 'procedures' ? 120 : kind === 'packages' ? 150 : 200}
                  onChange={(e) => set({ ...form, data: { ...form.data, name: e.target.value } } as typeof form)}
                />
              </label>
            )}
          </div>
          <Definition form={form} set={set} data={data} />
          {error && code && (
            <p className={s.warning} role='alert'>
              {error}
            </p>
          )}
          <label className={s.field}>
            Người duyệt chuyên môn
            <input
              maxLength={120}
              placeholder='Cần khi áp dụng ngay'
              value={approver}
              onChange={(e) => sign(e.target.value)}
            />
          </label>
          <p className={s.hint}>
            <Icon name='lock' />
            {count == null
              ? 'Chưa xác định ảnh hưởng. Chỉ có thể lưu nháp.'
              : count + ' chỉ định cần kiểm tra lại. Lưu nháp giữ nguyên bản đang dùng.'}
          </p>
        </>
      )}
      {mode === 'detail' && !changed && (!compare || compare.id === row?.id) ? (
        <VersionSummary kind={kind} entries={right} />
      ) : (
        (!edit || stale) && (
          <>
            <h3>{changed ? 'Đối chiếu với phiên bản vừa cập nhật' : 'Nội dung phiên bản'}</h3>
            <Comparison
              rows={rows}
              current={changed ? 'Vừa cập nhật' : compare ? 'Đang áp dụng' : 'Hiện tại'}
              proposed={mode === 'detail' ? 'Bản v' + version : 'Đề xuất'}
            />
          </>
        )
      )}
      {changed && (
        <p role='alert' className={s.warning}>
          Bản này đã thay đổi. Hãy đối chiếu trước khi mở lại phiên bản mới nhất.
        </p>
      )}
      {!edit && (
        <>
          {rights.draft && (
            <p className={s.hint}>
              <Icon name='work' />
              {count === undefined ? (
                <LoadingSkeleton variant='compact' label='Đang kiểm tra ảnh hưởng…' />
              ) : count === null ? (
                'Chưa đọc được ảnh hưởng. Hãy tải lại.'
              ) : (
                count + ' chỉ định cần kiểm tra lại. Giữ nguyên công việc đang chạy.'
              )}
            </p>
          )}
          {mode === 'approve' && (
            <label className={s.field}>
              Người duyệt chuyên môn
              <input required maxLength={120} value={approver} onChange={(e) => sign(e.target.value)} />
            </label>
          )}
          {mode === 'approve' && status && (
            <p role='alert' className={s.warning}>
              {status}
            </p>
          )}
          {!!affectedOrders?.length && (
            <details>
              <summary>Xem mã chỉ định bị ảnh hưởng</summary>
              <ul>
                {affectedOrders.map((id) => (
                  <li key={id}>{id}</li>
                ))}
              </ul>
            </details>
          )}
          <small>
            {kind === 'diagnosis-codes'
              ? 'Lịch sử và số buổi cùng mã được giữ nguyên. Không tự động thay mã bệnh.'
              : 'Chỉ định đã duyệt giữ phiên bản cũ. Kiểm tra lại trước việc chưa bắt đầu.'}
          </small>
          {mode === 'detail' && (
            <>
              <h3>Lịch sử phiên bản</h3>
              {records.map((item) => (
                <button
                  type='button'
                  key={item.id}
                  aria-pressed={item.id === row?.id}
                  onClick={() => select({ row: item, mode: 'detail', source: data })}
                >
                  v{item.version} · {states[item.status]}
                  {item.approvedAt ? ' · ' + format.format(item.approvedAt) : ''}
                </button>
              ))}
              <div className={s.inline}>
                {editable && !changed && (
                  <button type='button' onClick={() => switchTo('edit')}>
                    {row?.status === 'ACTIVE' ? 'Chỉnh sửa' : 'Sửa bản nháp'}
                  </button>
                )}
                {canRetire && !changed && (
                  <button type='button' onClick={() => switchTo('retire')}>
                    Ngừng dùng
                  </button>
                )}
                {clinical && !changed && (
                  <button type='button' className={s.primary} onClick={() => switchTo('approve')}>
                    Đối chiếu và duyệt
                  </button>
                )}
              </div>
            </>
          )}
        </>
      )}
    </Panel>
  )
}

export function CatalogPage({ data, ui, kind }: Props) {
  const [selection, pick] = useState<Selection>()
  const [query, search] = useState(''),
    [state, filter] = useState('')
  const rights = access(ui.user)
  const rows = data[kind]
    .filter((r) => matchText(r.code + ' ' + nameOf(r), query) && (!state || r.status === state))
    .sort((a, b) => a.code.localeCompare(b.code, 'vi', { numeric: true }) || b.version - a.version)
  return (
    <>
      <main className={s.main + ' ' + s.directory} onKeyDown={navigateResults}>
        <PageHeader title={headings[kind]}>
          {rights.draft &&
            (kind !== 'policies' || !data.policies.some((p) => p.status === 'DRAFT' || p.status === 'ACTIVE')) && (
              <button className={s.primary} onClick={() => pick({ mode: 'edit', source: data })}>
                <Icon name='plus' />
                Thêm {types[kind]}
              </button>
            )}
        </PageHeader>
        {!selection && <Feedback ui={ui} />}
        <Search query={query} set={search} label={'Tìm mã hoặc tên ' + types[kind]}>
          <select aria-label='Lọc phiên bản' value={state} onChange={(e) => filter(e.target.value)}>
            <option value=''>Tất cả trạng thái</option>
            {Object.entries(states)
              .filter(([k]) => rights.draft || k === 'ACTIVE')
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </select>
          {state && !!rows.length && (
            <ResetFilters
              reset={() => {
                search('')
                filter('')
              }}
            />
          )}
        </Search>
        <DataTable
          label={headings[kind]}
          empty={
            !rows.length &&
            (data[kind].length ? (
              <EmptyState
                title='Không có kết quả phù hợp.'
                reset={() => {
                  search('')
                  filter('')
                }}
              />
            ) : (
              <EmptyState title={'Chưa có ' + types[kind] + '.'} />
            ))
          }
        >
          <thead>
            <tr>
              <th>
                {headings[kind]} · {rows.length}
              </th>
              <th>Chi tiết</th>
              <th>Phiên bản</th>
              <th>Trạng thái</th>
              {rights.draft && <th>Thao tác</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} data-picked={r.id === selection?.row?.id} className={s.versionRow}>
                <td>
                  <button
                    data-open-result
                    onClick={() => pick({ mode: 'detail', row: r, source: data })}
                    aria-label={r.code + ' · ' + nameOf(r) + ' · v' + r.version}
                  >
                    <span>
                      <strong>{nameOf(r)}</strong>
                      <small>{r.code}</small>
                    </span>
                  </button>
                </td>
                <td>{describe(r)}</td>
                <td data-caption='Phiên bản'>v{r.version}</td>
                <td>
                  <StatusBadge state={r.status}>{states[r.status]}</StatusBadge>
                </td>
                {rights.draft && (
                  <td>
                    <div className={s.rowActions}>
                      {r.status === 'ACTIVE' || r.status === 'DRAFT' ? (
                        <>
                          <button onClick={() => pick({ mode: 'edit', row: r, source: data })}>Sửa</button>
                          {kind === 'policies' && r.status === 'ACTIVE' ? (
                            <button onClick={() => pick({ mode: 'detail', row: r, source: data })}>Lịch sử</button>
                          ) : (
                            <ActionMenu
                              label={'Thao tác ' + r.code + ' v' + r.version}
                              disabled={ui.busy}
                              actions={[
                                { label: 'Xem lịch sử', run: () => pick({ mode: 'detail', row: r, source: data }) },
                                {
                                  label: 'Ngừng dùng',
                                  danger: true,
                                  run: () => pick({ mode: 'retire', row: r, source: data })
                                }
                              ]}
                            />
                          )}
                        </>
                      ) : (
                        <button onClick={() => pick({ mode: 'detail', row: r, source: data })}>Xem</button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </DataTable>
        <p className={s.footnote}>
          {rights.draft
            ? 'Chọn tên để xem lịch sử. Khi sửa bản đang áp dụng, hệ thống tự tạo phiên bản mới.'
            : 'Chỉ hiển thị các phiên bản đang áp dụng.'}
        </p>
      </main>
      {selection && (
        <CatalogEditor
          key={selection.mode + selection.row?.id + selection.source.revision}
          selection={selection}
          data={data}
          ui={ui}
          kind={kind}
          close={() => pick(undefined)}
          select={pick}
        />
      )}
    </>
  )
}
