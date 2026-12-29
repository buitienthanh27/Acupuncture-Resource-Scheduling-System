import { useEffect, useRef, useState, type RefObject, type SyntheticEvent } from 'react'
import { type Decision, Confirmation } from '../features/Confirmation'
import { useOutside } from './useOutside'

export function useConfirmation(busy = false, scope?: string, onInvalidated?: () => void) {
  const [pending, ask] = useState<Decision & { scope: string | undefined }>()
  // A decision captures its command. Never offer it for a different target or revision.
  const value = pending?.scope === scope ? pending : undefined
  useEffect(() => {
    if (pending && !value) {
      ask(undefined)
      onInvalidated?.()
    }
  }, [pending, value, onInvalidated])
  const submitted = useRef(false)
  function cancel() {
    if (!busy) ask(undefined)
  }
  function accept() {
    if (!value || busy || submitted.current) return
    submitted.current = true
    ask(undefined)
    value.run()
  }
  return {
    ask: (next: Decision) => {
      if (!busy && !value) {
        submitted.current = false
        ask({ ...next, scope })
      }
    },
    modal: value && <Confirmation value={value} blocked={busy} cancel={cancel} accept={accept} />
  }
}

export function useDrawer(
  ref: RefObject<HTMLDialogElement | null>,
  busy: boolean,
  close: () => void,
  restored = false
) {
  const [dirty, mark] = useState(restored)
  const { modal, ask } = useConfirmation(busy)
  function leave() {
    if (busy || modal) return
    if (!dirty) return close()
    ask({
      title: 'Bỏ thay đổi chưa lưu?',
      message: 'Những thông tin vừa nhập sẽ mất nếu bạn đóng cửa sổ này.',
      cancel: 'Tiếp tục nhập',
      action: 'Bỏ thay đổi',
      danger: true,
      run: close
    })
  }
  const handlers = useOutside(ref, leave)
  return {
    leave,
    dirty,
    mark,
    ask,
    modal,
    bind: {
      ...handlers,
      onChangeCapture: (e: SyntheticEvent) => {
        if (
          e.target instanceof HTMLElement &&
          e.target.closest('dialog') === ref.current &&
          !e.target.closest('[data-no-dirty]')
        )
          mark(true)
      },
      onClickCapture: (e: SyntheticEvent) => {
        if (e.target instanceof Element && e.target.closest('[data-edit]')) mark(true)
      }
    }
  }
}
