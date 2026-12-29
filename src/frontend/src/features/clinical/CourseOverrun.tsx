import { useState } from 'react'
import { useConfirmation } from '../../hooks/useConfirmation'
import type { Board, BoardVisit, Control } from './types'
import { Action } from './Workspace'
import s from './Clinical.module.css'

export function CourseOverrun({
  visit,
  data,
  control,
  caption
}: {
  visit: BoardVisit
  data: Board
  control: Control
  caption: string
}) {
  const [reason, setReason] = useState('')
  const { ask, modal } = useConfirmation(control.busy)
  const progress = visit.overrun
  if (!progress) return null
  const { completed, total, courseVersion, approved } = progress
  const next = completed + 1
  const summary = `Dự kiến ${next}/${total} buổi · Vượt ${next - total}`
  if (approved) return <p className={s.info}>{summary} · Đã xác nhận cho lượt này</p>
  return (
    <section className={s.reviewFields} aria-label='Vượt số buổi liệu trình'>
      <h3>{summary}</h3>
      {data.mayAckOverrun ? (
        <>
          <label>
            Căn cứ và lý do
            <textarea rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <Action
            busy={control.busy}
            disabled={!reason.trim()}
            onClick={() =>
              ask({
                title: 'Xác nhận vượt số buổi cho lượt này?',
                message: caption + ' · ' + summary + '. Tổng số buổi đã duyệt vẫn là ' + total + '.',
                action: 'Xác nhận vượt',
                run: () =>
                  void control.send(
                    data,
                    {
                      action: 'ACK_OVERRUN',
                      visitId: visit.visitId,
                      visitVersion: visit.version,
                      courseVersion,
                      completed,
                      total,
                      reason: reason.trim()
                    },
                    'Đã xác nhận vượt cho lượt này.'
                  )
              })
            }
          >
            Xác nhận vượt số buổi
          </Action>
        </>
      ) : (
        <p>Chờ người có quyền xác nhận vượt.</p>
      )}
      {modal}
    </section>
  )
}
