import SearchSelect from '../../components/SearchSelect'
import { useEditorState } from './EditorMemory'
import { useState } from 'react'
import { DeskModal } from '../Confirmation'
import { Drawer } from '../dispatch/Workspace'
import { Icon } from '../resources/Art'
import { roles } from '../resources/resources'
import { OneTime } from './Auth'
import { List, Search, Shell } from './SystemLayout'
import { useSystem, type SystemState } from '../../hooks/useSystem'
import {
  currentTemplate,
  directory,
  match,
  labels,
  personalAction,
  positions,
  status,
  templateOf,
  toggle,
  type Directory,
  type Account,
  type Grant,
  type Profile
} from './system'
import s from './System.module.css'
import d from './Desk.module.css'

const employee = (data: Directory, id: string | null) => data.employees.find((e) => e.id === id)
const names = (a: Profile) =>
  [...a.roles.map((r) => roles[r]), ...a.grants.map((g) => positions[g.position])].join(' · ')
const summary = (a: Profile, data: Directory) =>
  [
    names(a),
    ...a.grants.map((g) =>
      [
        positions[g.position],
        g.templateId
          ? (templateOf(data, g.templateId)?.name ?? 'Mẫu không còn trong danh sách') + ' · v' + g.templateVersion
          : 'Theo vị trí',
        ...g.permissions.map((k) => labels[k])
      ].join(' · ')
    )
  ].join('\n')
const protectedUser = (a: Account, userId: string) => a.id === userId || a.roles.includes('OWNER')
type Panel = { item?: Account; edit: boolean }
type Temp = { name: string; value: string }
export function Accounts() {
  const ui = useSystem(directory),
    data = ui.data
  const [panel, show] = useEditorState<Panel | undefined>('account-panel', undefined),
    [secret, give] = useState<Temp>()
  const [query, search] = useState(''),
    [filter, select] = useState(''),
    [scope, position] = useState('')
  const close = () => {
    show(undefined)
    ui.reset()
    if (ui.uncertain) ui.refresh()
  }
  const rows =
    data?.accounts.filter(
      (a) =>
        (!filter || status(a) === filter) &&
        (!scope || a.roles.includes(scope) || a.grants.some((g) => g.position === scope)) &&
        match(
          [a.username, a.displayName, employee(data, a.employeeId)?.name, employee(data, a.employeeId)?.code].join(' '),
          query
        )
    ) ?? []
  return (
    <Shell
      ui={ui}
      title='Quản lý tài khoản'
      actions={
        <button className={s.primary} onClick={() => show({ edit: true })}>
          <Icon name='plus' />
          Thêm tài khoản
        </button>
      }
      drawer={
        panel &&
        data && (
          <ProfilePanel
            {...panel}
            ui={ui}
            data={data}
            close={close}
            give={give}
            change={() => show({ ...panel, edit: true })}
          />
        )
      }
    >
      {data && (
        <List
          rows={rows}
          empty='Không tìm thấy tài khoản phù hợp.'
          reset={
            scope || filter
              ? () => {
                  search('')
                  position('')
                  select('')
                }
              : undefined
          }
          columns={['Tài khoản', 'Nhân viên liên kết', 'Vai trò / Vị trí', 'Trạng thái', 'Thao tác']}
          filters={
            <>
              <Search label='Tìm tên, tài khoản, mã NV' value={query} onChange={search} />
              <SearchSelect aria-label='Vai trò hoặc vị trí' value={scope} onChange={(e) => position(e.target.value)}>
                <option value=''>Vai trò, vị trí</option>
                {Object.entries({ ...roles, ...positions }).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </SearchSelect>
              <select aria-label='Trạng thái tài khoản' value={filter} onChange={(e) => select(e.target.value)}>
                <option value=''>Trạng thái</option>
                {['Hoạt động', 'Đã khóa', 'Chờ đổi mật khẩu', 'Mật khẩu tạm hết hạn'].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </>
          }
          render={(a) => {
            const person = employee(data, a.employeeId)
            return (
              <tr key={a.id} aria-selected={panel?.item?.id === a.id}>
                <td>
                  <div className={s.person}>
                    <span aria-hidden='true'>
                      {a.displayName
                        .trim()
                        .split(/\s+/)
                        .slice(-2)
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase()}
                    </span>
                    <div>
                      <strong>{a.displayName}</strong>
                      <small>
                        {a.username}
                        {a.id === ui.user.id ? ' · Bạn' : ''}
                      </small>
                    </div>
                  </div>
                </td>
                <td data-field='Nhân viên'>{person ? person.code + ' · ' + person.name : '—'}</td>
                <td data-field='Vai trò, vị trí'>{names(a) || 'Chưa cấp'}</td>
                <td data-field='Trạng thái'>
                  <span className={s.badge} data-off={!a.active} data-warn={a.temporary}>
                    {status(a)}
                  </span>
                </td>
                <td>
                  <button
                    data-open-result
                    className={s.text}
                    aria-label={'Chi tiết ' + a.username}
                    onClick={() => show({ item: a, edit: false })}
                  >
                    Chi tiết
                  </button>
                </td>
              </tr>
            )
          }}
        />
      )}
      {secret && (
        <DeskModal title='Mật khẩu tạm chỉ hiển thị một lần'>
          <div className={d.once}>
            <strong>{secret.name}</strong>
            <OneTime temporary value={secret.value} finish={() => give(undefined)} />
          </div>
        </DeskModal>
      )}
    </Shell>
  )
}

function ProfilePanel({
  item,
  edit,
  data,
  ui,
  close,
  change,
  give
}: Panel & {
  data: Directory
  ui: SystemState<Directory>
  close: () => void
  change: () => void
  give: (t: Temp) => void
}) {
  const [form, set, restored] = useEditorState<Profile>(
    'account-editor',
    item
      ? {
          username: item.username,
          displayName: item.displayName,
          employeeId: item.employeeId,
          roles: item.roles,
          grants: item.grants
        }
      : { username: '', displayName: '', employeeId: null, roles: [], grants: [] }
  )
  const person = employee(data, form.employeeId)
  const name = form.displayName.trim() + ' · ' + form.username.trim()
  const latest = item && data.accounts.find((a) => a.id === item.id)
  const conflict = !!item && item.version !== latest?.version
  const disabled = ui.uncertain || ui.busy || conflict
  const duplicate = data.accounts.some(
    (a) => a.id !== item?.id && a.username.toLowerCase() === form.username.trim().toLowerCase()
  )
  const error =
    form.employeeId && !person
      ? 'Nhân viên không còn trong danh sách. Kiểm tra lại liên kết.'
      : form.grants.some((g) => ['GUIDE', 'DOCTOR', 'TECHNICIAN'].includes(g.position) && !person)
        ? 'Chọn nhân viên liên kết cho vị trí này.'
        : form.grants.some(
              (g) =>
                (g.position === 'DOCTOR' && !person?.canExamine) || (g.position === 'TECHNICIAN' && !person?.canTreat)
            )
          ? 'Nhân viên chưa đủ năng lực cho vị trí này.'
          : form.grants.some((g) => !currentTemplate(g, templateOf(data, g.templateId)))
            ? 'Mẫu đã thay đổi hoặc ngừng dùng. Chọn lại để đối chiếu quyền.'
            : ''
  const finish = ({ temporaryPassword }: { temporaryPassword?: string }) => {
    close()
    if (temporaryPassword) give({ name, value: temporaryPassword })
  }
  function save(active: boolean) {
    if (disabled) return
    if (!item) return void ui.run(() => ui.command('system/accounts', form), '', finish)
    const locking = item.active !== active
    const action = locking ? (active ? 'Mở khóa tài khoản' : 'Khóa tài khoản') : 'Lưu thay đổi'
    ui.confirm.ask({
      title: action + '?',
      action,
      danger: !active,
      message:
        name +
        '\n' +
        (locking ? '' : summary(item, data) + '\n→ ' + summary(form, data) + '\n') +
        'Các phiên đang mở của tài khoản này sẽ kết thúc.',
      run: () =>
        void ui.run(
          () =>
            locking && !active
              ? ui.command('system/accounts/' + item.id + '/lock', { expectedVersion: item.version }).then(() => ({}))
              : ui.command('system/accounts/' + item.id, { ...form, active, expectedVersion: item.version }, 'PATCH'),
          'Đã cập nhật tài khoản.',
          finish
        )
    })
  }
  function reset() {
    if (!item) return
    ui.confirm.ask({
      title: 'Cấp lại mật khẩu tạm?',
      message: name + '\nMật khẩu và các phiên cũ sẽ hết hiệu lực.',
      action: 'Cấp lại mật khẩu',
      run: () =>
        void ui.run(
          () => ui.command('users/' + item.id + '/reset-password', { expectedVersion: item.version }),
          '',
          finish
        )
    })
  }
  const changed =
    !item ||
    form.displayName.trim() !== item.displayName ||
    form.employeeId !== item.employeeId ||
    form.roles !== item.roles ||
    form.grants !== item.grants
  const canSave =
    changed &&
    !disabled &&
    !error &&
    !duplicate &&
    !!form.displayName.trim() &&
    !!form.username.trim() &&
    !!(form.roles.length || form.grants.length)
  function update(next: Grant) {
    set({ ...form, grants: form.grants.map((g) => (g.position === next.position ? next : g)) })
  }
  const protectedAccount = item && protectedUser(item, ui.user.id)
  return (
    <Drawer
      title={edit ? (item ? 'Chỉnh sửa tài khoản' : 'Thêm tài khoản') : form.displayName}
      sub={item ? item.username + ' · ' + status(item) : 'Mật khẩu tạm có hiệu lực 24 giờ'}
      close={close}
      busy={ui.busy}
      restored={restored && edit}
      feedback={ui.feedback}
      footer={
        edit ? (
          <button form='profile' disabled={!canSave} className={s.primary}>
            {ui.busy ? 'Đang lưu…' : item ? 'Lưu thay đổi' : 'Tạo tài khoản'}
          </button>
        ) : (
          !protectedAccount && (
            <button key='edit' type='button' className={s.primary} onClick={change} disabled={disabled}>
              Chỉnh sửa
            </button>
          )
        )
      }
    >
      {!edit && item ? (
        <div className={s.form}>
          <dl className={d.detail}>
            <dt>Nhân viên</dt>
            <dd>
              {person
                ? person.code + ' · ' + person.name
                : form.employeeId
                  ? 'Không còn trong danh sách'
                  : 'Chưa liên kết'}
            </dd>
            <dt>Vai trò / Vị trí</dt>
            <dd>{names(form)}</dd>
          </dl>
          {form.grants.map((g) => {
            const t = templateOf(data, g.templateId)
            return (
              <section key={g.position}>
                <h3>{positions[g.position]}</h3>
                <p>
                  {!currentTemplate(g, t)
                    ? 'Mẫu đã thay đổi hoặc ngừng dùng'
                    : t
                      ? t.name + ' · Phiên bản ' + t.version
                      : 'Theo vị trí'}
                </p>
                {g.permissions.map((k) => (
                  <div key={k}>
                    {labels[k]}
                    {!currentTemplate(g, t)
                      ? ' · Cần đối chiếu'
                      : t && !t.actions.includes(personalAction(k))
                        ? ' · Mẫu không cho phép'
                        : ''}
                  </div>
                ))}
              </section>
            )
          })}
          {protectedAccount ? (
            <p>
              {item.id === ui.user.id ? 'Bạn đang sử dụng tài khoản này.' : 'Tài khoản Chủ phòng khám được bảo vệ.'}
            </p>
          ) : (
            <div className={s.row}>
              {item.active && (
                <button onClick={reset} disabled={disabled}>
                  Cấp lại mật khẩu
                </button>
              )}
              <button
                className={item.active ? s.danger : s.text}
                onClick={() => save(!item.active)}
                disabled={disabled}
              >
                {item.active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <form
          id='profile'
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault()
            if (canSave) save(item?.active ?? true)
          }}
        >
          {restored && (
            <p role='status'>
              {conflict
                ? 'Tài khoản đã đổi. Đang lưu trên máy chủ: ' +
                  (latest ? latest.displayName + ' · ' + summary(latest, data) : 'Không còn khả dụng') +
                  '. Đóng để tải bản mới.'
                : 'Đã khôi phục nháp. Kiểm tra lại trước khi lưu.'}
            </p>
          )}
          <label>
            Tên đăng nhập
            <input
              name='username'
              autoComplete='off'
              maxLength={64}
              required
              value={form.username}
              readOnly={!!item}
              aria-invalid={duplicate}
              onChange={(e) => set({ ...form, username: e.target.value })}
            />
            {duplicate && <small role='alert'>Tên đăng nhập đã được sử dụng.</small>}
          </label>
          <label>
            Họ tên hiển thị
            <input
              name='displayName'
              maxLength={120}
              required
              value={form.displayName}
              onChange={(e) => set({ ...form, displayName: e.target.value })}
            />
          </label>
          <label>
            Nhân viên liên kết
            <SearchSelect
              name='employeeId'
              value={form.employeeId ?? ''}
              onChange={(e) =>
                set({
                  ...form,
                  employeeId: e.target.value || null,
                  grants: form.grants.map((g) => ({ ...g, medicalStaff: false, permissions: [] }))
                })
              }
            >
              <option value=''>Chưa liên kết</option>
              {data.employees
                .filter(
                  (e) =>
                    e.id === form.employeeId ||
                    (e.employment === 'ACTIVE' &&
                      !data.accounts.some((a) => a.id !== item?.id && a.employeeId === e.id))
                )
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.code} · {e.name}
                  </option>
                ))}
            </SearchSelect>
            {error && <small role='alert'>{error}</small>}
          </label>
          <fieldset>
            <legend>Vai trò tại quầy</legend>
            <div className={s.pair}>
              {['ADMIN', 'TEAM_LEAD'].map((r) => (
                <label className={s.choice} key={r}>
                  <input
                    type='checkbox'
                    checked={form.roles.includes(r)}
                    disabled={!!form.grants.length}
                    onChange={() => set({ ...form, roles: toggle(form.roles, r) })}
                  />
                  {roles[r]}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Vị trí làm việc</legend>
            <div className={s.pair}>
              {Object.entries(positions).map(([k, v]) => {
                const has = form.grants.some((g) => g.position === k)
                return (
                  <label key={k} className={s.choice}>
                    <input
                      type='checkbox'
                      checked={has}
                      disabled={!!form.roles.length}
                      onChange={() =>
                        set({
                          ...form,
                          grants: has
                            ? form.grants.filter((g) => g.position !== k)
                            : [
                                ...form.grants,
                                {
                                  position: k,
                                  permissions: [],
                                  templateId: null,
                                  templateVersion: null,
                                  medicalStaff: false
                                }
                              ]
                        })
                      }
                    />
                    {v}
                  </label>
                )
              })}
            </div>
          </fieldset>
          <p>Chọn vai trò tại quầy hoặc các vị trí làm việc. Mỗi lần chỉ sử dụng một vị trí.</p>
          {form.grants.map((g) => {
            const t = templateOf(data, g.templateId)
            const special = data.personalGrants[g.position] ?? []
            return (
              <section key={g.position}>
                <h3>{positions[g.position]}</h3>
                <label>
                  Mẫu phân quyền
                  <SearchSelect
                    value={currentTemplate(g, t) ? (g.templateId ?? '') : 'stale'}
                    onChange={(e) => {
                      const next = templateOf(data, e.target.value)
                      update({ ...g, templateId: next?.id ?? null, templateVersion: next?.version ?? null })
                    }}
                  >
                    {!currentTemplate(g, t) && (
                      <option value='stale' disabled>
                        Chọn lại mẫu
                      </option>
                    )}
                    <option value=''>Theo vị trí</option>
                    {data.templates
                      .filter((a) => a.position === g.position && (a.active || a.id === g.templateId))
                      .map((a) => (
                        <option key={a.id} value={a.id} disabled={!a.active}>
                          {a.name}
                          {!a.active ? ' · Đã ngừng' : ''}
                        </option>
                      ))}
                  </SearchSelect>
                </label>
                {special.includes('MEASURE') && (
                  <label className={s.choice}>
                    <input
                      type='checkbox'
                      disabled={!person}
                      checked={g.medicalStaff}
                      onChange={() =>
                        update({
                          ...g,
                          medicalStaff: !g.medicalStaff,
                          permissions: g.permissions.filter((k) => k !== 'MEASURE')
                        })
                      }
                    />
                    Đã xác minh là nhân viên y tế
                  </label>
                )}
                {special.length > 0 && <strong>Quyền cấp riêng</strong>}
                {special.some((k) => k.startsWith('HISTORY_')) && (
                  <p>
                    Lịch sử Excel · Cấp theo vị trí này. Để xem tệp, chọn tải lên và xem trước. Ghi chỉ dùng kết quả đã
                    xác minh.
                  </p>
                )}
                {special.map((k) => {
                  const requires =
                    k.startsWith('ENTRY_') && k.endsWith('_CONFIRM')
                      ? [k.replace('_CONFIRM', '_READ')]
                      : k === 'PERIOD_ISSUE'
                        ? ['PERIOD_LIST', 'PERIOD_DOWNLOAD']
                        : k === 'PERIOD_DOWNLOAD'
                          ? ['PERIOD_LIST']
                          : []
                  const missing = requires.filter(
                    (key) => !g.permissions.includes(key) || (t && !t.actions.includes(key))
                  )
                  const limited = t && !t.actions.includes(personalAction(k))
                  return (
                    <label key={k} className={s.choice}>
                      <input
                        type='checkbox'
                        checked={g.permissions.includes(k)}
                        disabled={!g.permissions.includes(k) && (limited || (k === 'MEASURE' && !g.medicalStaff))}
                        onChange={() => update({ ...g, permissions: toggle(g.permissions, k) })}
                      />
                      {labels[k]}
                      {limited && <small>Ngoài mẫu</small>}
                      {!limited && g.permissions.includes(k) && missing.length > 0 && (
                        <small>Cần {missing.map((key) => labels[key]?.split(' · ').at(-1)).join(' và ')}</small>
                      )}
                    </label>
                  )
                })}
              </section>
            )
          })}
        </form>
      )}
    </Drawer>
  )
}
