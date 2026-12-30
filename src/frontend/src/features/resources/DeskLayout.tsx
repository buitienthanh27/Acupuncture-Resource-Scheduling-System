import LoadingSkeleton from '../../components/LoadingSkeleton'
import useSurfaceTransition from '../../hooks/useSurfaceTransition'
import { FeatureGate } from '../account/FeatureGate'
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode
} from 'react'
import { Feedback } from '../../shared/ui/Feedback'
import { Outlet, useLocation, useOutletContext } from 'react-router'
import type { DeskSession } from '../account/Session'
import { Sidebar } from './Navigation'
import { sidebarSection } from './sections'
import s from './Resources.module.css'

type PageActions = Pick<ComponentProps<typeof Sidebar>, 'busy' | 'readOnly' | 'refresh'>
type Register = (actions: PageActions & { locationKey: string }) => () => void
const PageRegistration = createContext<Register | null>(null)

export function DeskLayout() {
  const user = useOutletContext<DeskSession>()
  const { pathname, key, search } = useLocation()
  const [page, setPage] = useState<Parameters<Register>[0]>()
  const register = useCallback<Register>((actions) => {
    setPage(actions)
    return () => setPage((current) => (current === actions ? undefined : current))
  }, [])
  const active = page?.locationKey === key ? page : undefined
  const route = pathname + '?' + (new URLSearchParams(search).get('tab') ?? '')
  const surface = useSurfaceTransition<HTMLDivElement>(active ? route : undefined, 'workspace')
  const refresh = useCallback(() => active?.refresh(), [active])
  return (
    <PageRegistration.Provider value={register}>
      <FeatureGate
        watch={
          !!user &&
          !user.position &&
          (pathname.startsWith('/reports/') ||
            ['/simulation', '/settings', '/users', '/sessions', '/audit', '/role-templates'].includes(pathname))
        }
      >
        <Feedback>
          <div ref={surface} className={s.shell} data-web={import.meta.env.MODE === 'web'}>
            <Sidebar
              user={user}
              section={sidebarSection(pathname)}
              locationKey={key}
              busy={active?.busy ?? true}
              readOnly={active?.readOnly ?? false}
              refresh={refresh}
            />
            <Suspense
              fallback={
                <main className={s.main}>
                  <LoadingSkeleton
                    variant={pathname === '/settings' || pathname === '/simulation' ? 'form' : 'list'}
                    label='Đang mở…'
                  />
                </main>
              }
            >
              <Outlet context={user} />
            </Suspense>
          </div>
        </Feedback>
      </FeatureGate>
    </PageRegistration.Provider>
  )
}

function RegisterPage({ register, busy, readOnly, refresh }: PageActions & { register: Register }) {
  const { key } = useLocation()
  const callback = useRef(refresh)
  useLayoutEffect(() => {
    callback.current = refresh
  }, [refresh])
  useLayoutEffect(
    () => register({ locationKey: key, busy, readOnly, refresh: () => callback.current() }),
    [register, key, busy, readOnly]
  )
  return null
}

export function DeskPage({
  children,
  ...actions
}: Omit<ComponentProps<typeof Sidebar>, 'recoveryTab' | 'exitReview' | 'locationKey'> & { children: ReactNode }) {
  const register = useContext(PageRegistration)
  if (!register)
    return (
      <div className={s.shell}>
        <Sidebar {...actions} />
        {children}
      </div>
    )
  return (
    <>
      <RegisterPage register={register} {...actions} />
      {children}
    </>
  )
}
