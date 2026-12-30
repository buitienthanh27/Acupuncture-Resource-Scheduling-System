import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useState } from 'react'
import { useLocation } from 'react-router'
import { access } from './administration'
import { Conditions } from './Conditions'
import { initialGroupView } from './groupView'
import { Rooms } from './Directory'
import { Calendar, Preferences } from './Calendar'
import { CatalogPage } from './CatalogPage'
import { CatalogLinks, ResourceLinks } from './Navigation'
import type { Section } from './sections'
import { DeskPage } from './DeskLayout'
import { Staff } from './Staff'
import { ResourcesPage } from './ResourcesPage'
import { useAdministration } from './useAdministration'
import { Icon } from './Art'
import s from './Resources.module.css'

function Administration({ tab }: { tab: Exclude<Section, 'stations'> }) {
  const [view, setView] = useState(initialGroupView)
  const catalog = tab !== 'staff' && tab !== 'calendar' && tab !== 'rooms'
  const source =
    tab === 'conditions' || tab === 'rooms'
      ? 'conditions'
      : tab === 'staff'
        ? 'staff'
        : tab === 'calendar' || tab === 'preferences'
          ? 'schedule'
          : 'catalog'
  const { data, controls: ui, busy, notice, expired, issue, reload, generation } = useAdministration(source)
  const rights = ui && access(ui.user)
  const readOnly =
    tab === 'calendar'
      ? !rights?.manage
      : tab === 'preferences'
        ? !rights?.manage
        : tab === 'staff'
          ? !rights?.operate && !rights?.clinical
          : !rights?.draft
  return (
    <DeskPage
      user={ui?.user}
      readOnly={readOnly}
      busy={busy}
      refresh={reload}
      section={catalog ? 'catalog' : 'resources'}
    >
      <div className={s.office} data-resource-actions='true'>
        <nav aria-label='Chức năng' className={s.tabs}>
          {catalog ? <CatalogLinks current={tab} /> : <ResourceLinks current={tab} />}
        </nav>
        {ui && data ? (
          <>
            {notice && (
              <p className={s.notice} role='status'>
                {notice}
              </p>
            )}
            <div className={s.layout} key={tab + ':' + generation} aria-busy={busy}>
              {data.kind === 'staff' && <Staff ui={ui} data={data.value} />}
              {data.kind === 'schedule' &&
                (tab === 'preferences' ? (
                  <Preferences data={data.value} ui={ui} />
                ) : (
                  <Calendar data={data.value} ui={ui} />
                ))}
              {data.kind === 'conditions' && tab === 'conditions' && (
                <Conditions view={view} setView={setView} ui={ui} data={data.value} />
              )}
              {data.kind === 'conditions' && tab === 'rooms' && <Rooms ui={ui} data={data.value} />}
              {data.kind === 'catalog' &&
                tab !== 'conditions' &&
                tab !== 'rooms' &&
                tab !== 'calendar' &&
                tab !== 'staff' &&
                tab !== 'preferences' && <CatalogPage kind={tab} ui={ui} data={data.value} />}
            </div>
          </>
        ) : (
          <main className={s.main}>
            {busy ? (
              <LoadingSkeleton layout={source === 'conditions' ? 'catalog' : undefined} />
            ) : (
              <div role='alert' className={s.empty}>
                <Icon name={expired ? 'lock' : 'alert'} />
                <h2>{expired ? 'Phiên làm việc đã hết hạn hoặc quyền truy cập đã đổi' : issue?.text}</h2>
                {expired && <p>Vui lòng đăng nhập lại ClinicFlow trước khi tiếp tục.</p>}
                <button onClick={reload}>{expired ? 'Kiểm tra lại phiên' : 'Thử lại'}</button>
              </div>
            )}
          </main>
        )}
      </div>
    </DeskPage>
  )
}
export function Office() {
  const location = useLocation()
  const tab = new URLSearchParams(location.search).get('tab')
  if (location.pathname === '/resources')
    return tab === 'staff' || tab === 'calendar' || (tab === 'rooms' && import.meta.env.MODE === 'web') ? (
      <Administration key={tab} tab={tab} />
    ) : (
      <ResourcesPage />
    )
  const section =
    tab === 'conditions' && import.meta.env.MODE === 'web'
      ? tab
      : tab === 'packages' || tab === 'policies' || tab === 'preferences' || tab === 'diagnosis-codes'
        ? tab
        : 'procedures'
  return (
    <Administration
      key={section === 'conditions' ? 'conditions' : section === 'preferences' ? 'preferences' : 'catalog'}
      tab={section}
    />
  )
}
