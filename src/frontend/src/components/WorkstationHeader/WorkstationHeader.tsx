import { useNavigate } from 'react-router'
import mark from '../../app/mark.svg'
import { ActionMenu } from '../../shared/ui/Workspace'
import { historyRights } from '../../utils/historyRights'
import type { Session } from '../../features/resources/resources'
import base from '../../features/resources/Resources.module.css'
import s from './WorkstationHeader.module.css'

interface Props {
  children?: React.ReactNode
  user: Session
  names: Record<string, string>
  busy: boolean
  logout: () => void
  switchTo: (position: string) => void
}

export default function WorkstationHeader({ user, names, busy, logout, switchTo, children }: Props) {
  const navigate = useNavigate()
  const name = user.displayName || 'Tài khoản'
  const position = names[user.position!]
  const others = user.positions?.filter((p) => p !== user.position && names[p]) ?? []
  return (
    <header className={base.bar + ' ' + s.bar}>
      <strong>
        <img src={mark} alt='' />
        ClinicFlow
      </strong>
      {children}
      <div className={s.controls}>
        <ActionMenu
          label={name + ' · Menu tài khoản'}
          disabled={busy}
          heading={
            <div className={s.identity}>
              <b>{name}</b>
              {position !== name && <span>{position}</span>}
            </div>
          }
          actions={[
            ...others.map((p) => ({ label: 'Chuyển sang ' + names[p], run: () => switchTo(p) })),
            ...(user.paper?.includes('PAPER_PRINT')
              ? [{ label: 'In phiếu dự phòng', run: () => navigate('/worklist?paper=print') }]
              : []),
            ...(user.paper?.includes('PAPER_PREVIEW')
              ? [{ label: 'Nhập bù phiếu giấy', run: () => navigate('/worklist?paper=backfill') }]
              : []),
            ...(historyRights(user).visible
              ? [{ label: 'Nhập lịch sử', run: () => navigate('/worklist?history=1') }]
              : []),
            { label: 'Đổi mật khẩu', run: () => navigate('/change-password') }
          ]}
        >
          <span>{name}</span>
          <svg width='16' height='16' viewBox='0 0 16 16' fill='none' aria-hidden='true'>
            <path
              d='m4 6 4 4 4-4'
              stroke='currentColor'
              strokeWidth='1.7'
              strokeLinecap='round'
              strokeLinejoin='round'
            />
          </svg>
        </ActionMenu>
        <button
          type='button'
          disabled={busy}
          onClick={(event) => {
            // WebKit may leave focus on the page after a tap. Give Confirmation a stable return target.
            event.currentTarget.focus({ preventScroll: true })
            logout()
          }}
        >
          Đăng xuất
        </button>
      </div>
    </header>
  )
}
