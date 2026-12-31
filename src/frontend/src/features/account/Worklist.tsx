import { worklistEvents } from './client'
import { historyRights } from '../../utils/historyRights'
import { lazy, useEffect, useMemo, useRef, useState } from 'react'
import { SummaryScope } from '../../hooks/usePatientSummary'
import type { Job } from '../clinical/types'
import { Feedback } from '../../shared/ui/Feedback'
import { useLocation, useNavigate, useOutletContext } from 'react-router'
import { request } from '../resources/api'
import type { Session } from '../resources/resources'
import { Frame } from './Session'
import { useLogout } from '../../hooks/useLogout'
import { write } from '../../apis/session.api'
import { Icon } from '../resources/Art'
import view from './SignIn.module.css'

const Clinical = lazy(() => import('../clinical/Clinical').then((m) => ({ default: m.Clinical })))
const WebDesk = lazy(() => import('../intake/WebDesk').then((m) => ({ default: m.WebDesk })))
const PaperDesk = lazy(() => import('../../pages/PaperDesk'))
const HistoryImport = lazy(() => import('../../pages/HistoryImport'))
const names: Record<string, string> = {
  RECEPTION: 'Tiếp nhận',
  DISPATCH: 'Điều phối',
  GUIDE: 'Hướng dẫn',
  DOCTOR: 'Bàn khám',
  TECHNICIAN: 'Thực hiện thủ thuật',
  RECORDS: 'Hồ sơ'
}

export function Worklist() {
  const user = useOutletContext<Session>()
  const { logout, endSession, modal, busy, error } = useLogout(user)
  const navigate = useNavigate(),
    location = useLocation()
  const choosing = !!location.state?.choose && (user.positions?.length ?? 0) > 1
  const [items, set] = useState<Job[]>()
  const scope = useMemo(
    () => ({
      viewer: user.id,
      position: user.position!,
      jobs: new Map(
        items?.filter((job) => user.position !== 'DISPATCH' || job.kind === 'VISIT').map((job) => [job.visitId, job])
      )
    }),
    [items, user.id, user.position]
  )
  const [failed, fail] = useState(false)
  const [switching, change] = useState(false)
  const [attempt, retry] = useState(0)
  const refreshJobs = useRef<() => Promise<void>>(undefined)
  useEffect(() => {
    if (choosing) return
    let live = true,
      seq = 0
    const read = async () => {
      const current = ++seq
      try {
        const data = await request<{ position: string; items: Job[] }>('worklist', {
          headers: { 'X-ClinicFlow-Viewer': user.id }
        })
        if (!live || seq !== current) return
        if (data.position !== user.position) throw new Error()
        set(data.items)
        fail(false)
      } catch {
        if (live && seq === current) {
          set(undefined)
          fail(true)
        }
      }
    }
    refreshJobs.current = read
    const events = worklistEvents()
    events.onmessage = (event) => {
      try {
        const signal = JSON.parse(event.data)
        if (['ready', 'invalidate', 'resync_required'].includes(signal.type)) void read()
      } catch {
        ++seq
        set(undefined)
        fail(true)
      }
    }
    events.onerror = () => {
      if (live) {
        ++seq
        set(undefined)
        fail(true)
        window.dispatchEvent(new Event('focus'))
      }
    }
    // The ready event also arrives on reconnect, so there is no gap before subscribing.
    return () => {
      live = false
      refreshJobs.current = undefined
      events.close()
    }
  }, [user, attempt, choosing])
  async function switchTo(position: string) {
    if (position === user.position) {
      navigate('/worklist', { replace: true })
      return
    }
    change(true)
    set(undefined)
    try {
      await write('auth/active-role', { position }, user)
      // Reloading the same URL can preserve React Router's initial role chooser.
      window.history.replaceState(null, '', '/worklist')
      window.location.reload()
    } catch {
      window.dispatchEvent(new Event('focus'))
      change(false)
      fail(true)
    }
  }
  if (choosing)
    return (
      <Frame note='Vị trí'>
        <h1>Chọn vị trí làm việc</h1>
        <p>{user.displayName}</p>
        <div className={view.positions}>
          {user.positions?.map((p) => (
            <button
              key={p}
              disabled={busy || switching}
              aria-label={'Chọn ' + names[p]}
              onClick={() => void switchTo(p)}
            >
              <Icon name={p === 'DOCTOR' ? 'work' : p === 'RECORDS' ? 'book' : 'person'} />
              {names[p]}
              <Icon name='arrow' />
            </button>
          ))}
        </div>
        {failed && <p role='alert'>Chưa chuyển được vị trí. Kiểm tra lại quyền truy cập.</p>}
        <button disabled={busy || switching} onClick={logout}>
          Đăng xuất
        </button>
        {modal}
      </Frame>
    )
  const print = location.search === '?paper=print'
  if (
    (print || location.search === '?paper=backfill') &&
    user.paper?.includes(print ? 'PAPER_PRINT' : 'PAPER_PREVIEW')
  ) {
    return (
      <Feedback>
        <PaperDesk
          key={[user.id, user.position, ...user.paper].join(':')}
          user={user}
          title={names[user.position!]!}
          print={print}
        />
      </Feedback>
    )
  }
  if (location.search === '?history=1' && historyRights(user).visible)
    return (
      <Feedback>
        <HistoryImport user={user} title={names[user.position!]!} />
      </Feedback>
    )
  return (
    <SummaryScope.Provider value={scope}>
      <Feedback>
        {user.position !== 'RECEPTION' ? (
          <Clinical
            user={user}
            items={items}
            failed={failed}
            refresh={() => retry((n) => n + 1)}
            locking={busy || switching}
            logout={logout}
            endSession={endSession}
            account={modal}
            error={error}
            changeRole={switchTo}
            names={names}
          />
        ) : (
          <WebDesk
            user={user}
            items={items}
            failed={failed}
            refresh={() => {
              if (failed || !refreshJobs.current) retry((n) => n + 1)
              else void refreshJobs.current()
            }}
            locking={busy || switching}
            logout={logout}
            endSession={endSession}
            account={modal}
            error={error}
            changeRole={switchTo}
            names={names}
          />
        )}
      </Feedback>
    </SummaryScope.Provider>
  )
}
