import { Link } from 'react-router'
import { PrintSheet } from '../../features/intake/PrintSheet'
import { Backfill } from '../../features/intake/Backfill'
import type { Session } from '../../types/session.type'
import base from '../../features/resources/Resources.module.css'
import s from './PaperDesk.module.css'

export default function PaperDesk({ user, title, print }: { user: Session; title: string; print: boolean }) {
  return (
    <div className={base.shell}>
      <header className={base.bar + ' ' + s.top}>
        <strong>ClinicFlow · {title}</strong>
        <Link to='/worklist'>Về công việc</Link>
      </header>
      {print ? <PrintSheet station={user} /> : <Backfill station={user} />}
    </div>
  )
}
