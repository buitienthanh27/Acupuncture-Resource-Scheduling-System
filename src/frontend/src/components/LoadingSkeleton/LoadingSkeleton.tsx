import s from './LoadingSkeleton.module.css'

type Variant = 'list' | 'detail' | 'form' | 'compact'
type Props = { label?: string; variant?: Variant; rows?: number }
const sizes = { list: 5, detail: 3, form: 3, compact: 1 }

export default function LoadingSkeleton({ label = 'Đang tải dữ liệu…', variant = 'list', rows }: Props) {
  const count = rows && Number.isFinite(rows) ? Math.min(10, Math.max(1, Math.trunc(rows))) : sizes[variant]
  return (
    <span role='status' aria-live='polite' className={s.loader} data-skeleton={variant}>
      <span className={s.label}>{label}</span>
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
