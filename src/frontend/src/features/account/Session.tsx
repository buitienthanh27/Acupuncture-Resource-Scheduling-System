import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, Outlet, useInRouterContext, useLocation, useOutletContext } from 'react-router'
import { EditorMemory, type DraftScope } from './EditorMemory'
import { ApiError, request } from '../resources/api'
import { roles, type Session } from '../resources/resources'
import { exitLock, exitLocked } from './completion-exit'
import sign from './SignIn.module.css'
import mark from '../../app/mark.svg'
import base from '../resources/Resources.module.css'
import s from './Desk.module.css'
import { reportActivity } from '../../apis/session.api'
import { useLogout } from '../../hooks/useLogout'

export function Frame({ children, note, wide = false }: { children: ReactNode; note: string; wide?: boolean }) {
  if (import.meta.env.MODE === 'web')
    return (
      <div className={base.shell}>
        <main className={sign.stage}>
          <section className={sign.box} data-wide={wide}>
            <header>
              <img src={mark} alt='' />
              <strong>ClinicFlow</strong>
            </header>
            <div className={s.card} data-wide={wide}>
              {children}
            </div>
          </section>
        </main>
      </div>
    )
  return (
    <div className={base.shell}>
      <header className={base.bar}>
        <strong>
          <img src={mark} alt='' />
          ClinicFlow
        </strong>
        <div>{note}</div>
      </header>
      <main className={s.center}>
        <section className={s.card} data-wide={wide}>
          {children}
        </section>
      </main>
    </div>
  )
}

function AccountOptions({
  user,
  readOnly,
  small,
  active
}: {
  user: Session
  readOnly: boolean
  small: boolean
  active: boolean
}) {
  const ref = useRef<HTMLDetailsElement>(null)
  const { logout, modal, error, busy } = useLogout(user)
  useEffect(() => {
    function close(e: Event) {
      if (ref.current && e.target instanceof Node && !ref.current.contains(e.target)) ref.current.open = false
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('focusin', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('focusin', close)
    }
  }, [])
  const roleName = user.roles.map((r) => roles[r]).join(' · ')
  const label = roleName + (readOnly ? ' · Chỉ xem' : '')
  const name = user.displayName || roleName
  const subtitle = readOnly ? 'Chỉ xem' : name !== roleName ? roleName : ''
  return (
    <>
      <details
        ref={ref}
        className={s.account}
        data-small={small}
        data-active={active}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && ref.current?.open) {
            e.preventDefault()
            e.stopPropagation()
            ref.current.open = false
            ref.current.querySelector('summary')?.focus()
          }
        }}
      >
        <summary title={name === roleName ? label : name + ' · ' + label} aria-label='Tài khoản người trực'>
          <span className={s.avatar} aria-hidden='true'>
            {name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((v) => v[0])
              .join('')
              .toUpperCase()}
          </span>
          <span>
            <b>{name}</b>
            {subtitle && <small>{subtitle}</small>}
          </span>
          <span aria-hidden='true'>⌄</span>
        </summary>
        <section
          onClick={(e) => {
            if (e.target instanceof Element && e.target.closest('a') && ref.current) ref.current.open = false
          }}
        >
          <b>{name}</b>
          {name !== roleName && <small>{roleName}</small>}
          {readOnly && <small>Chỉ xem</small>}
          {import.meta.env.MODE !== 'web' && <Link to='/ops/status'>Tình trạng hệ thống</Link>}
          <Link to='/change-password'>Đổi mật khẩu</Link>
          {import.meta.env.MODE !== 'web' && user.roles.includes('OWNER') && (
            <Link to='/recovery-code'>Thay mã khôi phục</Link>
          )}
          <button type='button' disabled={busy} onClick={logout}>
            Đăng xuất
          </button>
        </section>
      </details>
      {modal}
      {error && (
        <p role='alert' className={s.alert}>
          {error}
        </p>
      )}
    </>
  )
}
export function AccountMenu({
  user,
  readOnly,
  small,
  active
}: {
  user: Session
  readOnly: boolean
  small: boolean
  active: boolean
}) {
  if (!useInRouterContext())
    return (
      <span>
        {user.roles.map((r) => roles[r]).join(' · ')}
        {readOnly && ' · Chỉ xem'}
      </span>
    )
  return <AccountOptions user={user} readOnly={readOnly} small={small} active={active} />
}

export interface DeskSession extends Session {
  profile: { current: { id: string; code: string } | undefined }
}
export function Guard() {
  const profile = useRef<{ id: string; code: string } | undefined>(undefined)
  const [memory] = useState<DraftScope>(() => ({ values: new Map(), suspended: false }))
  const prior = useRef<Session | undefined>(undefined)
  const [who, set] = useState<Session>()
  const [state, change] = useState<'checking' | 'ready' | 'expired' | 'lost' | 'login' | 'leaving'>('checking')
  const [attempt, retry] = useState(0)
  const retrySession = useCallback(() => {
    change('checking')
    retry((n) => n + 1)
  }, [])
  const context = useMemo(() => (who ? { ...who, profile } : undefined), [who])
  const location = useLocation()
  useEffect(() => {
    let live = true,
      recheck = false,
      lastActivity = 0
    let running: Promise<boolean> | undefined
    let current: Session | undefined, timer: number | undefined
    function hide(next: 'lost' | 'login' | 'expired' | 'leaving') {
      if (!live) return
      live = false
      window.clearTimeout(timer)
      memory.suspended = next === 'lost' && !!(current || prior.current)
      if (memory.suspended) prior.current = current ?? prior.current
      else {
        prior.current = undefined
        memory.values.clear()
      }
      profile.current = undefined
      set(undefined)
      if (next === 'lost') {
        // The network can recover before React mounts the disconnected view.
        window.addEventListener('online', retrySession, { once: true })
        const until = prior.current
        if (until) {
          timer = window.setTimeout(
            () => {
              window.removeEventListener('online', retrySession)
              memory.values.clear()
              prior.current = undefined
              change('expired')
            },
            Math.max(0, Math.min(until.expires, until.idleUntil) - Date.now())
          )
        }
      }
      change(next)
    }
    if (exitLocked()) {
      hide('login')
      return
    }
    function expired() {
      hide('expired')
    }
    async function check(active: boolean) {
      try {
        const next = active && current ? await reportActivity(current) : await request<Session>('auth/me')
        if (!live) return false
        const delay = Math.min(next.expires, next.idleUntil) - Date.now()
        const old = prior.current
        if (
          old &&
          (old.id !== next.id ||
            old.csrfToken !== next.csrfToken ||
            old.position !== next.position ||
            old.roles.join() !== next.roles.join() ||
            old.requiresPasswordChange !== next.requiresPasswordChange ||
            old.recovery !== next.recovery ||
            Math.min(old.expires, old.idleUntil) <= Date.now())
        ) {
          expired()
          return false
        }
        prior.current = undefined
        memory.suspended = false
        if (
          !next.csrfToken ||
          !(delay > 0) ||
          (current &&
            (current.recovery !== next.recovery ||
              current.id !== next.id ||
              current.csrfToken !== next.csrfToken ||
              current.position !== next.position ||
              current.roles.join() !== next.roles.join() ||
              current.requiresPasswordChange !== next.requiresPasswordChange))
        ) {
          expired()
          return false
        }
        window.clearTimeout(timer)
        timer = window.setTimeout(expired, delay)
        if (
          !current ||
          current.workbook?.join() !== next.workbook?.join() ||
          current.delivery?.join() !== next.delivery?.join() ||
          current.paper?.join() !== next.paper?.join()
        )
          set(next)
        current = next
        change('ready')
        return true
      } catch (e) {
        if (import.meta.env.MODE === 'web' && !current && e instanceof ApiError && e.status === 401) hide('login')
        else hide(e instanceof ApiError && [401, 403].includes(e.status) ? 'expired' : 'lost')
        return false
      }
    }
    function verify(active = false) {
      if (!live) return Promise.resolve(false)
      if (running) {
        recheck = true
        return running
      }
      running = check(active).finally(() => {
        running = undefined
        if (recheck) {
          recheck = false
          void verify()
        }
      })
      return running
    }
    const resume = (event: Event) => {
      if (!(event instanceof CustomEvent) || typeof event.detail !== 'function') return
      const acknowledge = event.detail as (valid: boolean) => void
      void (async () => {
        await running
        acknowledge(await verify())
      })()
    }
    const passive = () => void verify()
    const active = () => {
      if (current && Date.now() - lastActivity > 30000) {
        lastActivity = Date.now()
        void verify(true)
      }
    }
    const offline = () => hide('lost')
    const leaving = () => hide('leaving')
    const lockedElsewhere = (event: StorageEvent) => {
      if (event.key === exitLock && event.newValue === '1') hide('login')
    }
    if (import.meta.env.MODE === 'web') window.addEventListener('offline', offline)
    window.addEventListener(exitLock, leaving)
    window.addEventListener('storage', lockedElsewhere)
    const tick = window.setInterval(passive, 10000)
    window.addEventListener('clinicflow-check-session', passive)
    window.addEventListener('focus', passive)
    window.addEventListener('clinicflow-tray-resume', resume)
    window.addEventListener('clinicflow-expired', expired)
    window.addEventListener('pointerdown', active)
    window.addEventListener('keydown', active)
    passive()
    return () => {
      live = false
      window.clearTimeout(timer)
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', retrySession)
      window.removeEventListener(exitLock, leaving)
      window.removeEventListener('storage', lockedElsewhere)
      window.clearInterval(tick)
      window.removeEventListener('clinicflow-check-session', passive)
      window.removeEventListener('focus', passive)
      window.removeEventListener('clinicflow-tray-resume', resume)
      window.removeEventListener('clinicflow-expired', expired)
      window.removeEventListener('pointerdown', active)
      window.removeEventListener('keydown', active)
    }
  }, [attempt, memory, retrySession])
  if (state === 'login')
    return <Navigate replace to='/login' state={{ returnTo: location.pathname + location.search }} />
  if (state === 'ready' && who) {
    if (who.recovery && location.pathname !== '/ops/recovery') return <Navigate to='/ops/recovery' replace />
    if (!who.recovery && location.pathname === '/ops/recovery') return <Navigate to='/board' replace />
    if (who.requiresPasswordChange && location.pathname !== '/change-password')
      return <Navigate to='/change-password' replace />
    if (
      who.management &&
      !location.pathname.startsWith('/reports/') &&
      ![
        '/users',
        '/role-templates',
        '/settings',
        '/sessions',
        '/audit',
        '/resources',
        '/catalog',
        '/reports',
        '/change-password'
      ].includes(location.pathname)
    )
      return <Navigate to='/users' replace />
    if (
      import.meta.env.MODE === 'web' &&
      location.pathname !== '/change-password' &&
      !['/intake/print-sheet', '/intake/backfill'].includes(location.pathname) &&
      !!who.position !== (location.pathname === '/worklist')
    )
      return <Navigate replace to={who.position ? '/worklist' : '/board'} />
    return (
      <EditorMemory.Provider value={memory}>
        <Outlet context={context} />
      </EditorMemory.Provider>
    )
  }
  return (
    <Frame note='Quầy điều phối'>
      {state === 'leaving' ? (
        <>
          <p role='status'>Đang xác nhận và đăng xuất…</p>
          <p>Nếu chưa thấy kết quả, đăng nhập lại bằng tài khoản vừa thao tác để đối chiếu.</p>
        </>
      ) : state === 'checking' ? (
        <LoadingSkeleton variant='form' rows={2} label='Đang kiểm tra phiên…' />
      ) : state === 'lost' ? (
        <>
          <h1>Chưa thể kiểm tra phiên</h1>
          <p>Dữ liệu đã được ẩn. Kiểm tra kết nối rồi thử lại.</p>
          <button className={base.primary} onClick={retrySession}>
            Thử lại
          </button>
        </>
      ) : (
        <>
          <h1>Cần đăng nhập lại</h1>
          <p>Phiên đã hết hạn hoặc quyền truy cập đã thay đổi. Dữ liệu tại quầy đã được ẩn.</p>
          <Link replace className={s.action} to='/login'>
            Đăng nhập lại
          </Link>
        </>
      )}
    </Frame>
  )
}

export function RetiredPaperLink({ print }: { print: boolean }) {
  const user = useOutletContext<DeskSession>()
  const allowed = user.position && user.paper?.includes(print ? 'PAPER_PRINT' : 'PAPER_PREVIEW')
  return (
    <Frame note='Phiếu giấy'>
      <h1>{print ? 'Phiếu dự phòng' : 'Nhập bù từ phiếu giấy'}</h1>
      <p>Liên kết cũ không còn được sử dụng. Mở chức năng từ vị trí làm việc có quyền xử lý phiếu giấy.</p>
      {allowed && (
        <Link replace className={s.action} to={print ? '/worklist?paper=print' : '/worklist?paper=backfill'}>
          {print ? 'Mở phiếu dự phòng' : 'Mở nhập bù'}
        </Link>
      )}
      <Link replace className={s.action} to={user.position ? '/worklist' : user.management ? '/users' : '/board'}>
        {user.position ? 'Về công việc' : 'Về điều phối'}
      </Link>
    </Frame>
  )
}
