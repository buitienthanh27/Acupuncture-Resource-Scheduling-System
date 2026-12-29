import type { Duration } from '../../types/order-draft.type'
import s from './OrderSigningPreview.module.css'

type Props = {
  group?: string
  primary: string
  secondary: string[]
  total: number
  methods: { id: string; name: string; totalMinutes?: number }[]
  combined: boolean
  duration?: Duration | ''
  reviews?: string[]
}

export default function OrderSigningPreview({
  group,
  primary,
  secondary,
  total,
  methods,
  combined,
  duration,
  reviews
}: Props) {
  return (
    <div className={s.preview}>
      <section className={s.scope} data-duration={duration} aria-label='Phạm vi áp dụng'>
        <strong>
          {duration === 'VISIT'
            ? 'Chỉ áp dụng cho buổi này'
            : duration === 'COURSE'
              ? 'Áp dụng từ buổi này đến hết đợt'
              : 'Chỉ định cho đợt điều trị'}
        </strong>
        <small>
          {duration === 'VISIT'
            ? 'Buổi sau dùng lại chỉ định trước nếu còn hiệu lực.'
            : duration === 'COURSE'
              ? 'Chỉ định mới là căn cứ cho các buổi còn lại.'
              : 'Dùng cho các buổi của đợt khi còn hiệu lực.'}
        </small>
      </section>
      <dl className={s.facts}>
        {group && (
          <div>
            <dt>Nhóm bệnh</dt>
            <dd>{group}</dd>
          </div>
        )}
        <div>
          <dt>Mã chính</dt>
          <dd>{primary}</dd>
        </div>
        {!!secondary.length && (
          <div>
            <dt>Mã kèm</dt>
            <dd>{secondary.join(', ')}</dd>
          </div>
        )}
        <div>
          <dt>Liệu trình</dt>
          <dd>{total} buổi</dd>
        </div>
      </dl>
      <table className={s.methods}>
        <caption>{combined ? 'Kết hợp khi máy chạy, nếu đủ điều kiện' : 'Thực hiện tuần tự'}</caption>
        <thead>
          <tr>
            <th scope='col'>Thủ thuật</th>
            <th scope='col'>Dự kiến</th>
          </tr>
        </thead>
        <tbody>
          {methods.map((method, i) => (
            <tr key={method.id}>
              <th scope='row'>
                {i + 1}. {method.name}
              </th>
              <td>{method.totalMinutes === undefined ? '—' : method.totalMinutes + ' phút'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!!reviews?.length && <strong>{reviews.join(' · ')}</strong>}
    </div>
  )
}
