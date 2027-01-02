import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate, useOutletContext } from 'react-router'
import { Icon } from '../resources/Art'
import { positions } from './system'
import { ApiError, request } from '../resources/api'
import { type Session } from '../resources/resources'
import { useConfirmation } from '../../hooks/useConfirmation'
import { Frame } from './Session'
import { useLogout } from '../../hooks/useLogout'
import { write } from '../../apis/session.api'
import { unlockAfterLogin } from './completion-exit'
import base from '../resources/Resources.module.css'
import s from './Desk.module.css'

function Secret({
  label,
  name,
  issue,
  limit = 256
}: {
  label: string
  name: string
  issue?: string | undefined
  limit?: number
}) {
  const [visible, toggle] = useState(false)
  return (
    <div className={s.field}>
      <label htmlFor={name}>{label}</label>
      <div className={s.password}>
        <input
          id={name}
          name={name}
          type={visible ? 'text' : 'password'}
          maxLength={limit}
          required
          autoComplete={name === 'current' || label === 'Mật khẩu' ? 'current-password' : 'new-password'}
          aria-invalid={!!issue}
          aria-describedby={issue ? name + '-error' : undefined}
        />
        <button
          type='button'
          aria-label={(visible ? 'Ẩn ' : 'Hiện ') + label.toLowerCase()}
          aria-pressed={visible}
          onClick={() => toggle(!visible)}
        >
          <Icon name={visible ? 'hidden' : 'eye'} />
        </button>
      </div>
      {issue && (
        <small id={name + '-error'} role='alert'>
          {issue}
        </small>
      )}
    </div>
  )
}
export function OneTime({ value, finish, temporary = false }: { value: string; finish(): void; temporary?: boolean }) {
  const [saved, confirm] = useState(false)
  const [visible, toggle] = useState(false)
  return (
    <>
      <p>
        {temporary
          ? 'Bàn giao riêng cho người sử dụng. Mật khẩu tạm có hạn 24 giờ và phải đổi khi đăng nhập.'
          : 'Hãy cất mã này ở nơi an toàn. Mã dùng một lần để khôi phục tài khoản Chủ phòng khám, tách riêng với khóa phục hồi bản sao lưu.'}
      </p>
      <div className={s.code}>
        <code>{visible ? value : '•••• •••• •••• ••••'}</code>
        <button type='button' onClick={() => toggle(!visible)}>
          {visible ? 'Ẩn' : 'Hiện'} {temporary ? 'mật khẩu' : 'mã'}
        </button>
      </div>
      <label className={s.check}>
        <input type='checkbox' checked={saved} onChange={(e) => confirm(e.target.checked)} />
        {temporary ? 'Tôi đã nhận mật khẩu tạm' : 'Tôi đã lưu mã khôi phục ở nơi an toàn'}
      </label>
      <button type='button' className={base.primary} disabled={!saved} onClick={finish}>
        {temporary ? 'Đóng' : 'Tiếp tục'}
      </button>
    </>
  )
}
const titles = {
  login: 'Đăng nhập hệ thống',
  setup: 'Thiết lập Chủ phòng khám',
  recover: 'Khôi phục mật khẩu Chủ phòng khám',
  change: 'Đổi mật khẩu cá nhân',
  rotate: 'Thay mã khôi phục'
}
type Mode = keyof typeof titles

export function Auth({ mode }: { mode: Mode }) {
  const user = useOutletContext<Session | undefined>()
  const navigate = useNavigate(),
    location = useLocation()
  const [busy, pending] = useState(false),
    [code, setCode] = useState('')
  const [error, show] = useState(''),
    [help, toggle] = useState(false)
  const [invalid, mark] = useState<Record<string, string>>({})
  const [handover, allow] = useState<boolean>()
  const confirmation = useConfirmation(busy)
  const locked = useRef(false)
  const form = useRef<HTMLFormElement>(null)
  const required = !!user?.requiresPasswordChange
  const login = mode === 'login',
    rotate = mode === 'rotate',
    change = mode === 'change'
  const signedIn = rotate || change
  useEffect(() => {
    if (mode !== 'setup') return
    let live = true
    void request<{ status: string }>('system/startup')
      .then((x) => {
        if (live) allow(x.status === 'SETUP_REQUIRED')
      })
      .catch(() => {
        if (live) allow(false)
      })
    return () => {
      live = false
    }
  }, [mode])
  if (mode === 'setup' && !handover)
    return (
      <Frame note='Bàn giao ban đầu'>
        <h1>
          {handover === false ? (
            'Chưa mở bàn giao'
          ) : (
            <LoadingSkeleton variant='compact' label='Đang kiểm tra bàn giao…' />
          )}
        </h1>
        <Link to='/login'>Về đăng nhập</Link>
      </Frame>
    )
  if (signedIn && (!user || (rotate && !user.roles.includes('OWNER')))) return <Navigate to='/board' replace />
  if (code)
    return (
      <Frame wide note='Chỉ hiển thị một lần'>
        <h1>Mã khôi phục tài khoản</h1>
        <OneTime
          value={code}
          finish={() => {
            setCode('')
            navigate(rotate ? '/board' : '/login', { replace: true })
          }}
        />
      </Frame>
    )
  function clear() {
    for (const el of form.current?.querySelectorAll<HTMLInputElement>(
      'input[data-secret],input:not([name="username"]):not([name="displayName"])'
    ) ?? [])
      el.value = ''
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (locked.current) return
    const data = new FormData(event.currentTarget)
    const val = (key: string) => String(data.get(key) ?? '')
    const password = val('password'),
      username = val('username').trim(),
      current = val('current')
    function fail(field: string, message: string) {
      mark({ [field]: message })
      form.current?.querySelector<HTMLInputElement>('[name="' + field + '"]')?.focus()
    }
    show('')
    mark({})
    if (!signedIn && !username) return fail('username', 'Nhập tên đăng nhập.')
    if (mode === 'setup' && !val('displayName').trim()) return fail('displayName', 'Nhập họ tên hiển thị.')
    if (mode === 'recover' && val('recoveryCode').trim().length !== 43)
      return fail('recoveryCode', 'Kiểm tra lại mã khôi phục đã lưu.')
    if (!login && !rotate) {
      if (password.length < 12 || password.length > 256) return fail('password', 'Dùng từ 12 đến 256 ký tự.')
      if (change && password === current) return fail('password', 'Chọn mật khẩu khác mật khẩu hiện tại.')
      if (password !== val('repeat')) return fail('repeat', 'Hai mật khẩu chưa khớp.')
    }
    const run = async () => {
      if (locked.current) return
      locked.current = true
      pending(true)
      try {
        if (login) {
          const next = await write<{
            requiresPasswordChange: boolean
            recovery?: boolean
            position?: string
            management?: boolean
          }>('auth/login', { username, password })
          unlockAfterLogin()
          if (next.management) {
            navigate('/users', { replace: true })
            return
          }
          if (import.meta.env.MODE === 'web' && next.position) {
            navigate('/worklist', { replace: true, state: { choose: true } })
            return
          }
          const target = location.state?.returnTo
          const destination =
            import.meta.env.MODE === 'web' &&
            typeof target === 'string' &&
            /^\/(?:board|resources|catalog|intake(?:\/(?:history-import|print-sheet|backfill))?|simulation|reports(?:\/(?:daily|pending|overruns|kpis))?|users|role-templates|settings|sessions|audit|change-password)(?:\?|$)/.test(
              target
            )
              ? target
              : '/board'
          navigate(next.recovery ? '/ops/recovery' : next.requiresPasswordChange ? '/change-password' : destination, {
            replace: true
          })
        } else if (change) {
          await write('auth/change-password', { current, password }, user)
          navigate('/login', { replace: true, state: { changed: true } })
        } else {
          const result = rotate
            ? await write<{ recoveryCode: string }>('auth/owner/recovery-code', { password }, user)
            : await write<{ recoveryCode: string }>('auth/owner/' + (mode === 'setup' ? 'initialize' : 'recover'), {
                username,
                password,
                ...(mode === 'setup'
                  ? { displayName: val('displayName').trim() }
                  : { recoveryCode: val('recoveryCode').trim() })
              })
          setCode(result.recoveryCode)
        }
      } catch (e) {
        clear()
        const issue = e instanceof ApiError ? e.code : ''
        show(
          issue === 'RATE_LIMIT'
            ? 'Đã thử quá nhiều lần. Vui lòng chờ rồi thử lại.'
            : issue === 'ALREADY_INITIALIZED'
              ? 'Đã có Chủ phòng khám. Hãy đăng nhập bằng mật khẩu đã đặt để thay mã nếu cần.'
              : issue === 'INVALID_PASSWORD'
                ? 'Kiểm tra lại mật khẩu mới.'
                : issue === 'UNAUTHENTICATED' || issue === 'FORBIDDEN'
                  ? login
                    ? 'Không thể đăng nhập. Kiểm tra lại thông tin hoặc xem trợ giúp.'
                    : 'Không thể xác thực. Hãy kiểm tra thông tin và thử lại.'
                  : ['WRONG_CLINIC', 'INCOMPATIBLE_PROTOCOL', 'STATION_NOT_AUTHORIZED'].includes(issue)
                    ? 'Thiết bị, cơ sở hoặc phiên bản chưa phù hợp. Liên hệ quản trị viên.'
                    : login
                      ? 'Chưa thể kết nối dịch vụ tại máy. Vui lòng thử lại.'
                      : 'Chưa nhận được xác nhận. Hãy kiểm tra bằng cách đăng nhập trước khi thử lại. Nếu cần mã mới, chọn Thay mã khôi phục sau khi đăng nhập.'
        )
      } finally {
        pending(false)
        locked.current = false
      }
    }
    if (rotate)
      confirmation.ask({
        title: 'Thay mã khôi phục?',
        message: 'Mã cũ sẽ hết hiệu lực. Hãy lưu riêng mã mới.',
        action: 'Thay mã',
        run
      })
    else void run()
  }
  return (
    <Frame wide={!login} note={mode === 'setup' ? 'Bàn giao ban đầu' : (user?.displayName ?? 'Quầy điều phối')}>
      <h1>{required ? 'Đổi mật khẩu lần đầu' : titles[mode]}</h1>
      {change && user && (
        <p>
          <strong>{user.displayName}</strong>
          {user.position ? ' · ' + positions[user.position] : ''}
        </p>
      )}
      <p>
        {login
          ? import.meta.env.MODE === 'web'
            ? 'Bản thử tại máy · Chỉ dùng dữ liệu giả.'
            : 'Dùng tài khoản cá nhân được cấp để làm việc tại quầy.'
          : rotate
            ? 'Xác thực bằng mật khẩu hiện tại để nhận mã thay thế.'
            : mode === 'recover'
              ? 'Nhập mã dùng một lần đã lưu khi bàn giao. Sau khi đổi mật khẩu, bạn sẽ nhận mã mới.'
              : required
                ? 'Bạn cần đổi mật khẩu tạm trước khi mở quầy. Dùng từ 12 đến 256 ký tự.'
                : 'Mật khẩu mới cần từ 12 đến 256 ký tự.'}
      </p>
      {login && Number.isFinite(location.state?.elapsed) && (
        <p role='status'>
          Đã kết thúc đối chiếu sau {Math.ceil(location.state.elapsed / 60000)} phút.{' '}
          {location.state.elapsed > 1800000 ? 'Vượt mục tiêu 30 phút. ' : ''}Quầy vẫn ngừng nhận bệnh.
        </p>
      )}
      {login && location.state?.recovery && (
        <p role='status'>Cần Chủ phòng khám đăng nhập để đối chiếu sau phục hồi.</p>
      )}
      {login && location.state?.changed && <p role='status'>Đã đổi mật khẩu. Vui lòng đăng nhập lại.</p>}
      <form ref={form} onSubmit={submit} autoComplete='off'>
        <fieldset disabled={busy}>
          {!signedIn && (
            <label>
              Tên đăng nhập
              <input name='username' required maxLength={64} autoComplete='username' />
              {invalid.username && <small role='alert'>{invalid.username}</small>}
            </label>
          )}
          {mode === 'setup' && (
            <label>
              Họ tên hiển thị
              <input name='displayName' required maxLength={120} />
              {invalid.displayName && <small role='alert'>{invalid.displayName}</small>}
            </label>
          )}
          {mode === 'recover' && (
            <Secret name='recoveryCode' label='Mã khôi phục tài khoản' issue={invalid.recoveryCode} />
          )}
          {change && <Secret name='current' label={required ? 'Mật khẩu tạm' : 'Mật khẩu hiện tại'} />}
          <Secret
            name='password'
            label={login ? 'Mật khẩu' : rotate ? 'Mật khẩu hiện tại' : 'Mật khẩu mới'}
            issue={invalid.password}
          />
          {!login && !rotate && <Secret name='repeat' label='Nhập lại mật khẩu mới' issue={invalid.repeat} />}
          {error && (
            <p className={s.alert} role='alert'>
              {error}
            </p>
          )}
          <button className={base.primary} type='submit'>
            {busy
              ? 'Đang xác thực…'
              : login
                ? 'Đăng nhập'
                : rotate
                  ? 'Thay mã khôi phục'
                  : change
                    ? 'Lưu và đăng nhập lại'
                    : mode === 'setup'
                      ? 'Tạo Chủ phòng khám'
                      : 'Khôi phục tài khoản'}
          </button>
        </fieldset>
      </form>
      {!busy &&
        (login ? (
          <footer>
            <button type='button' aria-expanded={help} onClick={() => toggle(!help)}>
              Trợ giúp đăng nhập
            </button>
            {help && (
              <>
                <p>Mật khẩu tạm hết hạn sau 24 giờ. Liên hệ Chủ phòng khám hoặc Quản trị viên để xin cấp lại.</p>
                {import.meta.env.MODE !== 'web' && <Link to='/recover'>Quên mật khẩu Chủ phòng khám</Link>}
              </>
            )}
          </footer>
        ) : required && user ? (
          <Exit user={user} />
        ) : (
          <Link to={signedIn ? (user?.position ? '/worklist' : user?.management ? '/users' : '/board') : '/login'}>
            {signedIn ? 'Hủy' : 'Về đăng nhập'}
          </Link>
        ))}
      {confirmation.modal}
    </Frame>
  )
}
function Exit({ user }: { user: Session }) {
  const { logout, modal, busy, error } = useLogout(user)
  return (
    <>
      <button onClick={logout} disabled={busy}>
        Đăng xuất
      </button>
      {modal}
      {error && <p role='alert'>{error}</p>}
    </>
  )
}
