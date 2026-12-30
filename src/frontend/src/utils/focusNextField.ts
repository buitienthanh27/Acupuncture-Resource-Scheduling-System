import type { RefObject } from 'react'

// Move only after a deliberate choice. A select dialog restores its trigger on close.
export function desktopFocusAllowed() {
  return window.matchMedia?.('(pointer: fine) and (min-width: 701px)').matches ?? false
}

export default function focusNextField(field: RefObject<HTMLInputElement | HTMLTextAreaElement | null>) {
  if (!desktopFocusAllowed()) return
  const origin = document.activeElement
  requestAnimationFrame(() => {
    const next = field.current
    const active = document.activeElement
    if (!next || next.readOnly || next.matches(':disabled') || document.querySelector('dialog[open]')) return
    if (active !== document.body && active !== origin) return
    next.focus()
    if (next.type === 'number') next.select()
  })
}
