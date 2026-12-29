import type { KeyboardEvent } from 'react'

// Only mark controls that open a view. Never infer an action from the first button in a row.
export function navigateResults(event: KeyboardEvent<HTMLElement>, complete = true) {
  const { key, currentTarget: scope, target } = event
  if (
    event.defaultPrevented ||
    event.nativeEvent.isComposing ||
    event.nativeEvent.keyCode === 229 ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    !['ArrowDown', 'ArrowUp', 'Enter'].includes(key) ||
    !(target instanceof HTMLElement) ||
    !scope.contains(target)
  )
    return
  if (!target.matches('input[data-lookup],button[data-open-result]')) return
  const input = scope.querySelector<HTMLInputElement>('input[data-lookup]')
  if (!input || input.disabled || input.readOnly) return
  const fromInput = target === input
  if (!fromInput && (target instanceof HTMLInputElement || key === 'Enter')) return
  const results = Array.from(scope.querySelectorAll<HTMLButtonElement>('button[data-open-result]'))
  const [first] = results
  if (!first) return
  if (key === 'Enter') {
    if (event.repeat || !input.value.trim() || !complete || results.length !== 1 || first.disabled) return
    event.preventDefault()
    first.click()
    return
  }
  const buttons = results.filter((button) => !button.disabled)
  const index = buttons.findIndex((button) => button === target)
  if (!buttons.length || (!fromInput && index < 0)) return
  event.preventDefault()
  const next = fromInput ? (key === 'ArrowDown' ? 0 : buttons.length - 1) : index + (key === 'ArrowDown' ? 1 : -1)
  const destination = buttons[next] ?? input
  destination.focus()
}
