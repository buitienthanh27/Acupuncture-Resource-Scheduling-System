import { BoardClock } from './BoardTime'
import { memo } from 'react'
import { Equipment, Icon } from '../resources/Art'
import type { Bed } from '../resources/resources'
import s from './Coordination.module.css'
import { symbols } from './stationView'

type CardProps = {
  code: string
  zone: string
  status: string
  tone: keyof typeof symbols
  name: string
  patientCode: string | undefined
  detail: string
  staff: string
  time: string
  countdown: number | null
  exam: boolean
  machine: boolean
  state: Bed['state']
  occupied: boolean
  highlight: boolean
  disabled: boolean
  id: string
  onOpen: (id: string) => void
}

// Keep the grid stable. Only update cards whose displayed values or controls changed.
export const BedCard = memo(function BedCard(p: CardProps) {
  return (
    <button
      type='button'
      className={s.card}
      data-bed={p.code}
      data-tone={p.tone}
      data-highlight={p.highlight}
      aria-disabled={p.disabled}
      onClick={p.disabled ? undefined : () => p.onOpen(p.id)}
      title={[p.code, p.zone, p.status, p.name, p.patientCode, p.detail, p.staff, p.time].filter(Boolean).join(' · ')}
    >
      <span className={s.line}>
        <strong>{p.code}</strong>
        {p.zone && <span className={s.zone}>{p.zone}</span>}
        <span className={s.state} key={p.status}>
          <Icon name={symbols[p.tone]} />
          {p.status}
        </span>
      </span>
      <span className={s.identity}>
        {!p.occupied && (
          <Equipment bed={{ kind: p.exam ? 'EXAM_DESK' : 'TREATMENT_BED', state: p.state }} machine={p.machine} />
        )}
        <span>
          <b>
            {p.name}
            {p.patientCode && (
              <>
                {' '}
                · <span className={s.code}>{p.patientCode}</span>
              </>
            )}
          </b>
          {p.detail && <span>{p.detail}</span>}
        </span>
      </span>
      {(p.staff || p.time || p.countdown != null) && (
        <span className={s.line}>
          <span>{p.staff}</span>
          {p.countdown != null ? <BoardClock until={p.countdown} /> : <strong>{p.time}</strong>}
        </span>
      )}
    </button>
  )
})
