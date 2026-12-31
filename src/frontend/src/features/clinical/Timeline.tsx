import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { time, type Board, type BoardVisit, type Bed, type Placement } from './types'
import { useClock } from '../../hooks/useClock'
import w from './Work.module.css'

type Segment = {
  live?: boolean
  late?: boolean
  actual?: boolean
  visit: string
  bed: string
  kind: string
  employee: string
  equipment: string | null
  start: number
  end: number
  proposed: boolean
  method: string
}
type Props = {
  data: Board
  beds: Bed[]
  all: BoardVisit[]
  plans: Placement[]
  caption: (id: string) => string
  axis: string
  select: (id: string) => void
  selection: string
}
const minute = 60000
// Keep a little more of the current bar in view beside the pinned resource column.
function timeAnchor(width: number) {
  const available = width - 110
  return Math.max(available / 2, Math.min(145, available - 30))
}
function Now({ stamp, start, end }: { stamp: number; start: number; end: number }) {
  const now = useClock(stamp, 10000)
  if (now < start || now > end) return null
  return (
    <i
      className={w.now}
      title={'Hiện tại ' + time(now)}
      style={{ left: (100 * (now - start)) / (end - start) + '%' }}
    />
  )
}

function tracks(items: Segment[]) {
  const rows: Segment[][] = []
  for (const item of items) {
    const lane = rows.find((l) => l[l.length - 1]!.end <= item.start)
    if (lane) lane.push(item)
    else rows.push([item])
  }
  return rows
}

export function Timeline({ data, beds, all, plans, caption, axis, select, selection }: Props) {
  const [focused, focus] = useState<{ group: string; key: string }>()
  const [overview, overviewMode] = useState(true)
  const now = useClock(data.now, 10000)
  const [scale, zoom] = useState(15)
  const grid = useRef<HTMLDivElement>(null)
  const center = useRef<number | null>(null)
  const { start, end } = data
  // New clock readings must not recenter a timeline the user has scrolled.
  const serverTime = useEffectEvent(() => data.now)
  useLayoutEffect(() => {
    const e = grid.current
    if (!e || !start || !end || end <= start) return
    const at = center.current ?? (serverTime() - start) / (end - start)
    e.scrollLeft = at * (e.scrollWidth - 110) - timeAnchor(e.clientWidth)
    center.current = null
    let width = e.clientWidth,
      range = e.scrollWidth
    const watcher = new ResizeObserver(() => {
      if (width === e.clientWidth) return
      const point = (e.scrollLeft + timeAnchor(width)) / Math.max(1, range - 110)
      width = e.clientWidth
      range = e.scrollWidth
      e.scrollLeft = point * (range - 110) - timeAnchor(width)
    })
    watcher.observe(e)
    // Leave partially obscured tick labels out of the pinned gutter, even during manual scrolling.
    const labels =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                const tick = entry.target as HTMLElement
                tick.style.visibility = entry.intersectionRatio < 0.99 ? 'hidden' : ''
              }
            },
            { root: e, rootMargin: '0px 0px 0px -110px', threshold: 0.99 }
          )
    e.querySelectorAll('[data-time-axis] small').forEach((label) => labels?.observe(label))
    return () => {
      labels?.disconnect()
      watcher.disconnect()
    }
  }, [scale, start, end])
  if (!start || !end || end <= start) return <p>Chưa có ca làm việc.</p>
  const visible = new Set(beds.map((b) => b.id))
  const parts: Segment[] = [
    ...all.flatMap((v) =>
      v.bed
        ? v.phases.map((p) => {
            const live = p.status === 'IN_PROGRESS' || p.status === 'PAUSED'
            return {
              ...p,
              bed: v.bed!,
              visit: v.visitId,
              proposed: false,
              live,
              actual: p.actualStart !== null,
              late: live && p.end <= now,
              end: live ? Math.max(now, p.end) : p.end
            }
          })
        : []
    ),
    ...plans.flatMap((v) =>
      v.parts.map((p) => ({
        ...p,
        bed: v.bed,
        visit: v.visit,
        method: all.find((x) => x.visitId === v.visit)?.itemNames[p.item] ?? '',
        proposed: true
      }))
    )
  ]
    .filter((p) => visible.has(p.bed) && p.start < end && p.end > start)
    .sort((a, b) => a.start - b.start)
  const groups =
    axis === 'staff' ? data.staff : axis === 'machine' ? data.machines : beds.map((b) => ({ id: b.id, name: b.code }))
  const lanes = new Map<string, Segment[]>()
  for (const part of parts) {
    const id = axis === 'staff' ? part.employee : axis === 'machine' ? part.equipment : part.bed
    if (!id) continue
    if (!lanes.has(id)) lanes.set(id, [])
    const rows = lanes.get(id)!
    const prior =
      overview &&
      rows.findLast(
        (x) => x.visit === part.visit && x.bed === part.bed && x.proposed === part.proposed && x.end >= part.start
      )
    if (prior) {
      prior.end = Math.max(prior.end, part.end)
      prior.live = !!(prior.live || part.live)
      prior.late = !!(prior.late || part.late)
      prior.actual = !!(prior.actual || part.actual)
      prior.method = [...new Set([...(prior.method ? prior.method.split(' + ') : []), part.method])].join(' + ')
    } else rows.push({ ...part })
  }
  const offset = (t: number) => Math.max(0, Math.min(100, (100 * (t - start)) / (end - start)))
  const ticks: number[] = []
  for (let t = start; t < end; t += scale * minute) ticks.push(t)
  const names: Record<string, string> = {
    DIRECT: 'Thực hiện',
    MACHINE_RUN: 'Chạy máy',
    SETUP_DIRECT: 'Thiết lập',
    CLOSEOUT: 'Thu máy',
    MOVE: 'Chuyển máy'
  }
  const compact: Record<string, string> = {
    DIRECT: 'TT',
    MACHINE_RUN: 'Máy',
    SETUP_DIRECT: 'Đặt',
    CLOSEOUT: 'Thu',
    MOVE: 'Di'
  }
  const keyOf = (p: Segment) => [p.visit, p.kind, p.start, p.proposed].join('/')
  const detail = focused && lanes.get(focused.group)?.find((p) => keyOf(p) === focused.key)
  function describe(p: Segment) {
    const state = p.proposed
      ? 'Đề xuất'
      : p.late
        ? 'Quá dự kiến · Chưa kết thúc'
        : p.live
          ? 'Đang thực hiện'
          : p.actual
            ? 'Có thực hiện'
            : 'Lịch đã phân'
    return [
      caption(p.visit),
      (overview ? '' : names[p.kind] + ' ') + p.method,
      state,
      time(p.start) + ' – ' + time(p.end)
    ].join(' · ')
  }
  return (
    <>
      <div className={w.legend}>
        <span>Đã phân</span>
        <span>Đề xuất</span>
        <span>Hiện tại</span>
        <button aria-pressed={!overview} onClick={() => overviewMode(!overview)}>
          {overview ? 'Xem công đoạn' : 'Tổng quan'}
        </button>
        <div>
          {[5, 15, 30].map((n) => (
            <button
              key={n}
              aria-pressed={scale === n}
              onClick={() => {
                const e = grid.current
                if (e && scale !== n)
                  center.current = (e.scrollLeft + timeAnchor(e.clientWidth)) / (e.scrollWidth - 110)
                zoom(n)
              }}
            >
              {n} phút
            </button>
          ))}
        </div>
      </div>
      {detail && <div className={w.timelineDetail}>{describe(detail)}</div>}
      <div className={w.schedule} role='region' aria-label='Lịch trong ca' ref={grid} tabIndex={0}>
        <div className={w.graph} style={{ minWidth: 110 + Math.max(1, (end - start) / (scale * minute)) * 80 }}>
          <div className={w.axis} data-time-axis>
            <b>{axis === 'bed' ? 'Giường' : axis === 'staff' ? 'Nhân viên' : 'Máy'}</b>
            <div>
              {ticks
                .filter((t) => end - t >= scale * minute * 0.65)
                .map((t) => (
                  <small key={t} style={{ left: offset(t) + '%' }}>
                    {time(t)}
                  </small>
                ))}
              <small style={{ right: 0 }}>{time(end)}</small>
            </div>
          </div>
          <div className={w.rules}>
            {ticks.map((t) => (
              <i key={t} style={{ left: offset(t) + '%' }} />
            ))}
            <Now stamp={data.now} start={start} end={end} />
          </div>
          {groups.map((g) => (
            <div className={w.resource} key={g.id}>
              <b>
                {g.name}
                {lanes
                  .get(g.id)
                  ?.filter((p) => p.live)
                  .map((p) => (
                    <small key={keyOf(p)} data-late={p.late}>
                      {p.late ? 'Quá giờ' : 'Đang làm'}
                      <br />
                      {caption(p.visit).split(' · ')[0]}
                    </small>
                  ))}
              </b>
              <div>
                {tracks(lanes.get(g.id) ?? []).map((lane, i) => (
                  <div className={w.lane} key={i}>
                    {lane.map((p) => {
                      const name = describe(p)
                      return (
                        <button
                          key={keyOf(p)}
                          aria-current={selection === p.visit}
                          data-plan={p.proposed}
                          aria-label={name}
                          title={name}
                          onFocus={() => focus({ group: g.id, key: keyOf(p) })}
                          onBlur={() => focus(undefined)}
                          data-live={p.live}
                          data-late={p.late}
                          style={{ left: offset(p.start) + '%', width: offset(p.end) - offset(p.start) + '%' }}
                          onClick={() => select(p.visit)}
                        >
                          <span>
                            {p.late ? 'Quá giờ · ' : p.live ? 'Đang làm · ' : ''}
                            {overview ? (
                              <>
                                {caption(p.visit).split(' · ')[0]}
                                <span className={w.method}> · {p.method}</span>
                              </>
                            ) : (
                              (p.kind === 'DIRECT' ? p.method : names[p.kind]) + ' · ' + caption(p.visit)
                            )}
                          </span>
                          <b>{p.late ? 'Quá giờ' : overview ? 'Lượt' : compact[p.kind]}</b>
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
