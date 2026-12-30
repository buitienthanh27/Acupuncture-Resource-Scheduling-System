import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../../features/resources/Art'
import s from './CopyField.module.css'

type Props = {
  label: string
  value: string
  disabled?: boolean
  children?: (pending: boolean) => ReactNode
  onReview?: ((manual: boolean) => void) | undefined
}

// The beUI / Arc UI Copy Button interaction, with a selectable fallback for managed workstations.
// A copy has no business callback. Acknowledgement stays a separate, explicit action.
export default function CopyField(props: Props) {
  return <CopyValue key={JSON.stringify([props.value, !!props.onReview])} {...props} />
}

function CopyValue({ label, value, disabled, children, onReview }: Props) {
  const [state, set] = useState<'ready' | 'pending' | 'manual' | 'copied'>('ready')
  const input = useRef<HTMLTextAreaElement>(null)
  function select() {
    input.current?.focus()
    input.current?.select()
  }
  useEffect(() => {
    if (state === 'manual') select()
    if (state === 'copied') {
      const timer = window.setTimeout(() => set('ready'), 2200)
      return () => window.clearTimeout(timer)
    }
  }, [state])
  async function copy(button: HTMLButtonElement) {
    if (state === 'manual') return select()
    if (disabled || state === 'pending') return
    if (onReview) button.focus({ preventScroll: true })
    set('pending')
    let manual = false
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      manual = true
    }
    if (!button.isConnected) return
    if (onReview) {
      set('ready')
      // Keep the action focused while copying. Ignore a late result after leaving this field.
      if (document.activeElement === button) onReview(manual)
    } else set(manual ? 'manual' : 'copied')
  }
  const pending = state === 'pending'
  const caption = {
    ready: onReview ? 'Chép và kiểm' : 'Sao chép',
    manual: 'Chọn lại',
    pending: 'Đang chép',
    copied: 'Đã chép'
  }[state]
  return (
    <>
      {state === 'manual' ? (
        <>
          <textarea
            ref={input}
            aria-label={'Chép thủ công ' + label}
            rows={2}
            readOnly
            value={value}
            onFocus={(e) => e.target.select()}
          />
          <small role='status'>Không thể tự chép. Dùng lệnh Sao chép trên phần đã chọn.</small>
        </>
      ) : (
        <p className={s.value}>{value}</p>
      )}
      <div className={s.actions}>
        <button
          type='button'
          disabled={disabled || (pending && !onReview)}
          aria-disabled={disabled || pending}
          aria-busy={pending}
          aria-label={caption + ' ' + label}
          data-copied={state === 'copied'}
          onClick={(event) => void copy(event.currentTarget)}
        >
          <span key={state === 'copied' ? 'done' : 'copy'} className={s.icon}>
            <Icon name={state === 'copied' ? 'check' : 'copy'} />
          </span>
          <span role='status'>{caption}</span>
        </button>
        {children?.(pending)}
      </div>
    </>
  )
}
