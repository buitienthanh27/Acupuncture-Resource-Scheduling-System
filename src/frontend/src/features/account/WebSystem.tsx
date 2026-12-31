import type { Session } from '../../types/session.type'
import { useState } from 'react'
import { request } from '../resources/api'
import { Accounts } from './Accounts'
import { Templates } from './Templates'
import { Settings } from './Settings'
import { List, Search, Shell, SystemPage } from './SystemLayout'
import { useSystem } from '../../hooks/useSystem'
import { positions, match } from './system'
import s from './System.module.css'

type Tab = 'accounts' | 'templates' | 'settings' | 'sessions'
export function WebSystem({ tab }: { tab: Tab }) {
  return (
    <SystemPage owner={tab === 'sessions'}>
      {tab === 'accounts' ? (
        <Accounts />
      ) : tab === 'templates' ? (
        <Templates />
      ) : tab === 'settings' ? (
        <Settings />
      ) : (
        <Sessions />
      )}
    </SystemPage>
  )
}

interface Active {
  id: string
  displayName: string
  username: string
  position: string | null
  current: boolean
  lastSeen: string
  expires: string
}
const sessions = (user: Session, signal: AbortSignal) =>
  request<{ sessions: Active[] }>('system/sessions', { headers: { 'X-ClinicFlow-Viewer': user.id }, signal })
const time = (v: string) =>
  new Date(v).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', timeStyle: 'short', dateStyle: 'short' })
function Sessions() {
  const ui = useSystem(sessions, true)
  const [query, search] = useState('')
  function revoke(a: Active) {
    ui.confirm.ask({
      title: 'Thu hồi phiên đăng nhập?',
      message:
        a.displayName +
        ' · ' +
        a.username +
        '\nHoạt động gần nhất ' +
        time(a.lastSeen) +
        '. Người dùng sẽ phải đăng nhập lại trên trình duyệt này.',
      danger: true,
      action: 'Thu hồi phiên',
      run: () =>
        void ui.run(
          () => ui.command('system/sessions/' + a.id, {}, 'DELETE'),
          'Đã thu hồi phiên.',
          () => {}
        )
    })
  }
  return (
    <Shell
      ui={ui}
      title='Phiên đăng nhập'
      actions={
        <button
          aria-label='Cập nhật'
          aria-busy={ui.refreshing}
          aria-disabled={ui.refreshing}
          disabled={ui.busy}
          onClick={ui.refreshing ? undefined : ui.refresh}
        >
          {ui.refreshing ? 'Đang tải…' : 'Cập nhật'}
        </button>
      }
    >
      <List
        columns={['Tài khoản', 'Vị trí', 'Hoạt động gần nhất', 'Hết hạn tối đa', 'Thao tác']}
        rows={ui.data?.sessions.filter((a) => match(a.displayName + ' ' + a.username, query)) ?? []}
        empty='Không có phiên phù hợp.'
        filters={<Search value={query} onChange={search} label='Tìm tài khoản' />}
        render={(a) => (
          <tr key={a.id}>
            <td>
              <strong>{a.displayName}</strong>
              <small>
                {a.username} · {a.id.slice(0, 8)}
              </small>
            </td>
            <td data-field='Vị trí'>{a.position ? positions[a.position] : 'Tại quầy'}</td>
            <td data-field='Gần nhất'>{time(a.lastSeen)}</td>
            <td data-field='Hết hạn'>{time(a.expires)}</td>
            <td>
              {a.current ? (
                'Phiên này'
              ) : (
                <button
                  className={s.danger}
                  onClick={() => revoke(a)}
                  disabled={ui.busy || ui.refreshing || ui.uncertain}
                >
                  Thu hồi
                </button>
              )}
            </td>
          </tr>
        )}
      />
    </Shell>
  )
}
