import LoadingSkeleton from '../../components/LoadingSkeleton'
import LocalDateField from '../../components/LocalDateField'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { EmptyState } from '../../shared/ui/Workspace'
import { ApiError } from '../resources/api'
import type { Session } from '../resources/resources'
import type { Job } from '../clinical/types'
import { deskRead, deskProblem, displayDay, localDay } from './web-desk'
import s from './WebDesk.module.css'

type Filter = 'ALL' | 'STARTED' | 'NOT_STARTED'
type Cursor = { day: string; courseId: string }
type Page = {
  asOf: string
  next: Cursor | null
  items: {
    courseId: string
    patientCode: string
    patientName: string
    kind: Exclude<Filter, 'ALL'>
    day: string
    days: number
  }[]
}
const filters: Record<Filter, string> = { ALL: 'Tất cả', STARTED: 'Đã bắt đầu', NOT_STARTED: 'Chưa bắt đầu' }

export function CourseTracking({
  user,
  now,
  revision,
  requestRevision
}: {
  user: Session
  now: number
  revision: Job[]
  requestRevision: number
}) {
  const defaults = useMemo(() => ({ from: localDay.format(now - 29 * 86_400_000), to: localDay.format(now) }), [now])
  const [expanded, expand] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  function collapse() {
    expand(false)
    trigger.current?.focus()
  }
  function preset(n: number) {
    const next = { from: localDay.format(now - (n - 1) * 86_400_000), to: localDay.format(now) }
    setDates(next)
    setRange(next)
    setInvalid(false)
    setCursors([])
    collapse()
  }
  const [dates, setDates] = useState(defaults)
  const [range, setRange] = useState(defaults)
  const [filter, setFilter] = useState<Filter>('ALL')
  const [cursors, setCursors] = useState<Cursor[]>([])
  const [attempt, retry] = useState(0)
  const [result, setResult] = useState<{ path: string; page?: Page; error?: string; forbidden?: true }>()
  const [invalid, setInvalid] = useState(false)
  const after = cursors.at(-1)
  const path =
    'patients/treatment-follow-up?' +
    new URLSearchParams({ ...range, filter, ...(after ? { afterDay: after.day, afterCourse: after.courseId } : {}) })
  const current = result?.path === path ? result : undefined

  useEffect(() => {
    const controller = new AbortController()
    void deskRead<Page>(user, path, controller.signal)
      .then((page) => {
        if (!controller.signal.aborted) setResult({ path, page })
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && [401, 403].includes(error.status)) {
          setResult({ path, forbidden: true })
          return
        }
        setResult({ path, error: deskProblem(error) })
      })
    return () => controller.abort()
  }, [user, path, revision, requestRevision, attempt])

  function apply(e: FormEvent) {
    e.preventDefault()
    if (dates.from > dates.to) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    setRange(dates)
    collapse()
    setCursors([])
  }
  const refreshing = !!result?.page && !current
  const page = result?.page
  const next = page?.next
  const pending = dates.from !== range.from || dates.to !== range.to
  const applied =
    range.from === range.to ? displayDay(range.from) : displayDay(range.from) + ' – ' + displayDay(range.to)
  if (current?.forbidden) return <EmptyState title='Vị trí hiện tại thiếu quyền theo dõi điều trị.' />
  return (
    <section aria-label='Theo dõi điều trị' className={s.tracking}>
      <div className={s.period}>
        <button
          ref={trigger}
          aria-label={'Khoảng theo dõi · ' + applied}
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          <span>Khoảng theo dõi</span> {applied} {expanded ? '▴' : '▾'}
        </button>
        <div>
          {[1, 7, 30].map((n) => (
            <button
              key={n}
              aria-pressed={range.to === defaults.to && range.from === localDay.format(now - (n - 1) * 86_400_000)}
              onClick={() => preset(n)}
            >
              {n === 1 ? 'Hôm nay' : n + ' ngày'}
            </button>
          ))}
        </div>
      </div>
      {expanded && (
        <form
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setDates(range)
              setInvalid(false)
              collapse()
            }
          }}
          className={s.searchBar + ' ' + s.trackingFilters}
          onSubmit={apply}
        >
          <label>
            Từ ngày
            <LocalDateField
              type='date'
              required
              value={dates.from}
              onValue={(value) => {
                setInvalid(false)
                setDates({ ...dates, from: value })
              }}
              aria-invalid={invalid}
            />
          </label>
          <label>
            Đến ngày
            <LocalDateField
              type='date'
              required
              value={dates.to}
              onValue={(value) => {
                setInvalid(false)
                setDates({ ...dates, to: value })
              }}
              aria-invalid={invalid}
            />
          </label>
          <button className={s.apply}>Áp dụng</button>
        </form>
      )}
      {invalid && (
        <p className={s.warning} role='alert'>
          Từ ngày phải trước hoặc bằng đến ngày.
        </p>
      )}
      <div className={s.filters} role='group' aria-label='Trạng thái điều trị'>
        {(Object.keys(filters) as Filter[]).map((key) => (
          <button
            key={key}
            aria-pressed={filter === key}
            onClick={() => {
              if (key !== filter) {
                setFilter(key)
                setCursors([])
              }
            }}
          >
            {filters[key]}
          </button>
        ))}
      </div>
      <div className={s.rangeInfo} role='status'>
        {refreshing ? (
          <strong>Đang cập nhật · Kết quả lần trước</strong>
        ) : (
          page && <span>{page.items.length} đợt trên trang</span>
        )}
        {pending && <strong>Chưa áp dụng ngày mới</strong>}
        {page && !refreshing && <span>Tính đến {displayDay(page.asOf)}</span>}
      </div>
      {current?.error ? (
        <div role='alert'>
          {current.error}{' '}
          <button
            onClick={() => {
              setResult(undefined)
              retry((n) => n + 1)
            }}
          >
            Tải lại
          </button>
        </div>
      ) : !page ? (
        <LoadingSkeleton label='Đang tải đợt mở…' />
      ) : page.items.length ? (
        <>
          <div className={s.followHead} aria-hidden='true'>
            <span>Bệnh nhân</span>
            <span>Mốc đối chiếu</span>
            <span>Tình trạng</span>
          </div>
          <ul inert={refreshing} aria-busy={refreshing} className={s.followList} aria-label='Danh sách đợt mở'>
            {page.items.map((item) => (
              <li key={item.courseId}>
                <div>
                  <strong>{item.patientName}</strong>
                  <small>{item.patientCode}</small>
                </div>
                <div>
                  <small>{item.kind === 'STARTED' ? 'Lần điều trị gần nhất' : 'Xác nhận chỉ định'}</small>
                  <time dateTime={item.day}>{displayDay(item.day)}</time>
                </div>
                <span data-kind={item.kind}>
                  <strong>{item.days} ngày</strong> {item.kind === 'STARTED' ? 'chưa điều trị lại' : 'chưa bắt đầu'}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState title='Không tìm thấy đợt mở theo bộ lọc.' />
      )}
      {(after || next) && (
        <nav className={s.pagination} aria-label='Trang theo dõi'>
          <button disabled={refreshing || !after || !page} onClick={() => setCursors(cursors.slice(0, -1))}>
            Trang trước
          </button>
          <button
            disabled={refreshing || !next}
            onClick={() => {
              if (next) setCursors([...cursors, next])
            }}
          >
            Trang sau
          </button>
        </nav>
      )}
    </section>
  )
}
