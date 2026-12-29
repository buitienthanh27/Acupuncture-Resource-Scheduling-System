import type { ButtonHTMLAttributes } from 'react'
import s from './ToggleSwitch.module.css'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'role' | 'type' | 'children' | 'className'> & {
  'aria-label': string
  'aria-checked': boolean
}
export function ToggleSwitch(props: Props) {
  return (
    <button {...props} type='button' role='switch' className={s.switch}>
      <span aria-hidden='true' />
    </button>
  )
}
