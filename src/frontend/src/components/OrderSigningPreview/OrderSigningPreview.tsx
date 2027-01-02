import type { Duration } from '../../types/order-draft.type'
import s from './OrderSigningPreview.module.css'

type Props = {
  group?: string
  primary: string
  secondary: string[]
  total: number
  methods: { id: string; procedureId?: string; name: string; totalMinutes?: number }[]
  combined: readonly [string, string] | undefined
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
  const machine = combined && methods.find((m) => m.procedureId === combined[0])
  const direct = combined && methods.find((m) => m.procedureId === combined[1])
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
        <caption>
          {machine && direct
            ? `${direct.name} khi ${machine.name} đang chạy máy, nếu đủ điều kiện`
            : combined
              ? 'Cần đối chiếu cặp kết hợp'
              : 'Thực hiện tuần tự'}
        </caption>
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
