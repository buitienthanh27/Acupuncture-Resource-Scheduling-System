import type { ReactNode } from 'react'
import { Icon } from '../resources/Art'
import type { Session } from '../resources/resources'
import type { Desk } from './desk'
import type { Controller } from './useDesk'
import b from '../resources/Resources.module.css'

export interface Props {
  ui: Controller
  data: Desk
  user: Session
}
export function Reason({ value, set }: { value: string; set(v: string): void }) {
  return (
    <label className={b.field}>
      Lý do xác nhận
      <textarea value={value} required maxLength={255} rows={2} onChange={(e) => set(e.target.value)} />
    </label>
  )
}
export function Commit({
  ui,
  disabled = false,
  children
}: {
  ui: Pick<Controller, 'busy' | 'blocked'>
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <button type='submit' className={b.primary} disabled={ui.busy || ui.blocked || disabled}>
      <Icon name='check' />
      {children}
    </button>
  )
}
