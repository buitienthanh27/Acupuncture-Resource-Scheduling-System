import { useRef, type RefObject, type SyntheticEvent } from 'react'

// Native modal backdrops target the dialog itself. A drag starting in content must never dismiss it.
export function useOutside(ref: RefObject<HTMLDialogElement | null>, dismiss: () => void) {
  const start = useRef(false)
  function outside(e: React.MouseEvent<HTMLDialogElement>) {
    const box = ref.current!.getBoundingClientRect()
    return (
      e.target === ref.current &&
      (e.clientX < box.left || e.clientX >= box.right || e.clientY < box.top || e.clientY >= box.bottom)
    )
  }
  return {
    onPointerDown: (e: React.PointerEvent<HTMLDialogElement>) => {
      start.current = e.isPrimary && e.button === 0 && outside(e)
    },
    onPointerCancel: () => {
      start.current = false
    },
    onClick: (e: React.MouseEvent<HTMLDialogElement>) => {
      const close = start.current && outside(e)
      start.current = false
      if (close) {
        e.stopPropagation()
        dismiss()
      }
    },
    onCancel: (e: SyntheticEvent) => {
      e.preventDefault()
      e.stopPropagation()
      dismiss()
    }
  }
}
