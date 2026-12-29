import { useLayoutEffect, useRef } from 'react'

// Animate only the new surface. No old DOM, patient snapshots or delayed navigation.
export default function useSurfaceTransition<T extends HTMLElement>(
  index: number | string | undefined,
  mode: 'workspace' | 'tab' | 'filter'
) {
  const ref = useRef<T>(null)
  const last = useRef(index)
  useLayoutEffect(() => {
    const host = ref.current
    const previous = last.current
    if (!host || index === undefined || previous === index) return
    last.current = index
    const target =
      mode === 'workspace'
        ? host.querySelector<HTMLElement>(
            ':scope > main, :scope > [data-resource-actions] > :is(main,div), :scope > section'
          )
        : host
    if (!target?.animate || !window.matchMedia || document.hidden) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches) return
    const style = getComputedStyle(target)
    const token = mode === 'tab' ? '--motion-tab' : mode === 'filter' ? '--motion-fast' : '--motion-base'
    // The production CSS optimizer can serialize 200ms as .2s.
    const value = style.getPropertyValue(token).trim()
    const duration = Number.parseFloat(value) * (value.endsWith('ms') ? 1 : 1000)
    if (!duration) return
    const direction = typeof previous === 'number' && typeof index === 'number' && previous > index ? -1 : 1
    const offset = mode === 'tab' ? direction * Number.parseFloat(style.getPropertyValue('--motion-distance-tab')) : 0
    const animation = target.animate(
      [
        { opacity: mode === 'filter' ? 0.87 : 0.79, ...(offset ? { translate: offset + 'px 0' } : {}) },
        { opacity: 1, ...(offset ? { translate: '0px 0' } : {}) }
      ],
      { duration, easing: style.getPropertyValue('--ease-open').trim(), id: 'cf-' + mode }
    )
    const cancel = () => animation.cancel()
    reduced.addEventListener('change', cancel, { once: true })
    return () => {
      reduced.removeEventListener('change', cancel)
      cancel()
    }
  }, [index, mode])
  return ref
}
