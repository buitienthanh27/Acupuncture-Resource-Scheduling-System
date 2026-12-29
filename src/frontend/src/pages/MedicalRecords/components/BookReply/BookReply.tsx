import { useState } from 'react'
import { useConfirmation } from '../../../../hooks/useConfirmation'
import type { Control, Detail, Job } from '../../../../features/clinical/types'
import type { Assistance } from '../../../../types/order-draft.type'
import { Action } from '../../../../features/clinical/Workspace'
import BookFields from '../../../../components/BookFields'
import SearchSelect from '../../../../components/SearchSelect'
import s from '../../../../features/clinical/Clinical.module.css'

type Props = { data: Detail; job: Job; item: Assistance; control: Control; draft: (active: boolean) => void }
export default function BookReply({ data, job, item, control, draft }: Props) {
  const { entry, catalog } = item
  const [form, set] = useState({
    group: entry.primaryGroupId ?? '',
    diagnosis: entry.diagnosisId ?? '',
    source: entry.source ?? '',
    packageId: entry.packageId ?? '',
    ids: entry.procedures,
    total: String(entry.total ?? ''),
    seen: false,
    reason: '',
    unclear: false
  })
  const update = (patch: Partial<typeof form>) => {
    set((old) => ({ ...old, seen: false, ...patch }))
    draft(true)
  }
  const { ask, modal } = useConfirmation(control.busy, [job.version, data.visitVersion, data.configVersion].join(':'))
  const stale = item.configVersion !== data.configVersion
  const ready =
    !stale &&
    form.source.trim() &&
    form.seen &&
    form.diagnosis &&
    form.packageId &&
    form.ids.length &&
    Number.isSafeInteger(+form.total) &&
    +form.total > 0
  const locked = control.busy || item.version !== job.version || job.visitVersion !== data.visitVersion
  const ref = {
    visitId: data.visitId,
    visitVersion: data.visitVersion,
    examVersion: data.examVersion,
    draftVersion: item.version
  }
  function submit() {
    const action = form.unclear ? 'Trả bác sĩ xác minh' : 'Gửi bác sĩ'
    ask({
      title: action + '?',
      action,
      message: [
        job.patientCode,
        item.doctor,
        form.unclear
          ? form.reason
          : form.ids.map((id) => catalog.methods.find((m) => m.procedureId === id)?.name).join(' → ')
      ].join(' · '),
      run: () =>
        void control.send(
          data,
          form.unclear
            ? { ...ref, action: 'CLARIFY_DRAFT', reason: form.reason.trim() }
            : {
                ...ref,
                action: 'SUBMIT_DRAFT',
                originalSeen: true,
                entry: {
                  diagnosisId: form.diagnosis,
                  packageId: form.packageId,
                  procedures: form.ids,
                  total: +form.total,
                  source: form.source.trim(),
                  ...(form.group ? { primaryGroupId: form.group } : {})
                }
              },
          form.unclear ? 'Đã trả để làm rõ.' : 'Đã gửi nháp cho bác sĩ.'
        )
    })
  }
  return (
    <>
      <div className={s.body}>
        <div className={s.line}>
          <h3>Nháp theo sổ</h3>
          <small>{item.doctor}</small>
        </div>
        {stale && (
          <p role='alert' className={s.warning}>
            Danh mục đã đổi. Trả bác sĩ để đối chiếu.
          </p>
        )}
        {form.unclear ? (
          <div className={s.fields}>
            <label>
              Điểm cần làm rõ
              <textarea
                rows={3}
                maxLength={255}
                value={form.reason}
                onChange={(e) => update({ reason: e.target.value })}
              />
            </label>
          </div>
        ) : (
          <div className={s.form}>
            <div className={s.fields}>
              <label>
                Nhóm bệnh chính
                <SearchSelect value={form.group} onChange={(e) => update({ group: e.target.value })}>
                  <option value=''>Chưa ghi</option>
                  {catalog.primaryGroups.map((g) => (
                    <option value={g.id} key={g.id}>
                      {g.name}
                    </option>
                  ))}
                </SearchSelect>
              </label>
              <label>
                Mã bệnh
                <SearchSelect value={form.diagnosis} onChange={(e) => update({ diagnosis: e.target.value })}>
                  <option value=''>Chọn mã trên sổ</option>
                  {catalog.diagnoses.map((d) => (
                    <option value={d.id} key={d.id}>
                      {d.code} · {d.name}
                    </option>
                  ))}
                </SearchSelect>
              </label>
              <label>
                Căn cứ chỉ định
                <input maxLength={120} value={form.source} onChange={(e) => update({ source: e.target.value })} />
              </label>
            </div>
            <div className={s.fields}>
              <BookFields
                catalog={catalog}
                packageId={form.packageId}
                ids={form.ids}
                total={form.total}
                fixed={data.total != null}
                editing
                change={(packageId, ids, total) => update({ packageId, ids, total })}
              />
              <label className={s.reviewToggle}>
                <input type='checkbox' checked={form.seen} onChange={(e) => update({ seen: e.target.checked })} />
                Đã đối chiếu sổ ký đúng người và lượt
              </label>
            </div>
          </div>
        )}
      </div>
      <footer className={s.foot}>
        <button disabled={locked} onClick={() => update({ unclear: !form.unclear })}>
          {form.unclear ? 'Quay lại bản nháp' : 'Sổ chưa rõ'}
        </button>
        <Action busy={control.busy} disabled={locked || (form.unclear ? !form.reason.trim() : !ready)} onClick={submit}>
          {form.unclear ? 'Trả bác sĩ xác minh' : 'Gửi bác sĩ'}
        </Action>
      </footer>
      {modal}
    </>
  )
}
