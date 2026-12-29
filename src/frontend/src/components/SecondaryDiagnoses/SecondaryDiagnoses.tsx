import { useState } from 'react'
import SearchSelect from '../SearchSelect'
import s from './SecondaryDiagnoses.module.css'

type Code = { id: string; code: string; name: string }
type Props = {
  codes: readonly Code[]
  primaryId: string
  ids: readonly string[]
  suggested?: readonly string[]
  change: (ids: string[]) => void
}

export default function SecondaryDiagnoses({ codes, primaryId, ids, suggested = [], change }: Props) {
  const [expanded, expand] = useState(false)
  const choices = codes.filter((code) => code.id !== primaryId && !ids.includes(code.id))
  const hints = choices.filter((code) => suggested.includes(code.id))
  const option = (code: Code) => (
    <option key={code.id} value={code.id}>
      {code.code} · {code.name}
    </option>
  )
  return (
    <div className={s.codes}>
      {ids.length > 0 && (
        <>
          <span className={s.label}>Mã bệnh kèm</span>
          <ul aria-label='Mã bệnh kèm'>
            {ids.map((id) => {
              const code = codes.find((item) => item.id === id)
              return (
                <li key={id}>
                  <span>{code ? code.code + ' · ' + code.name : 'Mã kèm cần đối chiếu'}</span>
                  <button
                    type='button'
                    aria-label={'Bỏ mã kèm ' + (code?.code ?? 'cần đối chiếu')}
                    onClick={() => change(ids.filter((value) => value !== id))}
                  >
                    Bỏ
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
      {!expanded && choices.length > 0 ? (
        <button type='button' onClick={() => expand(true)}>
          Thêm mã kèm
        </button>
      ) : (
        expanded &&
        choices.length > 0 && (
          <label>
            {ids.length ? 'Thêm mã kèm' : 'Mã bệnh kèm'}
            <SearchSelect
              value=''
              onChange={(e) => {
                if (e.target.value) change([...ids, e.target.value])
              }}
            >
              <option value='' disabled>
                Chọn mã kèm
              </option>
              {hints.length > 0 && <optgroup label='Gợi ý từ mẫu'>{hints.map(option)}</optgroup>}
              {choices.filter((code) => !suggested.includes(code.id)).map(option)}
            </SearchSelect>
          </label>
        )
      )}
    </div>
  )
}
