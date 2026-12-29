import SearchSelect from '../SearchSelect'
import { date, hour } from '../../features/intake/desk'
import { issueText, totals } from '../../features/intake/history'
import type { Group, Mapping, ImportPreview } from '../../types/history.type'
import s from './HistoryDetail.module.css'

const stamp = (n: number) => date(n) + ' ' + hour(n)
export default function HistoryDetail({
  g,
  preview: p,
  mapping: m,
  edit,
  update,
  courseNumber,
  status
}: {
  status?: string
  courseNumber?: number
  g: Group
  preview: ImportPreview
  mapping: Mapping
  edit: boolean
  update(m: Mapping): void
}) {
  const numbers = totals(g, m)
  const caution =
    g.consecutiveAfter >= p.policy.reviewAfter - 1 ||
    numbers.some((c) => c.over > 0) ||
    g.methods.some((item) => item.after >= p.policy.uses - 1 && item.after > item.before)
  const saved = status === 'IMPORTED'
  const unknown = status === 'UNKNOWN'
  return (
    <article className={s.detail}>
      <div>
        <small>
          {g.code} · {g.source} · {g.rows} dòng
        </small>
        <h2>{g.name || 'Chưa rõ tên'}</h2>
        <p>
          {saved ? 'Đã ghi hồ sơ' : g.existing ? 'Hồ sơ đã có' : 'Hồ sơ mới'} · {g.pending} buổi{' '}
          {saved ? 'đã ghi' : courseNumber !== undefined ? 'trên phiếu' : 'mới trong tệp'} ·{' '}
          {g.visits.filter((v) => v.duplicate).length} buổi đã có
        </p>
      </div>
      {courseNumber === undefined &&
        edit &&
        numbers.some((c) => m.data.some((d) => d.row === c.row && d.status === 'ACTIVE')) && (
          <p>Đợt đang điều trị · Đối chiếu ngày ký trên chứng từ gốc. Tệp chỉ ghi giờ thực hiện.</p>
        )}
      {g.unresolved && <p className={s.alert}>Hồ sơ còn thiếu căn cứ. Nhập lịch sử không tự bỏ yêu cầu đối chiếu.</p>}
      {g.problems.map((issue, i) => (
        <p className={s.alert} key={i}>
          Dòng {issue.line} · {issue.field} · {issueText(issue)}
        </p>
      ))}
      {edit && (
        <label>
          Người đối chiếu chuyên môn
          <SearchSelect value={m.employeeId} onChange={(e) => update({ ...m, employeeId: e.target.value })}>
            <option value=''>Chọn người đối chiếu</option>
            {p.reviewers.map((e) => (
              <option key={e.id} value={e.id}>
                {e.code} · {e.name}
              </option>
            ))}
          </SearchSelect>
        </label>
      )}
      {g.verified && (
        <p>
          Đã xác minh bởi{' '}
          {p.reviewers.find((e) => e.id === g.verified?.employeeId)?.name ?? 'người có quyền chuyên môn'}
        </p>
      )}
      {numbers.map((c) => {
        const a = m.data.find((x) => x.row === c.row)
        const change = (id: string, courseId: string | null, status: Mapping['data'][number]['status']) =>
          update({ ...m, data: [...m.data.filter((x) => x.row !== c.row), { id, row: c.row, courseId, status }] })
        return (
          <div className={s.course} key={c.row}>
            <strong>Liệu trình {courseNumber ?? c.ref}</strong>
            {!g.pending && !g.problems.length ? (
              <p>
                Đã có · {c.prior}/{c.total} buổi
              </p>
            ) : saved ? (
              <p>
                Đã ghi · {c.after}/{c.total} buổi
              </p>
            ) : (
              <>
                <p>
                  Trước khi nhập · {c.prior}/{c.total} buổi
                </p>
                <p>
                  {unknown ? 'Chưa rõ kết quả ghi' : status === 'VERIFIED' ? 'Đã xác minh, chưa ghi' : 'Chưa ghi'} · Dự
                  kiến {c.after}/{c.total} buổi
                </p>
              </>
            )}
            {!!c.over && <p className={s.alert}>Vượt {c.over} buổi theo chứng từ. Giữ tổng đã duyệt.</p>}
            {edit && !c.linked && !!g.available.length && (
              <label>
                Đối chiếu với liệu trình tại quầy
                <SearchSelect
                  value={a?.courseId ?? ''}
                  onChange={(e) => {
                    const existing = g.available.find((x) => x.id === e.target.value)
                    if (existing)
                      change(existing.packageId, existing.id, existing.status === 'ACTIVE' ? 'ACTIVE' : 'COMPLETED')
                    else update({ ...m, data: m.data.filter((d) => d.row !== c.row) })
                  }}
                >
                  <option value=''>Tạo đợt lịch sử riêng</option>
                  {g.available.map((x) => (
                    <option key={x.id} disabled={x.total !== c.total} value={x.id}>
                      Đợt {x.number} · {x.completed}/{x.total}
                    </option>
                  ))}
                </SearchSelect>
              </label>
            )}
            {edit && !a?.courseId ? (
              <>
                <label>
                  Gói theo hồ sơ gốc
                  <SearchSelect
                    value={a?.id ?? ''}
                    onChange={(e) => {
                      const pkg = e.target.value
                      if (a) change(pkg, null, a.status)
                      else
                        update({
                          ...m,
                          data: [...m.data, { row: c.row, id: pkg, courseId: null, status: '' as 'ACTIVE' }]
                        })
                    }}
                  >
                    <option value=''>Chọn đúng gói và phiên bản</option>
                    {p.packages.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name} · Bản {x.version}
                      </option>
                    ))}
                  </SearchSelect>
                </label>
                <label>
                  Trạng thái liệu trình
                  <select
                    value={a?.status ?? ''}
                    disabled={!a?.id}
                    onChange={(e) => change(a!.id, null, e.target.value as 'ACTIVE' | 'COMPLETED')}
                  >
                    <option value='' disabled>
                      Chọn theo chứng từ
                    </option>
                    <option value='ACTIVE'>Đang điều trị</option>
                    <option value='COMPLETED'>Đã kết thúc</option>
                  </select>
                </label>
              </>
            ) : (
              a && (
                <p>
                  {p.packages.find((x) => x.id === a.id)?.name} ·{' '}
                  {a.status === 'ACTIVE' ? 'Đang điều trị' : 'Đã kết thúc'}
                </p>
              )
            )}
          </div>
        )
      })}
      <details open={caution}>
        <summary>Chi tiết đối chiếu chính sách{caution ? ' · Cần rà soát' : ''}</summary>
        <p>
          {saved ? 'Trước và sau khi ghi' : 'Trước khi nhập và dự kiến theo tệp'}. Tổng lần hoàn tất không phải số lần
          trong chu kỳ hiện tại.
        </p>
        <div className={s.data}>
          <div>
            <small>Chuỗi cùng mã bệnh</small>
            <p>
              {g.consecutiveBefore} → {g.consecutiveAfter} lượt · Ngưỡng {p.policy.reviewAfter}
            </p>
          </div>
          {g.methods.map((a, i) => (
            <div key={i}>
              <small>{a.code} · Tổng lần hoàn tất</small>
              <p>
                {a.before} → {a.after} lần
              </p>
              {a.alternative && <small>Đổi gần nhất {stamp(a.alternative)}</small>}
            </div>
          ))}
        </div>
        <p>
          Kiểm theo chu kỳ {p.policy.uses} lần và {p.policy.days} ngày sau khi đổi. Đối chiếu lại điều kiện trước khi
          xếp.
        </p>
      </details>
      <h3>Buổi và người thực hiện</h3>
      {g.visits.map((v) => {
        const primary = v.primary || m.steps.find((x) => x.row === v.row)?.employeeId
        return (
          <div className={s.box} key={v.row}>
            <details>
              <summary>
                Buổi {v.ref} · {v.items.length} lần thực hiện · {v.people.length} nhân viên{' '}
                {v.duplicate ? '· Đã nhập' : ''}
              </summary>
              <p>
                Dòng {v.line} · {v.code} · Bản {v.version} {v.retired ? '· Đã ngừng' : ''} · Chứng từ {v.source}
              </p>
              {v.items.map((i) => (
                <p key={i.ref}>
                  {i.ref} · {i.method} · {stamp(i.start)} – {stamp(i.end)} · {i.outcome}
                </p>
              ))}
            </details>
            {edit && !v.primary && !v.duplicate ? (
              <label>
                Người chính buổi {v.ref}
                <SearchSelect
                  value={primary ?? ''}
                  onChange={(e) =>
                    update({
                      ...m,
                      steps: [...m.steps.filter((r) => r.row !== v.row), { row: v.row, employeeId: e.target.value }]
                    })
                  }
                >
                  <option value=''>Đối chiếu theo chứng từ</option>
                  {v.people.map((e) => (
                    <option key={e.code} value={e.id}>
                      {e.code}
                    </option>
                  ))}
                </SearchSelect>
              </label>
            ) : (
              <small>Người chính · {v.people.find((e) => e.id === primary)?.code ?? 'Chờ xác minh'}</small>
            )}
          </div>
        )
      })}
    </article>
  )
}
