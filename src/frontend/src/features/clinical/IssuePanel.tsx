import SearchSelect from '../../components/SearchSelect'
import { useState } from 'react'
import { useConfirmation } from '../../hooks/useConfirmation'
import { Action } from './Workspace'
import { can, issueNames, label, time, type Board, type BoardVisit, type Control, type Issue } from './types'
import s from './Clinical.module.css'
import w from './Work.module.css'

export function IssuePanel({
  data,
  control,
  v,
  issue,
  patient
}: {
  data: Board
  control: Control
  v: BoardVisit
  issue: Issue
  patient: string
}) {
  const [recipientId, setRecipient] = useState(''),
    [reason, note] = useState('')
  const [failed, fail] = useState(false)
  const step = v.phases.find((x) => x.id === issue.stepId)
  const handoff = step?.status === 'IN_PROGRESS' && step.employee === issue.employee && can(data, 'HANDOFF')
  const stamp = { visitId: v.visitId, sessionVersion: v.sessionVersion }
  async function send(action: string, fields: Record<string, string>, notice: string) {
    fail(false)
    if (await control.send(data, { action, ...stamp, ...fields }, notice)) {
      setRecipient('')
      note('')
    } else fail(true)
  }
  const receiver = data.technicians.find((t) => t.id === recipientId && t.id !== step?.employee)
  const { ask, modal } = useConfirmation(
    control.busy,
    [v.visitId, v.sessionVersion, issue.id, data.configVersion, handoff, receiver?.id].join(':')
  )
  const requested = issue.category === 'HANDOFF'
  return (
    <section className={w.issue}>
      <strong>
        {issueNames[issue.category]} · {time(issue.at)}
      </strong>
      <small>
        {data.staff.find((p) => p.id === issue.employee)?.name ?? 'Cần đối chiếu nhân viên'} · {step?.method} ·{' '}
        {label[step?.kind ?? '']}
      </small>
      <p>{issue.reason}</p>
      {!issue.ackAt ? (
        <>
          <small>Nhận báo cáo giữ nguyên phân công và giường.</small>
          {can(data, 'ACK_ISSUE') && (
            <Action
              busy={control.busy}
              onClick={() => void send('ACK_ISSUE', { issueId: issue.id }, 'Đã nhận báo cáo.')}
            >
              Nhận xử lý
            </Action>
          )}
        </>
      ) : (
        <>
          <strong>Đã nhận lúc {time(issue.ackAt)}</strong>
          {step && step.employee !== issue.employee && (
            <p>Đã bàn giao cho {data.staff.find((p) => p.id === step.employee)?.name ?? 'Cần đối chiếu nhân viên'}</p>
          )}
          {handoff && step && (
            <details open={requested}>
              <summary>{requested ? 'Bàn giao theo yêu cầu' : 'Xử lý lượt điều trị'}</summary>
              <fieldset disabled={control.busy} className={s.fields}>
                <label>
                  Lý do xử lý
                  <textarea value={reason} maxLength={300} onChange={(e) => note(e.target.value)} />
                </label>
                <label>
                  Người nhận bàn giao
                  <SearchSelect value={recipientId} onChange={(e) => setRecipient(e.target.value)}>
                    <option value=''>Chọn nhân viên</option>
                    {data.technicians
                      .filter((t) => t.id !== step.employee)
                      .map((t) => (
                        <option key={t.id} value={t.id} data-search={t.code}>
                          {t.name}
                        </option>
                      ))}
                  </SearchSelect>
                </label>
                <button
                  disabled={!receiver || !reason.trim()}
                  onClick={() =>
                    ask({
                      title: 'Bàn giao công đoạn?',
                      message:
                        patient +
                        '. ' +
                        step.method +
                        ' · ' +
                        label[step.kind] +
                        ' sẽ chuyển sang ' +
                        receiver?.name +
                        '. Giữ nguyên giường và giờ bắt đầu.',
                      action: 'Bàn giao',
                      run: () =>
                        void send('HANDOFF', { recipientId, stepId: step.id, reason }, 'Đã bàn giao công đoạn.')
                    })
                  }
                >
                  Bàn giao công đoạn
                </button>
              </fieldset>
            </details>
          )}
        </>
      )}
      {failed && <p role='alert'>Chưa xác nhận được thay đổi. Kiểm tra phân công, lịch và quyền hiện tại.</p>}
      {modal}
    </section>
  )
}
