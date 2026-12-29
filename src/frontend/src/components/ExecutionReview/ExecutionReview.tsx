import type { ExecutionReview as Review } from '../../types/medical-record.type'
import RecordDiffViewer from '../RecordDiffViewer'
import s from './ExecutionReview.module.css'

const clock = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
  timeStyle: 'medium'
})

function times(before: number, after: number) {
  const precision = before !== after && clock.format(before) === clock.format(after)
  const format = (value: number) => clock.format(value) + (precision ? '.' + String(value % 1000).padStart(3, '0') : '')
  return [format(before), format(after)] as const
}

export default function ExecutionReview({
  review,
  count = 0,
  total = 0
}: {
  review: Review
  count?: number
  total?: number
}) {
  const { previous, corrected } = review
  const [start, newStart] = times(previous.start, corrected.start)
  const [end, newEnd] = times(previous.end, corrected.end)
  return (
    <section className={s.review} aria-label='Đính chính thực hiện'>
      <header>
        <h3>
          {total > 1 && count > 0 && 'Phiếu ' + (total - count + 1) + '/' + total + ' · '}
          {review.procedure}
        </h3>
        {count > 0 && <strong>Còn {count} thay đổi cần kiểm</strong>}
      </header>
      <RecordDiffViewer
        title='Đối chiếu thực hiện'
        fields={[
          { id: 'employee', label: 'Người thực hiện', before: previous.employee, after: corrected.employee },
          { id: 'start', label: 'Bắt đầu', before: start, after: newStart },
          { id: 'end', label: 'Kết thúc', before: end, after: newEnd }
        ]}
      />
      <dl>
        <div>
          <dt>Lý do</dt>
          <dd>{review.reason}</dd>
        </div>
        <div>
          <dt>Căn cứ</dt>
          <dd>{review.evidence}</dd>
        </div>
        <div>
          <dt>Người sửa</dt>
          <dd>
            {review.actor} · {clock.format(review.at)}
          </dd>
        </div>
      </dl>
      <small>Ngày báo cáo liên quan · {review.dates.map((day) => day.split('-').reverse().join('/')).join(', ')}</small>
    </section>
  )
}
