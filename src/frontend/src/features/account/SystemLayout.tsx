import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useOutletContext, useLocation, useNavigate } from 'react-router'
import { Icon } from '../resources/Art'
import { DeskPage } from '../resources/DeskLayout'
import { canManage, type Session } from '../resources/resources'
import ResetFilters from '../../components/ResetFilters'
import { navigateResults } from '../../utils/navigateResults'
import s from './System.module.css'
import type { SystemState } from '../../hooks/useSystem'

export function SystemNav({ user }: { user: Session }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const tabs = [
    ['/users', 'Tài khoản'],
    ['/role-templates', 'Mẫu phân quyền'],
    ['/settings', 'Cấu hình nghiệp vụ'],
    ['/audit', 'Nhật ký'],
    ['/sessions', 'Phiên đăng nhập']
  ] as const
  const available = tabs.filter(([path]) => path !== '/sessions' || user.roles.includes('OWNER'))
  return (
    <nav className={s.tabs} aria-label='Hệ thống'>
      {available.map(([path, title]) => (
        <NavLink key={path} to={path}>
          {title}
        </NavLink>
      ))}
      <label>
        Hệ thống
        <select aria-label='Trang hệ thống' value={pathname} onChange={(e) => navigate(e.target.value)}>
          {available.map(([path, title]) => (
            <option key={path} value={path}>
              {title}
            </option>
          ))}
        </select>
      </label>
    </nav>
  )
}

export function SystemPage({ children, owner = false }: { children: ReactNode; owner?: boolean }) {
  const user = useOutletContext<Session>()
  if (!canManage(user) || (owner && !user.roles.includes('OWNER')))
    return (
      <DeskPage user={user} section='accounts' busy readOnly refresh={() => {}}>
        <main className={s.denied}>
          <Icon name='lock' />
          <h1>Không có quyền truy cập</h1>
          {user.management ? <Link to='/users'>Về tài khoản</Link> : <Link to='/board'>Về điều phối</Link>}
        </main>
      </DeskPage>
    )
  return children
}
export function Shell<T>({
  ui,
  title,
  children,
  actions,
  drawer,
  settings = false,
  editing = false
}: {
  ui: SystemState<T>
  title: string
  children: ReactNode
  actions?: ReactNode
  drawer?: ReactNode
  settings?: boolean
  editing?: boolean
}) {
  return (
    <DeskPage
      section='accounts'
      user={ui.user}
      readOnly={false}
      busy={ui.busy || editing || !!drawer}
      refresh={ui.refresh}
    >
      <main className={s.page}>
        <SystemNav user={ui.user} />
        <header data-system-actions={!!ui.data && !!actions}>
          <h1>{title}</h1>
          {ui.data && actions}
        </header>
        {!drawer && ui.feedback}
        {ui.data ? (
          children
        ) : ui.failure ? (
          <button className={s.retry} onClick={ui.refresh}>
            Tải lại
          </button>
        ) : (
          <div className={s.list}>
            <LoadingSkeleton variant={settings ? 'form' : 'list'} label={'Đang tải ' + title.toLowerCase() + '…'} />
          </div>
        )}
        {drawer}
        {ui.confirm.modal}
      </main>
    </DeskPage>
  )
}
export function Search({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className={s.search}>
      <Icon name='search' />
      <input
        data-lookup
        type='search'
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
export function List<T>({
  rows,
  columns,
  render,
  empty,
  filters,
  reset,
  resetLabel = 'Xóa lọc'
}: {
  resetLabel?: string
  reset?: (() => void) | undefined
  rows: T[]
  columns: string[]
  render: (item: T) => ReactNode
  empty: string
  filters?: ReactNode
}) {
  const [page, move] = useState(0),
    [size, resize] = useState(15)
  const count = rows.length,
    current = Math.min(page, Math.max(0, Math.ceil(count / size) - 1))
  const start = current * size
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0
  }, [current, size])
  return (
    <section className={s.list} onKeyDown={(event) => navigateResults(event, count === 1)}>
      {filters && (
        <div className={s.filters} onChangeCapture={() => move(0)}>
          {filters}
          {reset && (
            <ResetFilters
              className={s.resetFilters}
              label={resetLabel}
              reset={() => {
                move(0)
                reset()
              }}
            />
          )}
        </div>
      )}
      <div className={s.body} ref={body} role='region' aria-label={columns.join(', ')} tabIndex={0}>
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c} scope='col'>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{rows.slice(start, start + size).map(render)}</tbody>
        </table>
        {!count && (
          <div className={s.empty}>
            <Icon name='search' />
            <p>{empty}</p>
          </div>
        )}
      </div>
      <footer>
        <span>{count ? start + 1 + '–' + Math.min(start + size, count) + ' / ' + count : '0 bản ghi'}</span>
        <select
          aria-label='Số dòng mỗi trang'
          value={size}
          onChange={(e) => {
            resize(+e.target.value)
            move(0)
          }}
        >
          {[15, 30, 50].map((n) => (
            <option key={n} value={n}>
              {n} dòng
            </option>
          ))}
        </select>
        <button aria-label='Trang trước' disabled={!current} onClick={() => move(current - 1)}>
          ‹
        </button>
        <b>{current + 1}</b>
        <button aria-label='Trang sau' disabled={start + size >= count} onClick={() => move(current + 1)}>
          ›
        </button>
      </footer>
    </section>
  )
}
