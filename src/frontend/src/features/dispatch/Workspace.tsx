import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useDrawer } from '../../hooks/useConfirmation'
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link, useOutletContext } from 'react-router'
import { DeskPage } from '../resources/DeskLayout'
import { session } from '../resources/api'
import type { Session } from '../resources/resources'
import { Icon } from '../resources/Art'
import { rights } from '../intake/desk'
import { problem } from './dispatch'
import s from './Board.module.css'

type WorkspaceProps = { reports?: boolean; children: (user: Session, expire: () => void) => ReactNode }
function expireDesk() {
  window.dispatchEvent(new Event('clinicflow-expired'))
}

export function Workspace({ reports = false, children }: WorkspaceProps) {
  const user = useOutletContext<Session | undefined>()
  if (!user) return <StandaloneWorkspace reports={reports}>{children}</StandaloneWorkspace>
  if (!reports || rights(user.roles).lead) return children(user, expireDesk)
  return (
    <DeskPage section='reports' user={user} readOnly busy refresh={() => {}}>
      <main className={s.empty} role='status'>
        <Icon name='lock' />
        <h2>Tài khoản không có quyền mô phỏng</h2>
        <Link to='/board'>Về điều phối</Link>
      </main>
    </DeskPage>
  )
}

function StandaloneWorkspace({ reports = false, children }: WorkspaceProps) {
  const [user, set] = useState<Session>()
  const [error, show] = useState('')
  const [attempt, retry] = useState(0)
  const expire = useCallback(() => {
    set(undefined)
    show('Phiên làm việc đã thay đổi. Cần đăng nhập lại.')
  }, [])
  useEffect(() => {
    let live = true
    show('')
    void session()
      .then((v) => {
        if (live) set(v)
      })
      .catch((e) => {
        if (live) show(problem(e))
      })
    return () => {
      live = false
    }
  }, [attempt])
  const last = useRef(0)
  useEffect(() => {
    if (!user) return
    let live = true
    const timer = setTimeout(expire, Math.min(user.expires, user.idleUntil) - Date.now())
    function verify(active: boolean) {
      if (!user) return
      void session(active ? user : undefined)
        .then((next) => {
          if (!live) return
          if (user.id !== next.id || next.csrfToken !== user.csrfToken || user.roles.join() !== next.roles.join())
            expire()
          else if (user.idleUntil !== next.idleUntil) set(next)
        })
        .catch(() => {
          if (live) expire()
        })
    }
    const activity = () => {
      if (Date.now() - last.current > 30000) {
        last.current = Date.now()
        verify(true)
      }
    }
    const focus = () => verify(false)
    window.addEventListener('focus', focus)
    window.addEventListener('pointerdown', activity)
    window.addEventListener('keydown', activity)
    return () => {
      live = false
      clearTimeout(timer)
      window.removeEventListener('focus', focus)
      window.removeEventListener('pointerdown', activity)
      window.removeEventListener('keydown', activity)
    }
  }, [user, expire])
  if (user && (!reports || rights(user.roles).lead)) return children(user, expire)
  return (
    <DeskPage
      user={user}
      section={reports ? 'reports' : 'board'}
      readOnly
      busy={false}
      refresh={() => retry((n) => n + 1)}
    >
      <main className={s.empty} role='status'>
        <Icon name='lock' />
        <h2>
          {user
            ? 'Tài khoản không có quyền mô phỏng'
            : error || <LoadingSkeleton variant='compact' label='Đang kiểm tra phiên…' />}
        </h2>
        {user ? (
          <Link to='/board'>Về điều phối</Link>
        ) : (
          error && <button onClick={() => retry((n) => n + 1)}>Thử lại</button>
        )}
      </main>
    </DeskPage>
  )
}

export function Drawer({
  title,
  sub,
  children,
  close,
  busy = false,
  wide = false,
  restored = false,
  footer,
  feedback
}: {
  title: string
  sub?: string
  children: ReactNode
  close(): void
  busy?: boolean
  wide?: boolean
  restored?: boolean
  footer?: ReactNode
  feedback?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const guard = useDrawer(ref, busy, close, restored)
  const key = useId()
  useEffect(() => {
    const node = ref.current!,
      source = document.activeElement as HTMLElement | null
    if (node.showModal) node.showModal()
    else node.open = true
    node.querySelector('button')?.focus()
    return () => {
      node.close?.()
      source?.focus()
    }
  }, [])
  return (
    <dialog className={s.drawer} data-wide={wide} aria-labelledby={key} ref={ref} {...guard.bind}>
      <header>
        <div>
          <h2 id={key}>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        <button aria-label='Đóng' disabled={busy} onClick={guard.leave}>
          <Icon name='close' />
        </button>
      </header>
      <div className={s.scroll}>{children}</div>
      {feedback}
      <footer>
        <button onClick={guard.leave} disabled={busy}>
          Đóng
        </button>
        {footer}
      </footer>
      {guard.modal}
    </dialog>
  )
}
export function Note({ children, warn = false }: { children: ReactNode; warn?: boolean }) {
  return (
    <div className={s.note} data-warn={warn} role={warn ? 'alert' : 'status'}>
      <Icon name={warn ? 'alert' : 'ready'} />
      <div>{children}</div>
    </div>
  )
}
export function Reason({
  value,
  change,
  label = 'Lý do'
}: {
  value: string
  change: (x: string) => void
  label?: string
}) {
  return (
    <label>
      {label} · bắt buộc
      <textarea
        rows={2}
        value={value}
        maxLength={255}
        required
        onChange={(e) => change(e.target.value)}
        placeholder='Ghi lý do để lưu vào nhật ký…'
      />
    </label>
  )
}
