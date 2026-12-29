import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import s from './Confirmation.module.css'
import { useOutside } from '../hooks/useOutside'

export type Ask = (decision: Decision) => void
export type Decision = {
  title: string
  message: string
  details?: React.ReactNode
  compact?: boolean
  action: string
  run: () => void
  danger?: boolean
  cancel?: string
}

export function Confirmation({
  value,
  cancel,
  accept,
  blocked
}: {
  value: Decision
  cancel: () => void
  accept: () => void
  blocked: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const label = useId(),
    description = useId()
  const handlers = useOutside(ref, cancel)
  useEffect(() => {
    const modal = ref.current!
    const source = document.activeElement
    if (modal.showModal) modal.showModal()
    else modal.open = true
    modal.querySelector<HTMLButtonElement>('footer button')?.focus()
    return () => {
      modal.close?.()
      if (source instanceof HTMLElement && source.isConnected) source.focus({ preventScroll: true })
    }
  }, [])
  return createPortal(
    <dialog
      ref={ref}
      {...handlers}
      className={s.confirm}
      data-expanded={!!value.details && !value.compact}
      role='alertdialog'
      aria-labelledby={label}
      aria-describedby={description}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape') {
          e.preventDefault()
          cancel()
        }
        if (e.key === 'Tab') {
          const controls = ref.current!.querySelectorAll<HTMLElement>(
            'button:enabled,input:enabled,textarea:enabled,select:enabled,a[href]'
          )
          const first = controls[0],
            last = controls[controls.length - 1]
          if (first && last && document.activeElement === (e.shiftKey ? first : last)) {
            e.preventDefault()
            const destination = e.shiftKey ? last : first
            destination.focus()
          }
        }
      }}
    >
      <h2 id={label}>{value.title}</h2>
      <p id={description}>{value.message}</p>
      {value.details}
      <footer>
        <button type='button' onClick={cancel}>
          {value.cancel ?? 'Quay lại'}
        </button>
        <button type='button' className={value.danger ? s.danger : s.primary} disabled={blocked} onClick={accept}>
          {value.action}
        </button>
      </footer>
    </dialog>,
    document.body
  )
}

export function DeskModal({
  title,
  children,
  dismiss
}: {
  title: string
  children: React.ReactNode
  dismiss?: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null),
    label = useId()
  const outside = useOutside(ref, () => dismiss?.())
  useEffect(() => {
    const node = ref.current!,
      source = document.activeElement
    if (node.showModal) node.showModal()
    else node.open = true
    node.querySelector('button')?.focus()
    return () => {
      node.close?.()
      if (source instanceof HTMLElement && source.isConnected) source.focus()
    }
  }, [])
  return createPortal(
    <dialog ref={ref} {...outside} className={s.confirm} aria-labelledby={label}>
      <h2 id={label}>{title}</h2>
      {children}
    </dialog>,
    document.body
  )
}
