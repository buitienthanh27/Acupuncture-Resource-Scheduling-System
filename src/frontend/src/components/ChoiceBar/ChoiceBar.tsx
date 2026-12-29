import s from './ChoiceBar.module.css'

export default function ChoiceBar<T extends string>({
  items,
  value,
  choose,
  busy,
  label,
  layout = 'queue'
}: {
  items: readonly { id: T; label: string; count?: number }[]
  value: T
  choose: (id: T) => void
  busy: boolean
  label: string
  layout?: 'queue' | 'status' | 'situation'
}) {
  return (
    <div className={s.group} data-layout={layout} role='group' aria-label={label}>
      {items.map(({ id, label: caption, count }) => (
        <button
          type='button'
          key={id}
          disabled={busy}
          aria-pressed={id === value}
          onClick={() => {
            if (id !== value) choose(id)
          }}
        >
          {caption}
          {count !== undefined && ' · ' + count}
        </button>
      ))}
    </div>
  )
}
