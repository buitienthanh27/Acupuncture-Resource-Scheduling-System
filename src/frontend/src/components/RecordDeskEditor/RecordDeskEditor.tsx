import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useState } from 'react'
import useRecordDesk from '../../hooks/useRecordDesk'
import { changeRecordDesk } from '../../apis/record-desk.api'
import { Drawer } from '../../features/dispatch/Workspace'
import type { SystemState } from '../../hooks/useSystem'
import AssignmentList from './AssignmentList'
import r from './RecordDeskEditor.module.css'
import s from '../../features/account/System.module.css'

type Editor = Pick<SystemState<unknown>, 'user' | 'busy' | 'uncertain' | 'run' | 'confirm' | 'feedback'>

export default function RecordDeskEditor({ ui, close }: { ui: Editor; close: () => void }) {
  const { desk, failed, retry } = useRecordDesk()
  const [selected, set] = useState<Record<string, string>>({})
  const [repair, stay] = useState(false)
  const toDoctor = repair ? !desk?.dedicated : desk?.dedicated
  const destination = toDoctor ? 'Bác sĩ kiêm nhiệm' : 'Phòng Hồ sơ'
  const disabled = ui.busy || ui.uncertain
  const missingJobs = desk?.pending.filter((job) => job.missing) ?? []
  const pending = repair ? missingJobs : (desk?.pending ?? [])
  const targets = repair ? desk?.current : desk?.targets
  const current = desk?.dedicated ? 'Phòng Hồ sơ' : 'Bác sĩ kiêm nhiệm'
  const byId = new Map(targets?.map((person) => [person.id, person.name]))
  const groups = new Map<string, string[]>()
  let missing = 0
  for (const job of pending) {
    const person = selected[job.id]
    if (!person || !byId.has(person)) {
      missing++
      continue
    }
    const codes = groups.get(person) ?? []
    codes.push(job.code)
    groups.set(person, codes)
  }
  function submit() {
    if (!desk || disabled || missing || (repair && !pending.length)) return
    ui.confirm.ask({
      title: pending.length ? 'Bàn giao ' + pending.length + ' công việc?' : 'Chuyển sang ' + destination + '?',
      message: repair
        ? 'Giữ nơi nhận hiện tại. Chỉ giao lại các việc thiếu người phụ trách.'
        : 'Chuyển từ ' + current + ' sang ' + destination + '.',
      details: (
        <div className={r.review}>
          {groups.size > 0 && <strong>Người nhận</strong>}
          {[...groups].map(([id, codes]) => (
            <details key={id}>
              <summary>
                {byId.get(id)} · {codes.length} việc
              </summary>
              <span>{codes.join(', ')}</span>
            </details>
          ))}
          <div>Lượt mới · {destination}</div>
          <small>Giữ nguyên trạng thái hồ sơ và ra viện.</small>
        </div>
      ),
      action: 'Xác nhận chuyển',
      run: () =>
        void ui.run(
          () => changeRecordDesk(ui.user.csrfToken, desk, selected, repair),
          repair ? 'Đã giao lại việc.' : 'Đã chuyển nơi nhận hồ sơ.',
          () => {
            close()
            window.dispatchEvent(new Event('clinicflow-settings'))
          }
        )
    })
  }
  return (
    <Drawer
      title='Nơi hoàn thiện hồ sơ'
      close={close}
      busy={ui.busy}
      feedback={ui.feedback}
      footer={
        desk && (
          <button className={s.primary} disabled={disabled || !!missing} onClick={submit}>
            {repair ? 'Giao lại' : 'Chuyển nơi nhận'}
          </button>
        )
      }
    >
      {failed ? (
        <>
          <p role='alert'>Chưa tải được việc chờ.</p>
          <button onClick={retry}>Thử lại</button>
        </>
      ) : !desk ? (
        <LoadingSkeleton variant='compact' label='Đang kiểm tra việc chờ…' />
      ) : (
        <div className={s.form}>
          {missingJobs.length > 0 && (
            <div className={s.between}>
              <div>
                <strong>{missingJobs.length} việc cần bàn giao lại</strong>
                <p>Người nhận hiện tại không còn đủ điều kiện.</p>
              </div>
              <button
                disabled={disabled}
                onClick={() => {
                  set({})
                  stay(!repair)
                }}
              >
                {repair ? 'Đổi nơi nhận' : 'Giao lại tại chỗ'}
              </button>
            </div>
          )}
          <div>
            {!repair && <p>Chuyển từ {desk.dedicated ? 'Phòng Hồ sơ' : 'Bác sĩ kiêm nhiệm'} sang</p>}
            <h3>{destination}</h3>
          </div>
          {!pending.length ? (
            <p>Không có việc cần bàn giao.</p>
          ) : (
            <>
              {!targets?.length ? (
                <p role='alert'>
                  Chưa có {toDoctor ? 'bác sĩ' : 'nhân viên Hồ sơ'} đủ quyền. Giữ nguyên nơi nhận hiện tại.
                </p>
              ) : (
                <>
                  <div role='status' className={r.draft} data-ready={!missing}>
                    {pending.length === missing ? (
                      <strong>{pending.length} việc chờ chọn người nhận</strong>
                    ) : (
                      <>
                        <strong>
                          Đã chọn người nhận mới cho {pending.length - missing}/{pending.length} việc
                        </strong>
                        <small>Chưa lưu</small>
                      </>
                    )}
                  </div>
                  <AssignmentList
                    key={destination + repair}
                    jobs={pending}
                    targets={targets}
                    disabled={disabled}
                    selected={selected}
                    set={set}
                  />
                </>
              )}
            </>
          )}
        </div>
      )}
    </Drawer>
  )
}
