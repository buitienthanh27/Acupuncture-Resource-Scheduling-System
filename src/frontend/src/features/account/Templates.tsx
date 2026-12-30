import SearchSelect from '../../components/SearchSelect'
import { useEditorState } from './EditorMemory'
import { useState } from 'react'
import { Drawer } from '../dispatch/Workspace'
import { Icon } from '../resources/Art'
import { List, Search, Shell } from './SystemLayout'
import { useSystem, type SystemState } from '../../hooks/useSystem'
import {
  affected,
  directory,
  labels,
  match,
  personalAction,
  positions,
  templateOf,
  toggle,
  type Directory,
  type Template
} from './system'
import s from './System.module.css'

type Mode = 'view' | 'new' | 'edit' | 'assign'
type Props = {
  ui: SystemState<Directory>
  data: Directory
  item: Template
  mode: Mode
  change: (mode: Mode) => void
  close: () => void
}
const initial: Template = { name: '', position: 'RECEPTION', id: '', actions: [], version: 0, active: true }

export function Templates() {
  const ui = useSystem(directory),
    data = ui.data
  const [query, search] = useState(''),
    [position, filter] = useState(''),
    [state, status] = useState('active')
  const [panel, open] = useEditorState<{ item: Template; mode: Mode } | undefined>('template-panel', undefined)
  const rows =
    data?.templates.filter(
      (t) =>
        (!position || position === t.position) && (!state || (state === 'active') === t.active) && match(t.name, query)
    ) ?? []
  const close = () => {
    open(undefined)
    ui.reset()
    if (ui.uncertain) ui.refresh()
  }
  return (
    <Shell
      ui={ui}
      title='Mẫu phân quyền'
      actions={
        <button
          className={s.primary}
          onClick={() => open({ item: { ...initial, position: position || initial.position }, mode: 'new' })}
        >
          <Icon name='plus' />
          Tạo mẫu mới
        </button>
      }
      drawer={
        panel &&
        data && (
          <TemplatePanel
            key={panel.mode}
            data={data}
            ui={ui}
            {...panel}
            close={close}
            change={(mode) => {
              ui.reset()
              open({ ...panel, mode })
            }}
          />
        )
      }
    >
      {data && (
        <List
          rows={rows}
          columns={['Tên mẫu', 'Vị trí', 'Quyền', 'Tài khoản', 'Trạng thái', 'Thao tác']}
          resetLabel='Đặt lại'
          reset={
            position || state !== 'active'
              ? () => {
                  search('')
                  filter('')
                  status('active')
                }
              : undefined
          }
          empty={
            data.templates.length
              ? 'Không tìm thấy mẫu phù hợp.'
              : 'Chưa có mẫu phân quyền. Tạo mẫu đầu tiên cho một vị trí.'
          }
          filters={
            <>
              <Search label='Tìm tên mẫu' value={query} onChange={search} />
              <select aria-label='Vị trí áp dụng' value={position} onChange={(e) => filter(e.target.value)}>
                <option value=''>Tất cả vị trí</option>
                {Object.entries(positions).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
              <select aria-label='Trạng thái mẫu' value={state} onChange={(e) => status(e.target.value)}>
                <option value=''>Trạng thái</option>
                <option value='active'>Đang dùng</option>
                <option value='off'>Đã ngừng</option>
              </select>
            </>
          }
          render={(t) => (
            <tr key={t.id} aria-selected={panel?.item.id === t.id}>
              <td>
                <strong>{t.name}</strong>
                <small>Phiên bản {t.version}</small>
              </td>
              <td data-field='Vị trí'>{positions[t.position]}</td>
              <td data-field='Quyền'>
                {t.actions.length} / {data.options[t.position]?.length}
              </td>
              <td data-field='Tài khoản'>{affected(data, t.id).length}</td>
              <td data-field='Trạng thái'>
                <span className={s.badge} data-off={!t.active}>
                  {t.active ? 'Đang dùng' : 'Đã ngừng'}
                </span>
              </td>
              <td>
                <button data-open-result className={s.text} onClick={() => open({ item: t, mode: 'view' })}>
                  Chi tiết
                </button>
              </td>
            </tr>
          )}
        />
      )}
    </Shell>
  )
}

function TemplatePanel({ data, ui, item, mode, change, close }: Props) {
  const [form, set, restored] = useEditorState('template-editor-' + mode, item),
    [query, search] = useState(''),
    [target, choose] = useState('')
  const [source, copy] = useState('')
  const choices = data.options[form.position] ?? []
  const separate = (data.personalGrants[form.position] ?? []).map(personalAction)
  const members = affected(data, item.id)
  const editing = mode === 'edit' || mode === 'new'
  const candidates = data.accounts.filter(
    (a) =>
      a.id !== ui.user.id &&
      (!['DOCTOR', 'TECHNICIAN', 'GUIDE'].includes(item.position) ||
        data.employees.some(
          (e) =>
            e.id === a.employeeId &&
            e.employment === 'ACTIVE' &&
            (item.position !== 'DOCTOR' || e.canExamine) &&
            (item.position !== 'TECHNICIAN' || e.canTreat)
        )) &&
      data.members.some((m) => m.userId === a.id && m.position === item.position) &&
      !members.some((m) => m.id === a.id)
  )
  const filtered = candidates.filter((a) => match(a.username + ' ' + a.displayName, query))
  const selected = filtered.find((a) => a.id === target)
  const duplicate = data.templates.some(
    (t) =>
      t.active &&
      t.id !== item.id &&
      t.position === form.position &&
      t.name.toLocaleLowerCase('vi') === form.name.trim().toLocaleLowerCase('vi')
  )
  const changes = [
    ...form.actions.filter((a) => !item.actions.includes(a)).map((a) => '+ ' + labels[a]),
    ...item.actions.filter((a) => !form.actions.includes(a)).map((a) => '− ' + labels[a])
  ]
  const current = data.templates.find((t) => t.id === item.id)
  const conflict = !!item.id && current?.version !== item.version
  const blocked = ui.busy || ui.uncertain || conflict
  const path = 'role-templates/' + item.id
  const expectedVersion = item.version
  const impact = members.length ? '\n' + members.length + ' tài khoản đang gắn mẫu sẽ phải đăng nhập lại.' : ''
  function submit() {
    if (!form.name.trim() || duplicate || blocked) return
    const fields = { name: form.name.trim(), actions: form.actions }
    if (mode === 'new')
      return void ui.run(
        () => ui.command('role-templates', { ...fields, position: form.position }),
        'Đã tạo mẫu phân quyền.',
        close
      )
    ui.confirm.ask({
      title: 'Áp dụng thay đổi quyền?',
      message: [item.name + (fields.name !== item.name ? ' → ' + fields.name : ''), ...changes].join('\n') + impact,
      action: 'Áp dụng thay đổi',
      run: () =>
        void ui.run(() => ui.command(path, { ...fields, expectedVersion }, 'PATCH'), 'Đã lưu mẫu phân quyền.', close)
    })
  }
  function assign() {
    if (!selected) return
    const old = templateOf(data, selected.grants.find((g) => g.position === item.position)?.templateId ?? null)
    ui.confirm.ask({
      title: 'Gán mẫu phân quyền?',
      message:
        selected.displayName +
        ' · ' +
        selected.username +
        '\n' +
        positions[item.position] +
        ' · ' +
        (old?.name ?? 'Chưa gán') +
        ' → ' +
        item.name +
        '\nCác phiên hiện tại của tài khoản này sẽ kết thúc.',
      action: 'Gán mẫu',
      run: () =>
        void ui.run(
          () =>
            ui.command(path + '/assign', {
              expectedVersion,
              userId: selected.id,
              expectedUserVersion: selected.version
            }),
          'Đã gán mẫu phân quyền.',
          close
        )
    })
  }
  function stop() {
    ui.confirm.ask({
      title: 'Ngừng sử dụng mẫu?',
      danger: true,
      action: 'Ngừng sử dụng',
      message: item.name + impact + (members.length ? ' Vị trí này sẽ không truy cập được đến khi đổi mẫu.' : ''),
      run: () => void ui.run(() => ui.command(path, { expectedVersion }, 'DELETE'), 'Đã ngừng sử dụng mẫu.', close)
    })
  }
  const title =
    mode === 'new'
      ? 'Tạo mẫu phân quyền'
      : mode === 'edit'
        ? 'Chỉnh sửa mẫu'
        : mode === 'assign'
          ? 'Gán mẫu cho tài khoản'
          : item.name
  return (
    <Drawer
      title={title}
      sub={mode === 'new' ? 'Một mẫu cho một vị trí' : positions[item.position] + ' · Phiên bản ' + item.version}
      close={close}
      restored={restored && editing}
      busy={ui.busy}
      feedback={ui.feedback}
      footer={
        editing ? (
          <button
            className={s.primary}
            form='template'
            disabled={
              blocked ||
              duplicate ||
              !form.name.trim() ||
              (mode === 'edit' && !changes.length && form.name.trim() === item.name)
            }
          >
            {ui.busy ? 'Đang lưu…' : mode === 'new' ? 'Tạo mẫu' : 'Lưu thay đổi'}
          </button>
        ) : mode === 'assign' ? (
          <button className={s.primary} disabled={!selected || blocked} onClick={assign}>
            Gán mẫu
          </button>
        ) : (
          item.active && (
            <>
              <button onClick={() => change('assign')} disabled={blocked}>
                Gán mẫu
              </button>
              <button className={s.primary} onClick={() => change('edit')} disabled={blocked}>
                Chỉnh sửa
              </button>
            </>
          )
        )
      }
    >
      {mode === 'assign' ? (
        <div className={s.form}>
          <strong>{item.name}</strong>
          <div data-no-dirty>
            <Search label='Tìm tài khoản đủ điều kiện' value={query} onChange={search} />
          </div>
          {filtered.map((a) => (
            <label className={s.choice} key={a.id}>
              <input
                type='radio'
                name='recipient'
                value={a.id}
                checked={target === a.id}
                onChange={() => choose(a.id)}
              />
              {a.displayName} · {a.username}
            </label>
          ))}
          {candidates.length > 0 && !filtered.length && <p role='status'>Không có tài khoản khớp tìm kiếm.</p>}
          {!candidates.length && <p>Chưa có tài khoản khác đủ điều kiện tại vị trí này.</p>}
          {selected && (
            <p>
              Đang chọn {selected.displayName} · {selected.username}
            </p>
          )}
        </div>
      ) : (
        <form
          className={s.form}
          id='template'
          onSubmit={(e) => {
            e.preventDefault()
            if (editing) submit()
          }}
        >
          {restored && (
            <p role='status'>
              {conflict
                ? 'Mẫu đã đổi. Bản hiện tại: ' +
                  (current
                    ? current.name + ' · ' + current.actions.map((a) => labels[a]).join(', ')
                    : 'Không còn khả dụng') +
                  '. Đóng để tải bản mới.'
                : 'Đã khôi phục nháp. Kiểm tra lại trước khi lưu.'}
            </p>
          )}
          {editing && (
            <label>
              Tên mẫu
              <input
                required
                maxLength={80}
                name='name'
                value={form.name}
                aria-invalid={duplicate}
                aria-describedby={duplicate ? 'duplicate' : undefined}
                onChange={(e) => set({ ...form, name: e.target.value })}
              />
              {duplicate && (
                <small role='alert' id='duplicate'>
                  Tên mẫu đã tồn tại trong vị trí này.
                </small>
              )}
            </label>
          )}
          {mode === 'new' && (
            <div className={s.pair}>
              <label>
                Vị trí
                <select
                  value={form.position}
                  onChange={(e) => {
                    copy('')
                    set({ ...form, position: e.target.value, actions: [] })
                  }}
                >
                  {Object.entries(positions).map(([k, v]) => (
                    <option value={k} key={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Sao chép quyền từ
                <SearchSelect
                  value={source}
                  onChange={(e) => {
                    copy(e.target.value)
                    const actions = templateOf(data, e.target.value)?.actions ?? []
                    set({
                      ...form,
                      actions: actions.filter(
                        (action) =>
                          !['TRACK_OPEN_COURSES', 'ASSIGN_RECORD_CHECK'].includes(action) &&
                          !(form.position === 'DOCTOR' && action === 'REQUEST_DETAIL') &&
                          !action.startsWith('HISTORY_') &&
                          !/^(ENTRY_|PERIOD_)/.test(action)
                      )
                    })
                  }}
                >
                  <option value=''>Mẫu trống</option>
                  {data.templates
                    .filter((t) => t.active && t.position === form.position)
                    .map((t) => (
                      <option value={t.id} key={t.id}>
                        {t.name}
                      </option>
                    ))}
                </SearchSelect>
              </label>
            </div>
          )}
          <div className={s.between}>
            <h3>Quyền trong mẫu</h3>
            <span>
              {form.actions.length} / {choices.length}
            </span>
          </div>
          {editing && (
            <div data-no-dirty>
              <Search label='Tìm quyền' value={query} onChange={search} />
            </div>
          )}
          <div className={s.options}>
            {choices
              .filter((a) => match(labels[a] ?? a, query))
              .map((a) => (
                <label className={s.choice} key={a}>
                  <input
                    type='checkbox'
                    disabled={!editing || blocked}
                    checked={form.actions.includes(a)}
                    onChange={() => set({ ...form, actions: toggle(form.actions, a) })}
                  />
                  {labels[a] ?? a}
                  {a.startsWith('HISTORY_') ? (
                    <small>Cần cấp riêng trên tài khoản</small>
                  ) : ['TRACK_OPEN_COURSES', 'ASSIGN_RECORD_CHECK'].includes(a) ? (
                    <small>Chọn thủ công cho mẫu này</small>
                  ) : (
                    separate.includes(a) && <small>Quyền riêng</small>
                  )}
                </label>
              ))}
          </div>
          {separate.length > 0 && (
            <p>Quyền riêng chỉ có hiệu lực khi được cấp cả trên tài khoản và đủ điều kiện chuyên môn.</p>
          )}
          {mode === 'view' && (
            <>
              <h3>Tài khoản đang gắn mẫu ({members.length})</h3>
              {members.map((a) => (
                <div key={a.id}>
                  {a.displayName} · {a.username}
                </div>
              ))}
              {item.active && (
                <button className={s.danger} type='button' disabled={blocked} onClick={stop}>
                  Ngừng sử dụng
                </button>
              )}
            </>
          )}
        </form>
      )}
    </Drawer>
  )
}
