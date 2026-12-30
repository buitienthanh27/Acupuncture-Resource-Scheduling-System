import LoadingSkeleton from '../../components/LoadingSkeleton'
import SearchSelect from '../../components/SearchSelect'
import { useEffect, useState, useRef, type FormEvent } from 'react'
import { Link, useOutletContext } from 'react-router'
import { ApiError, request } from '../resources/api'
import { canManage, roles, type Session } from '../resources/resources'
import { staffing, type Employee } from '../resources/administration'
import { DeskPage } from '../resources/DeskLayout'
import { DeskModal } from '../Confirmation'
import { useConfirmation } from '../../hooks/useConfirmation'
import { Drawer } from '../dispatch/Workspace'
import { OneTime } from './Auth'
import { write } from '../../apis/session.api'
import base from '../resources/Resources.module.css'
import s from './Desk.module.css'

interface Account {
  id: string
  username: string
  displayName: string
  version: number
  active: boolean
  employeeId: string | null
  roles: string[]
}
const labels = (list: string[]) => list.map((r) => roles[r]).join(' · ')
const employeeName = (employees: Employee[], id: string | null) => {
  const e = employees.find((p) => p.id === id)
  return e ? e.name + ' · ' + e.code : id ? 'Chưa rõ liên kết' : 'Chưa liên kết'
}

export function Users() {
  const user = useOutletContext<Session>()
  if (!canManage(user))
    return (
      <DeskPage section='accounts' user={user} busy={false} readOnly refresh={() => location.reload()}>
        <main className={s.center}>
          <section className={s.card}>
            <h1>Không có quyền truy cập</h1>
            <p>Chỉ Chủ phòng khám và Quản trị viên có thể quản lý tài khoản.</p>
            <Link to='/board'>Về điều phối</Link>
          </section>
        </main>
      </DeskPage>
    )
  return <Manage user={user} />
}
function Manage({ user }: { user: Session }) {
  const [data, set] = useState<{ accounts: Account[]; employees: Employee[] }>()
  const [notice, notify] = useState(''),
    [error, show] = useState(''),
    [busy, pending] = useState(false)
  const [editor, edit] = useState<Account | null>(),
    [revision, reload] = useState(0)
  const [secret, give] = useState<{ name: string; value: string }>()
  const [query, search] = useState(''),
    [filter, select] = useState('')
  const lock = useRef(false)
  const decision = useConfirmation(busy)
  useEffect(() => {
    let live = true
    show('')
    set(undefined)
    void Promise.all([request<Account[]>('users'), staffing(user)])
      .then(([accounts, staff]) => {
        if (live) set({ accounts, employees: staff.employees })
      })
      .catch(() => {
        if (live) show('Chưa thể tải danh sách tài khoản. Kiểm tra quyền và tải lại.')
      })
    return () => {
      live = false
    }
  }, [revision, user])
  function refresh() {
    edit(undefined)
    reload((n) => n + 1)
  }
  async function apply(name: string, path: string, body: object, method = 'POST') {
    if (lock.current) return
    lock.current = true
    pending(true)
    show('')
    notify('')
    try {
      const result = await write<{ temporaryPassword: string } | undefined>(path, body, user, method)
      if (result) give({ name, value: result.temporaryPassword })
      else notify('Đã cập nhật tài khoản ' + name + '. Phiên cũ đã bị thu hồi.')
      refresh()
    } catch (e) {
      const code = e instanceof ApiError ? e.code : ''
      show(
        code === 'STALE_REVISION'
          ? 'Tài khoản đã thay đổi. Đóng ngăn và tải lại để kiểm tra trước khi sửa.'
          : code === 'RESOURCE_CONFLICT'
            ? 'Tên đăng nhập hoặc liên kết đã được sử dụng.'
            : code === 'FORBIDDEN'
              ? 'Bạn không thể thay đổi tài khoản này.'
              : 'Chưa xác nhận được kết quả. Tải lại để kiểm tra trước khi thực hiện tiếp.'
      )
    } finally {
      pending(false)
      lock.current = false
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const val = (key: string) => String(form.get(key) ?? '').trim()
    const profile = {
      username: val('username'),
      displayName: val('displayName'),
      roles: form.getAll('roles').map(String),
      employeeId: val('employeeId') || null
    }
    if (!profile.username || !profile.displayName || !profile.roles.length)
      return show('Nhập đủ tên và chọn ít nhất một vai trò.')
    const active = val('status') === 'ACTIVE'
    const name = profile.displayName + ' · ' + profile.username
    if (!editor) return void apply(name, 'users', profile)
    decision.ask({
      title: !active && editor.active ? 'Khóa tài khoản?' : 'Lưu thay đổi tài khoản?',
      action: !active && editor.active ? 'Khóa tài khoản' : 'Lưu thay đổi',
      danger: !active,
      message:
        editor.displayName +
        ' · ' +
        editor.username +
        ' → ' +
        name +
        '\n' +
        labels(profile.roles) +
        ' · ' +
        (active ? 'Hoạt động' : 'Đã khóa') +
        '\nCác phiên đang mở của tài khoản này sẽ kết thúc.',
      run: () =>
        void apply(name, 'users/' + editor.id, { ...profile, active, expectedVersion: editor.version }, 'PATCH')
    })
  }
  const filtered =
    data?.accounts.filter(
      (a) =>
        (!filter || String(a.active) === filter) &&
        (a.username + ' ' + a.displayName).toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi').trim())
    ) ?? []
  const issue = error && (
    <p role='alert' className={s.alert}>
      {error}
    </p>
  )
  return (
    <DeskPage user={user} section='accounts' readOnly={false} busy={busy || editor !== undefined} refresh={refresh}>
      <main className={s.page}>
        <header>
          <h1>Quản lý tài khoản</h1>
          <button
            disabled={!data || busy}
            className={base.primary}
            onClick={() => {
              edit(null)
              show('')
              notify('')
            }}
          >
            + Thêm tài khoản
          </button>
        </header>
        {editor === undefined && issue}
        {notice && <p role='status'>{notice}</p>}
        {data ? (
          <>
            <div className={s.filters}>
              <label>
                Tìm tài khoản
                <input
                  type='search'
                  placeholder='Tên đăng nhập hoặc họ tên'
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <label>
                Trạng thái
                <select value={filter} onChange={(e) => select(e.target.value)}>
                  <option value=''>Tất cả</option>
                  <option value='true'>Hoạt động</option>
                  <option value='false'>Đã khóa</option>
                </select>
              </label>
            </div>
            <div className={s.table}>
              <table>
                <thead>
                  <tr>
                    <th>Tài khoản</th>
                    <th>Vai trò</th>
                    <th>Nhân viên liên kết</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a) => {
                    const protectedUser = a.id === user.id || a.roles.includes('OWNER')
                    return (
                      <tr key={a.id}>
                        <td>
                          <strong>{a.displayName}</strong>
                          <small>{a.username}</small>
                        </td>
                        <td>{labels(a.roles)}</td>
                        <td>{employeeName(data.employees, a.employeeId)}</td>
                        <td>{a.active ? 'Hoạt động' : 'Đã khóa'}</td>
                        <td>
                          {protectedUser ? (
                            <small>{a.id === user.id ? 'Đang đăng nhập' : 'Được bảo vệ'}</small>
                          ) : (
                            <div className={s.actions}>
                              <button
                                disabled={busy}
                                onClick={() => {
                                  show('')
                                  edit(a)
                                }}
                              >
                                Sửa
                              </button>
                              {a.active && (
                                <button
                                  disabled={busy}
                                  onClick={() =>
                                    decision.ask({
                                      title: 'Cấp lại mật khẩu tạm?',
                                      message:
                                        a.displayName +
                                        ' · ' +
                                        a.username +
                                        '\nMật khẩu và các phiên cũ sẽ hết hiệu lực.',
                                      action: 'Cấp lại mật khẩu',
                                      run: () =>
                                        void apply(
                                          a.displayName + ' · ' + a.username,
                                          'users/' + a.id + '/reset-password',
                                          { expectedVersion: a.version }
                                        )
                                    })
                                  }
                                >
                                  Cấp lại mật khẩu
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {!filtered.length && <p>Không tìm thấy tài khoản phù hợp.</p>}
            </div>
          </>
        ) : (
          !error && <LoadingSkeleton variant='list' label='Đang tải tài khoản…' />
        )}
      </main>
      {editor !== undefined && data && (
        <Drawer
          title={editor ? 'Sửa tài khoản' : 'Thêm tài khoản'}
          close={() => {
            edit(undefined)
            show('')
          }}
          busy={busy}
          footer={
            <button className={base.primary} form='account' disabled={busy}>
              {editor ? 'Lưu thay đổi' : 'Tạo tài khoản'}
            </button>
          }
        >
          <form id='account' className={s.form} onSubmit={submit}>
            <label>
              Tên đăng nhập
              <input required name='username' maxLength={64} defaultValue={editor?.username} />
            </label>
            <label>
              Họ tên hiển thị
              <input required name='displayName' maxLength={120} defaultValue={editor?.displayName} />
            </label>
            <fieldset>
              <legend>Vai trò tại quầy</legend>
              {['ADMIN', 'TEAM_LEAD'].map((code) => (
                <label className={s.check} key={code}>
                  <input name='roles' type='checkbox' value={code} defaultChecked={editor?.roles.includes(code)} />
                  {roles[code]}
                </label>
              ))}
            </fieldset>
            <label>
              Nhân viên liên kết
              <SearchSelect name='employeeId' defaultValue={editor?.employeeId ?? ''}>
                <option value=''>Chưa liên kết</option>
                {data.employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.code} · {e.name}
                  </option>
                ))}
              </SearchSelect>
            </label>
            {editor && (
              <label>
                Trạng thái tài khoản
                <select name='status' defaultValue={editor.active ? 'ACTIVE' : 'LOCKED'}>
                  <option value='ACTIVE'>Hoạt động</option>
                  <option value='LOCKED'>Đã khóa</option>
                </select>
              </label>
            )}
            <p>Liên kết nhân viên không thay đổi trạng thái đi làm.</p>
            {issue}
          </form>
        </Drawer>
      )}
      {decision.modal}
      {secret && (
        <DeskModal title='Mật khẩu tạm chỉ hiển thị một lần'>
          <div className={s.once}>
            <b>{secret.name}</b>
            <OneTime temporary value={secret.value} finish={() => give(undefined)} />
          </div>
        </DeskModal>
      )}
    </DeskPage>
  )
}
