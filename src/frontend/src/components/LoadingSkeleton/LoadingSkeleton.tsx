import s from './LoadingSkeleton.module.css'

type Variant = 'list' | 'detail' | 'form' | 'compact'
type Layout = 'dispatch' | 'doctor' | 'records' | 'technician' | 'catalog' | 'reports' | 'guide'
type Props = { layout?: Layout | undefined; label?: string; variant?: Variant; rows?: number }
const sizes = { list: 5, detail: 3, form: 3, compact: 1 }

export default function LoadingSkeleton({ label = 'Đang tải dữ liệu…', variant = 'list', layout, rows }: Props) {
  const count = rows && Number.isFinite(rows) ? Math.min(10, Math.max(1, Math.trunc(rows))) : sizes[variant]
  return (
    <span role='status' aria-live='polite' className={s.loader} data-skeleton={variant} data-layout={layout}>
      <span className={s.label}>{label}</span>
      {layout && (
        <span className={s.preview} aria-hidden='true'>
          {layout === 'dispatch' ? (
            Array.from({ length: 9 }, (_, i) => (
              <span key={i}>
                <i />
                <i />
              </span>
            ))
          ) : (
            <>
              <span>
                <i />
                <i />
              </span>
              <span>
                <i />
                <i />
              </span>
              {layout === 'reports' && (
                <span>
                  <i />
                  <i />
                </span>
              )}
            </>
          )}
        </span>
      )}
      {Array.from({ length: count }, (_, index) => (
        <span className={s.row} key={index} aria-hidden='true'>
          <i />
          <i />
          {variant === 'list' && <i />}
        </span>
      ))}
    </span>
  )
}
