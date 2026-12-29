import { time, type BoardVisit, type Placement, type Part } from '../../features/clinical/types'
import s from './AllocationReview.module.css'

type Props = {
  rows: Placement[]
  visits: BoardVisit[]
  caption: (id: string) => string
  location: (id: string) => string
  name: (id: string) => string
  phaseName: (part: Part) => string
}

export default function AllocationReview({ rows, visits, caption, location, name, phaseName }: Props) {
  const first = rows[0]
  const part = first?.parts[0]
  const common =
    first &&
    part &&
    rows.length > 1 &&
    rows.every((row) => {
      const step = row.parts[0]
      return (
        row.parts.length === 1 &&
        step &&
        step.start === part.start &&
        step.end === part.end &&
        row.release === first.release
      )
    })
  const methods = new Map(visits.map((v) => [v.visitId, v.itemNames]))
  return (
    <section className={s.review} aria-label='Đối chiếu phân giường' tabIndex={0}>
      {common && (
        <div className={s.shared}>
          <span>
            Dự kiến thực hiện{' '}
            <b>
              {time(part.start)} – {time(part.end)}
            </b>
          </span>
          <span>
            Dự kiến trả giường <b>{time(first.release)}</b>
          </span>
        </div>
      )}
      {common && (
        <div className={s.columns} aria-hidden='true'>
          <span>Người bệnh</span>
          <span>Phòng / giường</span>
          <span>Thủ thuật</span>
          <span>Nhân viên</span>
        </div>
      )}
      <ol aria-label='Các lượt phân ngay'>
        {rows.map((p) => {
          const step = p.parts[0]
          const method = (x: Part) => [methods.get(p.visit)?.[x.item], phaseName(x)].filter(Boolean).join(' · ')
          return common && step ? (
            <li key={p.visit} className={s.columns}>
              <strong>{caption(p.visit)}</strong>
              <b>{location(p.bed)}</b>
              <span>{method(step)}</span>
              <span>{name(step.employee)}</span>
            </li>
          ) : (
            <li key={p.visit} className={s.full}>
              <div>
                <strong>{caption(p.visit)}</strong>
                <b>
                  {location(p.bed)} · Dự kiến trả giường {time(p.release)}
                </b>
              </div>
              {p.parts
                .toSorted((a, b) => a.start - b.start)
                .map((step, i) => (
                  <div key={i}>
                    <span>{method(step)}</span>
                    <span>{name(step.employee)}</span>
                    <time>
                      Dự kiến {time(step.start)} – {time(step.end)}
                    </time>
                  </div>
                ))}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
