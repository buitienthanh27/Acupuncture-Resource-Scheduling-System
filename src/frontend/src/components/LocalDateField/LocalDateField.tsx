import { useId, useState, type ComponentPropsWithoutRef } from 'react'
import s from './LocalDateField.module.css'

type Props = Pick<
  ComponentPropsWithoutRef<'input'>,
  | 'lang'
  | 'min'
  | 'max'
  | 'step'
  | 'required'
  | 'disabled'
  | 'readOnly'
  | 'onBlur'
  | 'aria-invalid'
  | 'aria-describedby'
> & {
  type: 'date' | 'datetime-local' | 'time'
  value: string
  onValue: (value: string) => void
}

// Wall-clock values must not be converted through the device time zone.
function display(value: string) {
  const [day, time] = value.split('T')
  return (day ?? '').split('-').reverse().join('/') + (time ? ' ' + time : '')
}

function parse(text: string, timed: boolean, seconds: boolean) {
  if (!text) return ''
  const local = /^(\d{2})\/(\d{2})\/(\d{4})(.*)$/.exec(text)
  const formatted = local ? local[3] + '-' + local[2] + '-' + local[1] + local[4]!.replace(' ', 'T') : text
  const pattern = timed
    ? seconds
      ? /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/
      : /^\d{4}-\d\d-\d\dT\d\d:\d\d$/
    : /^\d{4}-\d\d-\d\d$/
  if (!pattern.test(formatted)) return ''
  const probe = document.createElement('input')
  probe.type = timed ? 'datetime-local' : 'date'
  probe.value = formatted
  return probe.value ? formatted : ''
}

function formatDigits(raw: string) {
  return raw
    .replace(/^(\d{2})(?=\d)/, '$1/')
    .replace(/^(\d\d\/\d\d)(?=\d)/, '$1/')
    .replace(/^(\d\d\/\d\d\/\d{4})(?=\d)/, '$1 ')
    .replace(/( \d\d)(?=\d)/, '$1:')
    .replace(/(:\d\d)(?=\d)/, '$1:')
}

export default function LocalDateField({
  value,
  onValue,
  type,
  min,
  max,
  step,
  disabled,
  readOnly,
  onBlur,
  ...props
}: Props) {
  const [partial, set] = useState('')
  const [touched, touch] = useState(false)
  const error = useId()
  const timed = type === 'datetime-local'
  const seconds = step === '1'
  const hint = type === 'time' ? 'hh:mm' : 'dd/mm/yyyy' + (timed ? (seconds ? ' hh:mm:ss' : ' hh:mm') : '')
  const invalid = !disabled && !value && !!partial
  const formatError = type === 'time' ? 'Nhập giờ 00:00–23:59.' : 'Kiểm tra ngày, giờ theo mẫu ' + hint
  function change(raw: string) {
    if (type === 'time') {
      const text = raw.replace(/^(\d\d)(?=\d)/, '$1:')
      const valid = /^([01]\d|2[0-3]):[0-5]\d$/.test(text)
      set(valid ? '' : text)
      touch(false)
      onValue(valid ? text : '')
      return
    }
    const text = /^\d{4}-/.test(raw) ? raw : formatDigits(raw)
    const iso = parse(text, timed, seconds)
    set(iso ? '' : text)
    touch(false)
    onValue(iso)
  }
  return (
    <span className={s.field}>
      <input
        {...props}
        type='text'
        disabled={disabled}
        readOnly={readOnly}
        autoComplete='off'
        inputMode='numeric'
        placeholder={hint}
        value={value ? display(value) : disabled ? '' : partial}
        maxLength={hint.length}
        ref={(element) => {
          element?.setCustomValidity(invalid ? formatError : '')
        }}
        aria-invalid={(invalid && touched) || props['aria-invalid']}
        aria-describedby={invalid && touched ? error : props['aria-describedby']}
        onBlur={(event) => {
          touch(true)
          onBlur?.(event)
        }}
        onChange={(event) => change(event.target.value)}
      />
      <span className={s.calendar}>
        <svg aria-hidden='true' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.7'>
          {type === 'time' ? (
            <>
              <circle cx='12' cy='12' r='9' />
              <path d='M12 6v6l4 2' />
            </>
          ) : (
            <>
              <rect x='3' y='5' width='18' height='16' rx='3' />
              <path d='M3 10h18M8 2v6m8-6v6' />
            </>
          )}
        </svg>
        <input
          type={type}
          aria-label={type === 'time' ? 'Chọn giờ' : 'Chọn từ lịch'}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          readOnly={readOnly}
          value={value}
          onChange={(e) => change(e.target.value)}
          onClick={(e) => {
            if (readOnly || !e.currentTarget.showPicker) return
            try {
              e.currentTarget.showPicker()
              e.preventDefault()
            } catch {
              /* Keep the native calendar action where required. */
            }
          }}
        />
      </span>
      {invalid && touched && (
        <small id={error} role='alert'>
          Nhập đúng {hint}
        </small>
      )}
    </span>
  )
}
