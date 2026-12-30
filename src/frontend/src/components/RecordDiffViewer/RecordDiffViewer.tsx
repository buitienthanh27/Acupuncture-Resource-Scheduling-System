import { useId, useState } from 'react'
import s from './RecordDiffViewer.module.css'

export interface DiffField {
  id: string
  label: string
  before: string | null
  after: string | null
}

type Props = {
  compact?: boolean
  title: string
  fields: readonly DiffField[]
  beforeLabel?: string
  afterLabel?: string
}

export default function RecordDiffViewer({
  compact,
  title,
  fields,
  beforeLabel = 'Trước đính chính',
  afterLabel = 'Sau đính chính'
}: Props) {
  const heading = useId()
  const [changedOnly, setChangedOnly] = useState(true)
  const changed = fields.filter((field) => field.before !== field.after)
  const visible = changedOnly ? changed : fields
  return (
    <section className={s.viewer} data-compact={compact} aria-labelledby={heading}>
      <div className={s.header}>
        <div>
          <h3 id={heading}>{title}</h3>
          <p>
            {changed.length} {compact ? 'thay đổi cần đối chiếu' : 'trường thay đổi'}
          </p>
        </div>
        <label data-no-dirty=''>
          <input type='checkbox' checked={changedOnly} onChange={(event) => setChangedOnly(event.target.checked)} />
          Chỉ hiện thay đổi
        </label>
      </div>
      {visible.length ? (
        <table className={s.table} aria-labelledby={heading}>
          <thead>
            <tr>
              <th scope='col'>Trường</th>
              <th scope='col'>{beforeLabel}</th>
              <th scope='col'>{afterLabel}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((field) => (
              <tr key={field.id} data-changed={field.before !== field.after}>
                <th scope='row'>
                  {field.label}
                  {!compact && field.before !== field.after && <small>Đã đổi</small>}
                </th>
                <td data-label={beforeLabel}>{field.before ?? '—'}</td>
                <td data-label={afterLabel}>{field.after ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p role='status' className={s.empty}>
          Không có khác biệt trong các trường hiển thị.
        </p>
      )}
    </section>
  )
}
