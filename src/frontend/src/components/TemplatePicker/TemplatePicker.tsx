import SearchSelect from '../SearchSelect'
import s from './TemplatePicker.module.css'

type Props = {
  choices: readonly { id: string; group: string; version: number; description: string }[]
  choose: (id: string) => void
}

export default function TemplatePicker({ choices, choose }: Props) {
  if (!choices.length) return null
  const title = 'Chọn nhóm và áp dụng mẫu'
  if (choices.length > 2)
    return (
      <label>
        {title}
        <SearchSelect value='' onChange={(e) => choose(e.target.value)}>
          <option value=''>Tìm nhóm và mẫu…</option>
          {choices.map((c) => (
            <option key={c.id} value={c.id}>
              {c.group} · v{c.version} · {c.description}
            </option>
          ))}
        </SearchSelect>
      </label>
    )
  return (
    <div role='group' aria-label={title} className={s.picker}>
      <span>{title}</span>
      <div>
        {choices.map((c) => (
          <button type='button' key={c.id} onClick={() => choose(c.id)}>
            <strong>
              {c.group} · v{c.version}
            </strong>
            <small>{c.description}</small>
          </button>
        ))}
      </div>
    </div>
  )
}
