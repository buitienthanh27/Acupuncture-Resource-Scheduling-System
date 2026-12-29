import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../../features/resources/Art'
import s from './CopyField.module.css'

type Props = { label: string; value: string; disabled?: boolean; children?: (pending: boolean) => ReactNode }

// The beUI / Arc UI Copy Button interaction, with a selectable fallback for managed workstations.
// A copy has no business callback. Acknowledgement stays a separate, explicit action.
export default function CopyField(props: Props) {
  return <CopyValue key={props.value} {...props} />
}

function CopyValue({ label, value, disabled, children }: Props) {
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
  async function copy() {
    if (state === 'manual') return select()
    if (disabled || state === 'pending') return
    set('pending')
    try {
      await navigator.clipboard.writeText(value)
      set('copied')
    } catch {
      set('manual')
    }
  }
  const pending = state === 'pending'
  const caption = { ready: 'Sao chép', manual: 'Chọn lại', pending: 'Đang chép', copied: 'Đã chép' }[state]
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
          disabled={disabled || pending}
          aria-busy={pending}
          aria-label={caption + ' ' + label}
          data-copied={state === 'copied'}
          onClick={() => void copy()}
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
