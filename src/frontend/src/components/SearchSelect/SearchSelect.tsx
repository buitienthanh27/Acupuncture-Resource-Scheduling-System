import { useId, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react'
import { createPortal } from 'react-dom'
import { useOutside } from '../../hooks/useOutside'
import { normalizeSearch } from '../../utils/search'
import s from './SearchSelect.module.css'

type Props = Omit<ComponentPropsWithoutRef<'select'>, 'multiple' | 'size'>

// Keep the form's select, constraints and change handler as the single source of truth.
export default function SearchSelect({ children, ...props }: Props) {
  const select = useRef<HTMLSelectElement>(null)
  const [missing, setMissing] = useState(false)
  // React falls back to the first enabled option if a controlled ID disappears.
  // Keep the draft untouched, but never display or submit a different entity.
  useLayoutEffect(() => {
    const field = select.current!
    const stale = props.value != null && props.value !== '' && field.value !== String(props.value)
    if (stale !== missing) setMissing(stale)
    if (stale || missing)
      field.setCustomValidity(stale ? 'Mục đã chọn không còn trong danh sách. Vui lòng chọn lại.' : '')
    if (stale && missing) field.selectedIndex = field.options.length - 1
  }, [props, missing, children])
  const [picker, open] = useState<{ field: HTMLSelectElement; query: string; keyboard: boolean }>()
  if (picker && props.disabled) open(undefined)
  function start(field: HTMLSelectElement, query = '', keyboard = false) {
    if (field.matches(':disabled')) return
    field.focus({ preventScroll: true })
    open({ field, query, keyboard })
  }
  return (
    <>
      <select
        {...props}
        ref={select}
        aria-invalid={missing || props['aria-invalid']}
        aria-haspopup='dialog'
        aria-expanded={!!picker}
        data-search-select=''
        onMouseDown={(e) => {
          if (e.button === 0) e.preventDefault()
        }}
        onClick={(e) => {
          e.preventDefault()
          start(e.currentTarget)
        }}
        onKeyDown={(e) => {
          if (e.ctrlKey || e.metaKey || e.nativeEvent.isComposing) return
          const show = ['ArrowDown', 'ArrowUp', 'Enter', ' ', 'F4'].includes(e.key)
          if (!show && (e.altKey || e.key.length !== 1)) return
          e.preventDefault()
          e.stopPropagation()
          start(e.currentTarget, show ? '' : e.key, true)
        }}
      >
        {children}
        {missing && (
          <option value='' disabled hidden>
            Cần chọn lại
          </option>
        )}
      </select>
      {picker && !props.disabled && <Picker {...picker} dismiss={() => open(undefined)} />}
    </>
  )
}

function Picker({
  field,
  query,
  keyboard,
  dismiss
}: {
  field: HTMLSelectElement
  query: string
  keyboard: boolean
  dismiss: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const list = useId()
  const outside = useOutside(dialog, dismiss)
  const [options] = useState(() =>
    Array.from(field.options)
      .filter((option) => !option.hidden)
      .map((option) => {
        const group = option.parentElement instanceof HTMLOptGroupElement ? option.parentElement.label : ''
        return {
          option,
          group,
          label: option.label,
          value: option.value,
          index: option.index,
          disabled: option.matches(':disabled'),
          key: normalizeSearch([group, option.label, option.dataset.search].join(' '))
        }
      })
  )
  const [text, search] = useState(query)
  const [cursor, move] = useState(query ? -1 : field.selectedIndex)
  const term = normalizeSearch(text)
  const matches = term ? options.filter((x) => x.key.includes(term)) : options
  const choices = matches.filter((x) => !x.disabled)
  const active = choices.find((x) => x.index === cursor) ?? choices[0]
  const label = Array.from(field.labels?.[0]?.childNodes ?? [])
    .filter(
      (n) => n.nodeType === Node.TEXT_NODE || (n instanceof HTMLElement && n.matches('span:not([role=alert]),strong'))
    )
    .map((n) => n.textContent)
    .join('')
    .trim()
  const title = field.getAttribute('aria-label') || label || 'Chọn mục'
  const close = useRef(dismiss)
  useLayoutEffect(() => {
    close.current = dismiss
  })
  useLayoutEffect(() => {
    const node = dialog.current!
    const position = () => {
      const rect = field.getBoundingClientRect()
      const width = Math.min(Math.max(rect.width, 330), innerWidth - 24)
      const below = innerHeight - rect.bottom - 16
      const above = rect.top - 16
      const up = below < 300 && above > below
      node.style.setProperty('--left', Math.max(12, Math.min(rect.left, innerWidth - width - 12)) + 'px')
      node.style.setProperty('--width', width + 'px')
      node.style.setProperty('--top', up ? 'auto' : rect.bottom + 4 + 'px')
      node.style.setProperty('--bottom', up ? innerHeight - rect.top + 4 + 'px' : 'auto')
      node.style.setProperty('--height', Math.max(150, Math.max(up ? above : below, 0)) + 'px')
    }
    position()
    if (node.showModal) node.showModal()
    else node.open = true
    if (keyboard || query || (innerWidth > 680 && !window.matchMedia?.('(pointer:coarse)').matches))
      input.current?.focus()
    else node.querySelector('button')?.focus({ preventScroll: true })
    window.addEventListener('resize', position)
    // Never carry a highlighted choice across a live permission or resource change.
    const observer = new MutationObserver(() => close.current())
    observer.observe(field, {
      attributes: true,
      attributeFilter: ['disabled', 'value', 'label'],
      childList: true,
      characterData: true,
      subtree: true
    })
    for (let parent = field.parentElement; parent; parent = parent.parentElement) {
      if (parent.tagName === 'FIELDSET') observer.observe(parent, { attributes: true, attributeFilter: ['disabled'] })
    }
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', position)
      node.close?.()
      if (field.isConnected) field.focus({ preventScroll: true })
    }
  }, [field, query, keyboard])
  useLayoutEffect(() => {
    if (active) document.getElementById(list + '-' + active.index)?.scrollIntoView?.({ block: 'nearest' })
  }, [active, list])
  function choose(item: typeof active) {
    if (!item || item.disabled) return
    const { option, index, label, value } = item
    dismiss()
    if (
      field.matches(':disabled') ||
      option.matches(':disabled') ||
      field.options[index] !== option ||
      option.value !== value ||
      option.label !== label ||
      field.selectedIndex === index
    )
      return
    field.selectedIndex = index
    field.dispatchEvent(new Event('change', { bubbles: true }))
  }
  return createPortal(
    <dialog
      ref={dialog}
      className={s.picker}
      aria-label={title}
      {...outside}
      data-no-dirty=''
      onChange={(e) => e.stopPropagation()}
      onInput={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.nativeEvent.isComposing) return
        if (e.key === 'Escape') {
          e.preventDefault()
          dismiss()
        }
        if (e.target !== input.current) return
        if (e.key === 'Enter') {
          e.preventDefault()
          choose(active)
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault()
          const index = active ? choices.indexOf(active) : -1
          move(choices[index + (e.key === 'ArrowDown' ? 1 : -1)]?.index ?? active?.index ?? -1)
        }
      }}
    >
      <div className={s.top}>
        <button type='button' aria-label='Đóng danh sách' onClick={dismiss}>
          ×
        </button>
        <strong>{title}</strong>
      </div>
      <input
        type='search'
        autoComplete='off'
        spellCheck={false}
        role='combobox'
        ref={input}
        aria-expanded='true'
        aria-autocomplete='list'
        aria-controls={list}
        aria-activedescendant={active ? list + '-' + active.index : undefined}
        aria-label='Tìm trong danh sách'
        placeholder='Tìm trong danh sách'
        value={text}
        onChange={(e) => {
          search(e.target.value)
          move(-1)
        }}
      />
      <div role='listbox' className={s.results} id={list} aria-label={title}>
        {matches.map((item) => (
          <div
            key={item.index}
            role='option'
            id={list + '-' + item.index}
            data-active={active === item}
            aria-selected={field.selectedIndex === item.index}
            aria-disabled={item.disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(item)}
          >
            <span>
              {item.group && <small>{item.group}</small>}
              {item.label}
            </span>
            {field.selectedIndex === item.index && <span aria-hidden='true'>✓</span>}
          </div>
        ))}
      </div>
      {!matches.length && <p role='status'>{options.length ? 'Không tìm thấy kết quả.' : 'Chưa có lựa chọn.'}</p>}
    </dialog>,
    document.body
  )
}
