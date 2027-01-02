import { useFeatures } from '../../hooks/useFeatures'
import { Link, useInRouterContext, useNavigate } from 'react-router'
import { memo, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import mark from '../../app/mark.svg'
import { AccountMenu } from '../account/Session'
import { useOutside } from '../../hooks/useOutside'
import { canManage, type Session } from './resources'
import { Icon } from './Art'
import s from './Sidebar.module.css'
import { sectionsByGroup, type SectionId, sections, type Section } from './sections'

const restrictedSections = [
  ['all', 'Tất cả', 'list'],
  ['stations', 'Nguồn lực', 'bed'],
  ['history', 'Lịch sử', 'book'],
  ['users', 'Tài khoản', 'users'],
  ['exports', 'Báo cáo', 'chart'],
  ['pending', 'Chưa khớp', 'audit']
] as const
type SidebarProps = {
  recoveryTab?: string
  exitReview?(): void
  user: Session | undefined
  readOnly: boolean
  busy: boolean
  refresh(): void
  section?: SectionId
  locationKey?: string
}
let desktopFolded = false
function compactScreen() {
  return window.matchMedia?.('(max-width: 1239px)').matches ?? false
}

export const Sidebar = memo(function Sidebar({
  user,
  readOnly,
  busy,
  refresh,
  section = 'resources',
  recoveryTab,
  exitReview,
  locationKey
}: SidebarProps) {
  const features = useFeatures()
  const [compact, size] = useState(compactScreen)
  const [narrow, setNarrow] = useState(
    () => import.meta.env.MODE === 'web' && !!window.matchMedia?.('(max-width: 920px)').matches
  )
  useEffect(() => {
    if (import.meta.env.MODE !== 'web') return
    const mq = window.matchMedia?.('(max-width: 920px)')
    function adapt() {
      setNarrow(!!mq?.matches)
      open(false)
    }
    mq?.addEventListener('change', adapt)
    return () => mq?.removeEventListener('change', adapt)
  }, [])
  const [folded, fold] = useState(desktopFolded)
  const [overlay, open] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLButtonElement>(null)
  const handlers = useOutside(dialog, () => open(false))
  const small = compact ? !overlay : folded
  const manager = user && canManage(user)
  useEffect(() => {
    open(false)
  }, [locationKey])
  useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 1239px)')
    function resize() {
      size(compactScreen())
      open(false)
    }
    mq?.addEventListener('change', resize)
    return () => mq?.removeEventListener('change', resize)
  }, [])
  // The collapsed sidebar button is remounted when the overlay closes.
  const restoreFocus = useEffectEvent(() => {
    const button = menu.current?.offsetWidth ? menu.current : toggle.current
    button?.focus({ preventScroll: true })
  })
  useEffect(() => {
    if (!overlay) return
    const node = dialog.current!
    node.showModal()
    node.querySelector<HTMLElement>('[aria-current=page]')?.focus()
    return () => {
      node.close()
      restoreFocus()
    }
  }, [overlay])
  function expand() {
    if (compact) open(!overlay)
    else {
      desktopFolded = !folded
      fold(desktopFolded)
    }
  }
  const label = small ? 'Mở rộng menu' : 'Thu gọn menu'
  const content = (
    <div
      className={s.panel}
      data-small={small}
      onClick={(e) => {
        if (overlay && e.target instanceof Element && e.target.closest('a')) open(false)
      }}
    >
      <div className={s.brand}>
        <img src={mark} alt='ClinicFlow' />
        <strong aria-hidden='true'>ClinicFlow</strong>
      </div>
      <nav aria-label='Phân hệ'>
        {recoveryTab ? (
          <div>
            <span>Đối chiếu</span>
            {restrictedSections
              .filter(([id]) => id !== 'users' || user?.roles.includes('OWNER'))
              .map(([id, title, icon]) => (
                <Jump key={id} active={recoveryTab === id} to={'/ops/recovery?tab=' + id}>
                  <Icon name={icon} />
                  <span>{title}</span>
                </Jump>
              ))}
          </div>
        ) : (
          sectionsByGroup.map(([group, items]) => (
            <div key={group}>
              <span>{group === 'Quản trị' && !manager ? 'Tra cứu' : group}</span>
              {items.map(([id, title, icon, to]) => {
                if (user?.management && (id === 'board' || id === 'intake' || id === 'reports')) return null
                if (id === 'reports' && !features.simulation) return null
                if (import.meta.env.MODE === 'web' && id === 'audit') return null
                if ((id === 'audit' || id === 'accounts') && !manager) return null
                if (
                  (id === 'daily' || id === 'reports') &&
                  !user?.roles.some((r) => ['OWNER', 'ADMIN', 'TEAM_LEAD'].includes(r))
                )
                  return null
                return (
                  <Jump
                    key={id}
                    to={to}
                    active={
                      section === id || (import.meta.env.MODE === 'web' && section === 'audit' && id === 'accounts')
                    }
                  >
                    <Icon name={id === 'accounts' && import.meta.env.MODE === 'web' ? 'settings' : icon} />
                    <span>{id === 'accounts' && import.meta.env.MODE === 'web' ? 'Hệ thống' : title}</span>
                    {id === 'catalog' && user && !manager && <small aria-hidden='true'>Chỉ xem</small>}
                  </Jump>
                )
              })}
            </div>
          ))
        )}
      </nav>
      <div className={s.actions}>
        <button ref={toggle} type='button' onClick={expand} aria-expanded={!small} aria-label={label} title={label}>
          <Icon name={small ? 'expand' : 'fold'} />
          <span>{label}</span>
        </button>
        {user && (
          <button
            type='button'
            onClick={refresh}
            disabled={busy}
            aria-label={busy ? 'Đang cập nhật' : 'Tải lại'}
            title={busy ? 'Đang cập nhật' : 'Tải lại'}
          >
            <Icon name='reload' />
          </button>
        )}
      </div>
      {exitReview ? (
        <button type='button' className={s.exit} onClick={exitReview}>
          Đăng xuất
        </button>
      ) : (
        user && !narrow && <AccountMenu user={user} readOnly={readOnly} small={small} active={section === 'ops'} />
      )}
    </div>
  )
  return (
    <aside className={s.side} data-small={compact || folded} aria-label='Điều hướng chính'>
      {narrow && (
        <div className={s.mobile}>
          <button type='button' ref={menu} onClick={expand} aria-expanded={overlay} aria-label='Mở menu'>
            <svg width='22' height='22' viewBox='0 0 24 24' aria-hidden='true'>
              <path stroke='currentColor' strokeWidth='2' strokeLinecap='round' d='M3 5h18M3 12h18M3 19h18' />
            </svg>
          </button>
          <strong>ClinicFlow</strong>
          {user && <AccountMenu user={user} readOnly={readOnly} small active={false} />}
        </div>
      )}
      {overlay ? (
        <dialog className={s.overlay} ref={dialog} aria-label='Điều hướng mở rộng' {...handlers}>
          {content}
        </dialog>
      ) : narrow ? null : (
        content
      )}
    </aside>
  )
})
function Jump({ to, active, children }: { to: string; active: boolean; children: ReactNode }) {
  const router = useInRouterContext()
  return router ? (
    <Link to={to} aria-current={active ? 'page' : undefined}>
      {children}
    </Link>
  ) : (
    <a href={to} aria-current={active ? 'page' : undefined}>
      {children}
    </a>
  )
}
export function ResourceLinks({ current }: { current: Section }) {
  return (
    <>
      <Jump to='/resources' active={current === 'stations'}>
        Giường và máy
      </Jump>
      {import.meta.env.MODE === 'web' && (
        <Jump to='/resources?tab=rooms' active={current === 'rooms'}>
          Phòng
        </Jump>
      )}
      <Jump to='/resources?tab=staff' active={current === 'staff'}>
        Nhân viên
      </Jump>
      <Jump to='/resources?tab=calendar' active={current === 'calendar'}>
        Lịch làm việc
      </Jump>
    </>
  )
}
const catalogSections: Section[] = ['procedures', 'packages', 'diagnosis-codes', 'policies', 'preferences']
if (import.meta.env.MODE === 'web') catalogSections.unshift('conditions')
function CatalogSelect({ current }: { current: Section }) {
  const navigate = useNavigate()
  return (
    <select aria-label='Danh mục đang xem' value={current} onChange={(e) => navigate('/catalog?tab=' + e.target.value)}>
      {catalogSections.map((k) => (
        <option key={k} value={k}>
          {sections[k]}
        </option>
      ))}
    </select>
  )
}
export function CatalogLinks({ current }: { current: Section }) {
  const hasRouter = useInRouterContext()
  return (
    <>
      {import.meta.env.MODE === 'web' && hasRouter && <CatalogSelect current={current} />}
      {catalogSections.map((k) => (
        <Jump key={k} to={'/catalog?tab=' + k} active={k === current}>
          {sections[k]}
        </Jump>
      ))}
    </>
  )
}
