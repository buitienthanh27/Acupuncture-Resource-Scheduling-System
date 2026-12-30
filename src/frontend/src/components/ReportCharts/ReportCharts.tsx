import { useState, type ReactNode } from 'react'
import type { ActivitySeries, Breakdown } from '../../types/reportChart.type'
import s from './ReportCharts.module.css'

const local = (ms: number) => new Date(ms + 7 * 3600000).toISOString()
const date = (ms: number) => local(ms).slice(5, 10).split('-').reverse().join('/')
const time = (ms: number) => local(ms).slice(11, 16)
const n = (x: number) => x.toLocaleString('vi-VN')

function bucket(series: ActivitySeries, index: number) {
  const start = series.from + series.step * index
  const end = Math.min(start + series.step, series.to)
  const singleDay = local(series.from).slice(0, 10) === local(series.to - 1).slice(0, 10)
  const wholeDays = time(start) === '00:00' && time(end) === '00:00'
  const tick = singleDay ? time(start) : series.step < 86400000 ? date(start) + ' ' + time(start) : date(start)
  const stamp = (ms: number) => date(ms) + '/' + local(ms).slice(0, 4)
  const label = singleDay
    ? time(start) + ' – ' + (time(end) === '00:00' ? '24:00' : time(end))
    : wholeDays
      ? stamp(start) + (end - start > 86400000 ? ' – ' + stamp(end - 1) : '')
      : stamp(start) + ' ' + time(start) + ' – ' + (date(end) === date(start) ? '' : stamp(end) + ' ') + time(end)
  return { tick, label }
}

export function ActivityChart({
  series,
  title,
  unit,
  hint
}: {
  series: ActivitySeries
  title: string
  unit: string
  hint?: string | undefined
}) {
  const [hover, highlight] = useState<number>()
  const { counts } = series
  const peak = Math.max(0, ...counts)
  const selected = hover !== undefined && hover < counts.length ? hover : counts.indexOf(peak)
  const step = Math.max(1, Math.ceil(peak / 3))
  const max = step * Math.min(peak, 3)
  const note = peak ? bucket(series, selected).label + ' · ' + n(counts[selected]!) + ' ' + unit : ''
  const stride = Math.ceil(counts.length / (series.step < 86400000 && series.to - series.from > 86400000 ? 3 : 6))
  return (
    <section className={s.activity} aria-label={title}>
      <div className={s.heading}>
        <h3>{title}</h3>
        {peak > 0 && <span>{note}</span>}
      </div>
      {peak ? (
        <div className={s.plot}>
          <div className={s.axis} aria-hidden='true'>
            {Array.from({ length: max / step + 1 }, (_, i) => (
              <div key={i}>{n(max - i * step)}</div>
            ))}
          </div>
          <div
            className={s.columns}
            role='slider'
            tabIndex={0}
            aria-label={title}
            aria-valuemin={1}
            aria-valuemax={counts.length}
            aria-valuenow={selected + 1}
            aria-valuetext={note}
            onKeyDown={(e) => {
              const next = (
                {
                  ArrowLeft: selected - 1,
                  ArrowDown: selected - 1,
                  ArrowRight: selected + 1,
                  ArrowUp: selected + 1,
                  Home: 0,
                  End: counts.length - 1
                } as Record<string, number>
              )[e.key]
              if (next === undefined) return
              e.preventDefault()
              highlight(Math.min(counts.length - 1, Math.max(0, next)))
            }}
            onPointerMove={(e) => {
              if (e.pointerType !== 'mouse' && !e.buttons) return
              const rect = e.currentTarget.getBoundingClientRect()
              highlight(
                Math.min(
                  counts.length - 1,
                  Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * counts.length))
                )
              )
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse' && !e.currentTarget.matches(':focus-visible')) highlight(undefined)
            }}
            onBlur={() => highlight(undefined)}
          >
            {counts.map((count, index) => (
              <div key={index} data-selected={selected === index} onClick={() => highlight(index)}>
                <i style={{ height: (count / max) * 100 + '%' }} />
                {index % stride === 0 && <small>{bucket(series, index).tick}</small>}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className={s.empty}>Chưa có dữ liệu trong kỳ.</p>
      )}
      {hint && <p className={s.hint}>{hint}</p>}
    </section>
  )
}

export function Distribution({
  title,
  items,
  center,
  caption
}: {
  title: string
  items: Breakdown[]
  center: string
  caption: string
}) {
  const total = items.reduce((v, item) => v + item.count, 0)
  const tones = ['var(--cf-green)', '#5188be', '#d59836', '#8174b9', '#7f9593']
  const color = (i: number) => items[i]?.color ?? tones[i % tones.length]
  const slices = items.map(({ count }, i) => {
    const start = items.slice(0, i).reduce((v, item) => v + item.count, 0)
    const width = total ? (100 * count) / total : 0
    const gap = width < 100 ? Math.min(0.7, width * 0.14) : 0
    return (
      count > 0 && (
        <circle
          key={i}
          cx={54}
          cy={54}
          r={46}
          pathLength={100}
          fill='none'
          stroke={color(i)}
          strokeWidth={13}
          strokeDasharray={String(width - gap) + ' ' + String(100 - width + gap)}
          strokeDashoffset={(-100 * start) / total}
        />
      )
    )
  })
  return (
    <section className={s.distribution} aria-label={title}>
      <h3>{title}</h3>
      <div className={s.key}>
        <div className={s.donut}>
          <svg viewBox='0 0 108 108' aria-hidden='true'>
            {!total && <circle cx={54} cy={54} r={46} fill='none' stroke='var(--cf-rule)' strokeWidth={13} />}
            {slices}
          </svg>
          <div>
            <strong>{center}</strong>
            <small>{caption}</small>
          </div>
        </div>
        <dl>
          {items.map(({ label, count }, i) => (
            <div key={i}>
              <dt>
                <i style={{ background: color(i) }} />
                {label}
              </dt>
              <dd>{n(count)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

export function ReportFigures({ children }: { children: ReactNode }) {
  return <div className={s.figures}>{children}</div>
}
