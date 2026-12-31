import { memo, type ReactNode } from 'react'
import sprite from './equipment.svg'
import { usage, type Bed } from './resources'
import s from './Resources.module.css'

const paths = {
  down: 'M6 9l6 6 6-6',
  copy: 'M9 8h10q2 0 2 2v9q0 2-2 2H9q-2 0-2-2v-9q0-2 2-2ZM16 5V4q0-1-1-1H5q-2 0-2 2v10q0 1 1 1',
  settings:
    'M4 6h4m4 0h8M4 12h10m4 0h2M4 18h2m4 0h10M8 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  hidden: 'M3 3l18 18M9 5q7-2 13 7l-3 4M5 8l-3 4q6 9 13 7',
  person: 'M15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M3 21v-2a6 6 0 0 1 6-6h3q2 0 3 1m4 1v7m-3.5-3.5h7',
  chart: 'M3 3v18h18M8 16v-5m5 5V5m5 11V8',
  sim: 'M3 17l6-7 5 4 7-10m-6 0h6v6M3 21h18',
  users: 'M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 21v-2q0-4 5-4h4q5 0 5 4v2M16 4q6 3 0 8m2 3q4 1 4 6',
  audit: 'M7 4H5q-2 0-2 2v13q0 2 2 2h13q2 0 2-2V6q0-2-2-2h-2M8 2h7v5H8zM7 11h9m-9 5h6',
  expand: 'M3 4h18v16H3zM9 4v16m5-11 3 3-3 3',
  fold: 'M3 4h18v16H3zM9 4v16m8-11-3 3 3 3',
  reload: 'M3 12a9 9 0 1 1 3 7m-3-13v6h6',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
  plus: 'M5 12h14M12 5v14',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12l4 4 10-10',
  ready: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 12l3 3 5-6',
  work: 'M3 12h4l3-8 4 16 3-8h4',
  time: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  clean: 'M10 3Q9 11 2 12q7 1 8 9 1-8 8-9-7-1-8-9ZM19 2v6m-3-3h6M19 17v4m-2-2h4',
  fix: 'M21 6a6 6 0 0 1-7 8l-7 7a3 3 0 0 1-4-4l7-7a6 6 0 0 1 8-7l-4 4 3 3z',
  arrow: 'M4 12h16M14 6l6 6-6 6',
  swap: 'M3 7h17l-4-4M21 17H4l4 4',
  bed: 'M2 18h20M2 21V5M22 21v-8a3 3 0 0 0-3-3h-8v8M2 15h9M9 11a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  machine: 'M4 4h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM6 11h3l2-4 3 8 2-4h2M8 21h8',
  history: 'M3 11a9 9 0 1 1 1 5M3 5v6h6M12 7v5l3 2',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  alert: 'M10 4L2 18q-1 2 1.5 2H21q2 0 1-2L14 4q-2-3-4 0ZM12 9v4m0 3v.3',
  eye: 'M2 12q10-16 20 0-10 16-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  book: 'M6 3h13v18H6a3 3 0 0 1-2-3V6q0-3 2-3ZM5 17h14M9 8h6'
}

export const Icon = memo(function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      width='19'
      height='19'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
    >
      <path d={paths[name]} />
    </svg>
  )
})

const symbols = { READY: 'ready', RESERVED: 'time', CLEANING: 'clean', IN_TREATMENT: 'work' } as const
export function StatusBadge({ state, children }: { state: string; children: ReactNode }) {
  return (
    <span className={s.badge} data-state={state}>
      {children}
    </span>
  )
}

export function Status({ bed }: { bed: Pick<Bed, 'state'> }) {
  return (
    <StatusBadge state={bed.state}>
      <Icon name={symbols[bed.state]} />
      {usage[bed.state]}
    </StatusBadge>
  )
}

export function Equipment({
  bed,
  machine = false,
  portable = false
}: {
  bed?: Pick<Bed, 'kind' | 'state'>
  machine?: boolean
  portable?: boolean
}) {
  if (!bed)
    return (
      <svg aria-hidden='true' className={s.art} viewBox={portable ? '-12 -7 74 109' : '-3 -6 58 47'}>
        <use href={sprite + (portable ? '#cart' : '#unit')} />
      </svg>
    )
  if (bed.kind === 'EXAM_DESK') return <Icon name='book' />
  return (
    <svg aria-hidden='true' className={s.art} viewBox='3 -1 199 151'>
      {machine && <use href={sprite + '#cart'} x='138' y='6' />}
      <use href={sprite + '#cot' + (bed.state === 'READY' ? '' : symbols[bed.state])} />
    </svg>
  )
}
