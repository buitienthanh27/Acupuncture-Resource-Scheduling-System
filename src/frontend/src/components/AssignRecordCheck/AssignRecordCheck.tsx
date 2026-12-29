import { useState } from 'react'
import { useConfirmation } from '../../hooks/useConfirmation'
import { Action } from '../../features/clinical/Workspace'
import type { Control, Detail } from '../../features/clinical/types'
import { dateLabel } from '../CourseClosure'
import SearchSelect from '../SearchSelect'
import s from '../../features/clinical/Clinical.module.css'
import r from '../CourseRecord/CourseRecord.module.css'

type Props = { data: Detail; patient: string; control: Control; draft: (changed: boolean) => void; saved: () => void }

export default function AssignRecordCheck({ data, patient, control, draft, saved }: Props) {
  const { visitId, visitVersion, courseId, courseVersion, checkDay, recipients } = data
  const [recipient, choose] = useState('')
  const { busy, send } = control
  const { ask, modal } = useConfirmation(busy, [visitId, visitVersion, courseVersion].join(':'))
  const target = recipients?.find((person) => person.id === recipient)
  if (!data.canAssignRecordCheck || !checkDay)
    return (
      <p className={s.empty} role='status'>
        Lượt đã thay đổi. Hãy tra lại.
      </p>
    )
  const date = dateLabel(checkDay)
  function confirm() {
    if (!target) return
    ask({
      title: 'Giao kiểm giữa đợt?',
      message: patient + ' · ' + date + '. Giao cho ' + target.name + '. Đợt điều trị vẫn mở.',
      action: 'Xác nhận giao',
      run: () =>
        void send(
          data,
          { action: 'ASSIGN_RECORD_CHECK', visitId, visitVersion, courseId, courseVersion, recordRecipient: target.id },
          'Đã giao kiểm hồ sơ.'
        ).then((ok) => {
          if (ok) saved()
        })
    })
  }
  return (
    <>
      <div className={s.body}>
        <div className={r.content}>
          <div className={s.strip}>
            <strong>Kiểm giữa đợt · {date}</strong>
            <span>
              {data.completed}
              {data.total != null ? ' / ' + data.total : ''} buổi
            </span>
          </div>
          <label>
            Người kiểm hồ sơ
            <SearchSelect
              value={recipient}
              disabled={busy}
              onChange={(e) => {
                choose(e.target.value)
                draft(!!e.target.value)
              }}
            >
              <option value=''>Chọn người kiểm</option>
              {recipients?.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </SearchSelect>
          </label>
          {!recipients?.length && <p role='status'>Chưa có người đủ quyền nhận hồ sơ.</p>}
        </div>
      </div>
      <footer className={s.foot}>
        <Action busy={busy} disabled={!target} onClick={confirm}>
          Giao kiểm hồ sơ
        </Action>
      </footer>
      {modal}
    </>
  )
}
