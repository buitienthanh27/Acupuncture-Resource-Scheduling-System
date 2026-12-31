import { memo } from 'react'
import { Equipment, Icon, Status, StatusBadge } from '../../features/resources/Art'
import { duration, useClock, useDeadline } from '../../hooks/useClock'
import { time, type Bed, type BoardVisit, type Placement } from '../../features/clinical/types'
import s from './DispatchBed.module.css'
import { treatmentEnd } from './treatmentEnd'

type Props = {
  bed: Bed
  visit: BoardVisit | undefined
  proposal: Placement | undefined
  future: boolean
  selected: boolean
  code: string | undefined
  patient: string | undefined
  methods: string | undefined
  staff: string
  employeeName: (id: string) => string
  server: number
  stage: string | null
  reminder: boolean
  showRoom: boolean
  machine: { code: string; admin: string } | undefined
  inspect: (visitId: string) => void
}

function PhaseTime({ server, end }: { server: number; end: number }) {
  const now = useClock(server)
  return <b data-due={end <= now}>{end <= now ? 'Quá ' + duration(now - end) : 'Còn ' + duration(end - now)}</b>
}

export default memo(DispatchBed)

function DispatchBed({
  bed,
  visit,
  proposal,
  future,
  selected,
  code,
  patient,
  methods,
  staff,
  employeeName,
  server,
  stage,
  reminder,
  showRoom,
  machine,
  inspect
}: Props) {
  const live = visit?.phases.filter((p) => p.status === 'IN_PROGRESS' || p.status === 'PAUSED') ?? []
  const incident = visit?.issues.some((i) => !i.ackAt)
  const running = live.filter((p) => p.status === 'IN_PROGRESS')
  const deadline = running.length ? Math.min(...running.map((p) => p.end)) : null
  const overdue = useDeadline(server, deadline)
  const due = reminder || overdue
  const attention = incident || due
  const reserved = visit?.state === 'ALLOCATED'
  const assigned = !!visit || !!proposal
  const locked = bed.admin !== 'ACTIVE' && !visit
  const tone = attention
    ? 'alert'
    : stage || bed.state === 'CLEANING'
      ? 'clean'
      : locked
        ? 'locked'
        : reserved || bed.transferUntil
          ? 'held'
          : proposal
            ? 'plan'
            : visit
              ? 'live'
              : 'empty'
  const planned = reserved && visit.phases.length ? visit.phases : null
  const from = proposal?.start ?? (planned ? Math.min(...planned.map((p) => p.plannedStart)) : null)
  const to = proposal ? treatmentEnd(proposal) : planned ? Math.max(...planned.map((p) => p.plannedEnd)) : null
  const off = machine && machine.admin !== 'ACTIVE'
  const equipment =
    bed.zone +
    ' · ' +
    (machine
      ? machine.code + (off ? (machine.admin === 'MAINTENANCE' ? ' · Bảo trì' : ' · Tạm ngừng') : '')
      : 'Không gắn máy')
  const art = <Equipment bed={{ kind: 'TREATMENT_BED', state: bed.state }} machine={!!machine} />
  const detail = [methods, staff].filter(Boolean).join(' · ')
  return (
    <button
      className={s.tile}
      aria-current={selected}
      disabled={!assigned}
      data-tone={tone}
      data-state={attention ? 'alert' : visit ? 'live' : proposal ? 'plan' : 'empty'}
      onClick={() => inspect(visit?.visitId ?? proposal?.visit ?? '')}
    >
      <span className={s.top}>
        {assigned && art}
        <strong>{bed.code}</strong>
        {attention ? (
          <StatusBadge state='ALERT'>
            <Icon name='alert' />
            {incident ? 'Báo cáo KTV' : 'Cần kiểm tra'}
          </StatusBadge>
        ) : visit?.transferState ? (
          <StatusBadge state='PLAN'>{visit.transferState === 'MOVING' ? 'Đang chuyển' : 'Đã giữ chỗ'}</StatusBadge>
        ) : visit?.awaitingPlan ? (
          <StatusBadge state='ALERT'>Cần phân lại</StatusBadge>
        ) : stage ? (
          <StatusBadge state='CLEANING'>
            <Icon name='clean' />
            {stage}
          </StatusBadge>
        ) : locked ? (
          <StatusBadge state='LOCKED'>
            <Icon name='lock' />
            Tạm ngừng
          </StatusBadge>
        ) : bed.transferUntil ? (
          <StatusBadge state='PLAN'>Giữ chuyển giường</StatusBadge>
        ) : proposal ? (
          <StatusBadge state='PLAN'>
            <Icon name='time' />
            {future ? 'Giường trống' : 'Đề xuất'}
          </StatusBadge>
        ) : off && bed.state === 'READY' ? (
          <StatusBadge state='ALERT'>
            <Icon name='alert' />
            Hạn chế
          </StatusBadge>
        ) : (
          <Status bed={bed} />
        )}
      </span>
      {!assigned ? (
        <span className={s.art}>
          {art}
          <small data-off={!!off}>
            {off && !locked && !bed.transferUntil && bed.state === 'READY' ? 'Giường trống · ' : ''}
            {equipment}
          </small>
        </span>
      ) : (
        <>
          <strong className={s.patient}>
            <span title={patient}>{patient}</span>
            <span>{code}</span>
          </strong>
          {stage && visit?.treatmentOutcome?.startsWith('INTERRUPTED') && <small>Đã dừng điều trị</small>}
          {!stage && !live.length && detail && (
            <small className={s.summary} title={detail}>
              {detail}
            </small>
          )}
          {from !== null && (
            <span className={s.times}>
              <time>
                {future ? 'Dự kiến ' : ''}
                {time(from)} – {time(to)}
              </time>
              {proposal && to !== null && proposal.release > to && (
                <time title='Dự kiến trả giường'>Trả giường ≈ {time(proposal.release)}</time>
              )}
              {reserved && <small>Chờ bắt đầu</small>}
            </span>
          )}
          {live.map((p) => (
            <span key={p.id} className={s.times}>
              <span title={p.method + ' · ' + employeeName(p.employee)}>
                {p.method}
                {showRoom || live.length > 1 ? ' · ' + employeeName(p.employee) : ''}
              </span>
              {p.status === 'PAUSED' ? <b>Đã dừng</b> : <PhaseTime server={server} end={p.end} />}
            </span>
          ))}
          {live.length === 1 && !showRoom && !off && (
            <small className={s.summary}>{employeeName(live[0]!.employee)}</small>
          )}
          {(showRoom || off) && (
            <small className={s.summary} data-off={!!off} title={equipment}>
              {equipment}
            </small>
          )}
        </>
      )}
    </button>
  )
}
