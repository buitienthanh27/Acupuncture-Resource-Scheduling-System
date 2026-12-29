import { useFeatures } from '../../hooks/useFeatures'
import { Link } from 'react-router'
import s from './Intake.module.css'

export function IntakeTabs({ current }: { current: 'history-import' | 'print-sheet' | 'backfill' }) {
  const features = useFeatures()
  return (
    <nav aria-label='Nghiệp vụ quầy' className={s.intakeTabs}>
      <Link to='/intake'>Hồ sơ bệnh nhân</Link>
      <Link to='/intake?tab=queue'>Lượt đang hoạt động</Link>
      {import.meta.env.MODE !== 'web' && features.history && (
        <Link to='/intake/history-import' aria-current={current === 'history-import' ? 'page' : undefined}>
          Nhập lịch sử
        </Link>
      )}
      {import.meta.env.MODE !== 'web' && (
        <>
          <Link to='/intake/print-sheet' aria-current={current === 'print-sheet' ? 'page' : undefined}>
            Phiếu dự phòng
          </Link>
          <Link to='/intake/backfill' aria-current={current === 'backfill' ? 'page' : undefined}>
            Nhập bù
          </Link>
        </>
      )}
    </nav>
  )
}
