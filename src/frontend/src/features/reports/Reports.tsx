import { useFeatures } from '../../hooks/useFeatures'
import ServiceValues from '../../pages/ServiceValues'
import { canManage } from '../resources/resources'
import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate, useOutletContext, useSearchParams } from 'react-router'
import { DeskModal } from '../Confirmation'
import { useNotify } from '../../hooks/useNotify'
import { DeskPage } from '../resources/DeskLayout'
import { request } from '../resources/api'
import { useReportWriter } from './download'
import type { Session } from '../resources/resources'
import s from '../account/Desk.module.css'
import { Daily, Overruns, type Filter } from './Tables'
import { day, time } from './reportTime'

import { Kpis, type KpiFilter } from './Kpis'
import { Discharges } from './Discharges'
import type { DischargeFilter } from '../../types/discharge.type'

type Tab = 'services' | 'daily' | 'pending' | 'overruns' | 'kpis' | 'discharges'
type Pending = { items: { date: string; at: number }[] }
declare global {
  interface Window {
    clinicReports?: { save(filter: Filter | KpiFilter): Promise<string>; cancel(): void }
  }
}
const messages: Record<string, string> = {
  download: 'Đã gửi tệp tới trình duyệt. Kiểm tra mục Tải xuống. Nhắc xuất đủ ngày vẫn được giữ.',
  saved: 'Đã lưu đủ ngày. Đang đối chiếu lại danh sách nhắc.',
  filtered: 'Đã lưu theo bộ lọc. Nhắc xuất đủ ngày vẫn được giữ.',
  cancelled: 'Đã hủy yêu cầu lưu. Kiểm tra thư mục nếu quá trình ghi đã bắt đầu.',
  exists: 'Tên tệp đã tồn tại. Hãy chọn tên khác để giữ nguyên bản cũ.',
  denied: 'Không thể lưu ở phiên hoặc vị trí này. Kiểm tra quyền và chọn tệp .xlsx.',
  stale: 'Đã có đính chính. Tải lại dữ liệu và tạo bản mới với tên khác.',
  busy: 'Đang xử lý một yêu cầu lưu khác.',
  limit: 'Vượt giới hạn xuất. Mở ngày để lọc dữ liệu hoặc liên hệ quản trị khi cần xuất đủ.',
  failed: 'Chưa xác nhận được tệp đã lưu. Kiểm tra dung lượng, thư mục và danh sách nhắc trước khi thử lại.'
}
function Save({
  filter,
  close,
  done
}: {
  filter: Filter | DischargeFilter
  close(): void
  done(result: string): void
}) {
  const [busy, set] = useState(false)
  const running = useRef(false)
  const main = useReportWriter()
  useEffect(
    () => () => {
      if (running.current) main?.cancel()
    },
    [main]
  )
  async function save() {
    if (!main || running.current) return
    running.current = true
    set(true)
    let result = 'failed'
    try {
      result = await main.save(filter)
    } catch {
      /* the host could not confirm this request */
    }
    running.current = false
    done(result)
  }
  return (
    <DeskModal title='Lưu tệp Excel' {...(busy ? {} : { dismiss: close })}>
      <div className={s.once}>
        {'status' in filter ? (
          <>
            <p>
              {day(filter.from)} – {day(filter.to)} ·{' '}
              {filter.status === 'ALL' ? 'Tất cả' : filter.status === 'WAITING' ? 'Chờ ra viện' : 'Đã ra viện'}
            </p>
            <strong>
              ClinicFlow-Discharges-{filter.from}-{filter.to}.xlsx
            </strong>
          </>
        ) : (
          <>
            <p>
              {filter.employeeId || filter.procedureId
                ? 'Theo bộ lọc · không gỡ nhắc xuất đủ ngày'
                : 'Toàn ngày · gồm cả ngày trống chỉ có tiêu đề'}{' '}
              · {day(filter.date)}
            </p>
            <strong>ClinicFlow-Daily-{filter.date}.xlsx</strong>
          </>
        )}
        {!main ? (
          <p role='alert'>Mở ClinicFlow Desktop để chọn nơi lưu trên máy.</p>
        ) : (
          <p role='status'>
            {import.meta.env.MODE === 'web'
              ? busy
                ? 'Đang tạo tệp…'
                : 'Tệp sẽ tải qua trình duyệt.'
              : busy
                ? 'Đang chờ chọn vị trí hoặc ghi tệp…'
                : 'Dữ liệu được đọc lại khi tạo tệp. Chọn tên mới nếu đã có tệp cũ.'}
          </p>
        )}
        <div className={s.actions}>
          <button onClick={() => (busy ? main?.cancel() : close())}>{busy ? 'Hủy yêu cầu' : 'Đóng'}</button>
          {main && (
            <button disabled={busy} onClick={() => void save()}>
              {import.meta.env.MODE === 'web' ? 'Tải Excel' : 'Chọn nơi lưu'}
            </button>
          )}
        </div>
      </div>
    </DeskModal>
  )
}

export function Reports({ tab }: { tab: Tab }) {
  const user = useOutletContext<Session>()
  const notify = useNotify()
  const [params] = useSearchParams()
  const features = useFeatures()
  const [revision, reload] = useState(0)
  const [pending, set] = useState<Pending>()
  const [failed, fail] = useState(false)
  const [filter, choose] = useState<Filter | DischargeFilter>()
  const [result, show] = useState('')
  const [previousTab, setTab] = useState(tab)
  const navigate = useNavigate()
  const tabs: Record<Tab, string> = {
    kpis: 'KPI vận hành',
    services: 'Giá trị dịch vụ',
    daily: 'Báo cáo ngày',
    discharges: 'Bệnh nhân ra viện',
    pending: 'Ngày cần xuất lại' + (pending?.items.length ? ' · ' + pending.items.length : ''),
    overruns: 'Liệu trình vượt số buổi'
  }
  const links = Object.entries(tabs).filter(
    ([id]) =>
      (id !== 'services' || (canManage(user) && features.services !== false && import.meta.env.MODE === 'web')) &&
      (id !== 'discharges' || import.meta.env.MODE === 'web')
  )
  if (previousTab !== tab) {
    setTab(tab)
    choose(undefined)
    show('')
  }
  function refresh() {
    reload((n) => n + 1)
  }
  useEffect(() => {
    const controller = new AbortController()
    set(undefined)
    fail(false)
    void request<Pending>('reports/daily-executions/pending', {
      headers: { 'X-ClinicFlow-Viewer': user.id },
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
    })
      .then((data) => {
        if (!controller.signal.aborted) set(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
    return () => {
      controller.abort()
    }
  }, [revision, user.id])
  const ok = ['download', 'saved', 'filtered', 'cancelled'].includes(result)
  return (
    <DeskPage
      section='daily'
      user={user}
      readOnly={false}
      busy={!!filter}
      refresh={() => {
        show('')
        refresh()
      }}
    >
      <main className={s.page} data-system={tab !== 'kpis'} data-report={tab}>
        <nav className={s.links} aria-label='Báo cáo tại quầy'>
          {links.map(([id, label]) => (
            <NavLink key={id} to={'/reports/' + id}>
              {label}
            </NavLink>
          ))}
          <select aria-label='Loại báo cáo' value={tab} onChange={(e) => void navigate('/reports/' + e.target.value)}>
            {links.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </nav>
        {result && (
          <div className={ok ? s.summary : s.alert} role={ok ? 'status' : 'alert'}>
            {result === 'saved' && pending
              ? 'Đã lưu đủ ngày. Danh sách nhắc đã cập nhật.'
              : (messages[result] ?? messages.failed)}
          </div>
        )}
        {failed && (
          <p role='alert' className={s.alert}>
            Chưa tải được danh sách ngày cần xuất lại. Hãy tải lại để kiểm tra.
          </p>
        )}
        {tab === 'services' ? (
          !canManage(user) || features.services === false ? (
            <p role='alert'>Chức năng đang tắt hoặc tài khoản không có quyền xem giá trị.</p>
          ) : features.services === undefined ? (
            features.failed ? (
              <p role='alert'>Chưa tải được cấu hình.</p>
            ) : (
              <LoadingSkeleton variant='compact' label='Đang kiểm tra quyền…' />
            )
          ) : (
            <ServiceValues key={user.id + revision + String(features.allocation)} user={user} />
          )
        ) : tab === 'kpis' ? (
          <Kpis revision={revision} reload={refresh} />
        ) : tab === 'daily' ? (
          <Daily revision={revision} initial={params.get('date')} save={choose} />
        ) : tab === 'discharges' ? (
          <Discharges revision={revision} save={choose} />
        ) : tab === 'overruns' ? (
          <Overruns revision={revision} />
        ) : (
          <>
            <header>
              <div>
                <h1>Ngày cần xuất lại</h1>
                {!!pending?.items.length && (
                  <small>Đã đính chính dữ liệu. Xuất đủ {pending.items.length} ngày bên dưới, kể cả ngày trống.</small>
                )}
              </div>
            </header>
            <div className={s.table}>
              {pending?.items.length ? (
                <table>
                  <thead>
                    <tr>
                      <th>Ngày báo cáo</th>
                      <th>Đính chính gần nhất</th>
                      <th>Đối chiếu</th>
                      <th>Lưu Excel</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pending.items.map((item) => (
                      <tr key={item.date}>
                        <td>
                          <strong id={'report-' + item.date}>{day(item.date)}</strong>
                        </td>
                        <td data-field='Đính chính'>{time(item.at)}</td>
                        <td>
                          <Link to={'/reports/daily?date=' + item.date} aria-describedby={'report-' + item.date}>
                            Xem ngày
                          </Link>
                        </td>
                        <td>
                          <button aria-describedby={'report-' + item.date} onClick={() => choose({ date: item.date })}>
                            Xuất đủ ngày
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : pending ? (
                <p>
                  Không còn ngày cần xuất lại. <Link to='/reports/daily'>Về báo cáo ngày</Link>
                </p>
              ) : (
                !failed && <LoadingSkeleton variant='compact' label='Đang đối chiếu các ngày…' />
              )}
            </div>
          </>
        )}
      </main>
      {filter && (
        <Save
          filter={filter}
          close={() => choose(undefined)}
          done={(status) => {
            choose(undefined)
            if (status === 'download' && 'status' in filter) {
              show('')
              notify('Đã gửi tệp ra viện tới trình duyệt.')
            } else show(status)
            refresh()
          }}
        />
      )}
    </DeskPage>
  )
}
