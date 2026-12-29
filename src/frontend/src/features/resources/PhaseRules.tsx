import SearchSelect from '../../components/SearchSelect'
import { EmptyState } from '../../shared/ui/Workspace'
import { Icon } from './Art'
import { useState } from 'react'
import { access } from './administration'
import { writeIntent } from './api'
import type { ConditionCatalog, Group } from './Conditions'
import { format } from './format'
import { Panel } from './Panel'
import { sameVersion, type Controls } from './useAdministration'
import s from './Resources.module.css'
import c from './Conditions.module.css'

export interface PhaseRule {
  id: string
  groupId: string
  machineVersionId: string
  directVersionId: string
  allowSameEmployee: boolean
  version: number
  approvedAt: string
  endedAt: string | null
}
type Props = { data: ConditionCatalog; ui: Controls; group: Group; remember(code: string): void }
type Edit = { row?: PhaseRule; retire?: boolean }

function title(data: ConditionCatalog, id: string) {
  const row = data.procedures.find((p) => p.id === id)
  return row ? row.data.name + ' · v' + row.version : 'Bản cũ'
}

function RuleEditor({ data, ui, group, remember, edit, close }: Props & { edit: Edit; close(): void }) {
  const [source] = useState(data)
  const { row, retire } = edit
  const [machine, setMachine] = useState(row?.machineVersionId ?? '')
  const [direct, setDirect] = useState(row?.directVersionId ?? '')
  const [same, allow] = useState(row?.allowSameEmployee ?? false)
  const active = source.procedures.filter((r) => r.status === 'ACTIVE')
  const machines = active.filter(
    (r) => r.data.steps.map((x) => x.stepKind).join(',') === 'SETUP_DIRECT,MACHINE_RUN,CLOSEOUT'
  )
  const hands = active.filter((r) => r.data.steps.length === 1 && r.data.steps[0]?.stepKind === 'DIRECT')
  const one = machines.find((r) => r.id === machine),
    two = hands.find((r) => r.id === direct)
  const duplicate =
    !row &&
    source.rules.some(
      (r) => r.groupId === group.id && !r.endedAt && r.machineVersionId === machine && r.directVersionId === direct
    )
  const stale = !sameVersion(source, data)
  const action = retire ? 'Ngừng áp dụng' : row ? 'Duyệt phiên bản mới' : 'Duyệt cặp'
  const matches = ([a, b]: [string, string]) => a === one?.procedureId && b === two?.procedureId
  const linked =
    one &&
    two &&
    source.policy?.data.concurrentPairs.some(matches) &&
    source.packages.some((p) => p.data.concurrentPairs.some(matches))
  const policy = source.policy?.data
  const windowMinutes = one?.data.steps[1]?.durationMinutes
  const directMinutes = two && policy ? two.data.totalMinutes + Math.max(policy.between, policy.transition) : undefined
  function commit(reason: string) {
    remember(group.code)
    const change =
      retire && row
        ? { kind: 'retirePair', id: row.id }
        : {
            kind: 'approvePair',
            groupId: group.id,
            machineVersionId: machine,
            directVersionId: direct,
            allowSameEmployee: same,
            previousId: row?.id ?? null
          }
    ui.submit(writeIntent(source, 'POST', 'catalog/conditions', change, reason))
  }
  return (
    <Panel
      ui={ui}
      title={retire ? 'Ngừng chồng pha' : row ? 'Sửa cặp chồng pha' : 'Thêm cặp chồng pha'}
      subtitle={group.name + ' · Chỉ khi là nhóm bệnh chính'}
      close={close}
      action={action}
      danger={!!retire}
      invalid={stale || (!retire && (!one || !two || duplicate || same === row?.allowSameEmployee))}
      commit={commit}
    >
      {stale && <p role='alert'>Danh mục đã thay đổi. Mở lại để đối chiếu.</p>}
      {row ? (
        <p>
          {title(source, machine)} → {title(source, direct)}
        </p>
      ) : (
        <>
          <label className={s.field}>
            Thủ thuật chạy máy
            <SearchSelect value={machine} onChange={(e) => setMachine(e.target.value)}>
              <option value=''>Chọn thủ thuật nền</option>
              {machines.map((m) => (
                <option key={m.id} value={m.id}>
                  {title(source, m.id)}
                </option>
              ))}
            </SearchSelect>
          </label>
          <label className={s.field}>
            Thủ thuật chèn
            <SearchSelect value={direct} onChange={(e) => setDirect(e.target.value)}>
              <option value=''>Chọn thao tác trực tiếp</option>
              {hands.map((m) => (
                <option key={m.id} value={m.id}>
                  {title(source, m.id)}
                </option>
              ))}
            </SearchSelect>
          </label>
        </>
      )}
      {retire ? (
        <p>Ngừng đề xuất cặp này. Giữ việc đã bắt đầu và lịch sử phê duyệt.</p>
      ) : (
        <>
          <label className={s.choice}>
            <input type='checkbox' checked={same} onChange={(e) => allow(e.target.checked)} />
            Cho phép người giám sát thực hiện cả thủ thuật chèn
          </label>
          <p>
            {same ? 'Ưu tiên một người đủ năng lực trên cùng bệnh nhân và giường.' : 'Cần hai người nếu làm đồng thời.'}
          </p>
          {windowMinutes && directMinutes && policy && (
            <>
              <small>
                Máy chạy {windowMinutes} phút · Cần {directMinutes} phút cho thao tác và đệm.
              </small>
              {directMinutes > windowMinutes ? (
                <p className={s.warning}>Không đủ thời gian chèn. Hệ thống sẽ xét làm tuần tự.</p>
              ) : (
                same &&
                directMinutes + policy.transition > windowMinutes && (
                  <p className={s.warning}>
                    Người thiết lập máy không kịp làm phần chèn sau thời gian chuyển việc. Cần xét người khác.
                  </p>
                )
              )}
            </>
          )}
          {(!machines.length || !hands.length) && (
            <p role='alert'>Cần thủ thuật chạy máy và thủ thuật trực tiếp đã được duyệt.</p>
          )}
          {duplicate ? (
            <p role='alert'>Cặp đã có trong nhóm. Chọn Sửa để đổi cách phân người.</p>
          ) : (
            one &&
            two &&
            !linked && <p className={s.warning}>Cần khai báo đúng chiều trong gói và chính sách trước khi xếp.</p>
          )}
          <small>Chỉ chèn trong lúc máy chạy, sau khi bác sĩ duyệt cho lượt này.</small>
        </>
      )}
    </Panel>
  )
}

export function PhaseRules(props: Props) {
  const { group, data, ui } = props
  const [editing, edit] = useState<Edit>()
  const manage = access(ui.user).clinical && group.active
  const rules = data.rules.filter((r) => r.groupId === group.id)
  const current = rules.filter((r) => !r.endedAt),
    history = rules.filter((r) => r.endedAt)
  function render(r: PhaseRule) {
    const valid = [r.machineVersionId, r.directVersionId].every((id) =>
      data.procedures.some((p) => p.id === id && p.status === 'ACTIVE')
    )
    return (
      <div className={c.entry} key={r.id}>
        <div>
          <strong>
            {title(data, r.machineVersionId)} → {title(data, r.directVersionId)}
          </strong>
          <small>
            {r.allowSameEmployee ? 'Cho phép kiêm nhiệm' : 'Hai người'} · Bản {r.version} ·{' '}
            {format.format(new Date(r.approvedAt))}
          </small>
          {r.endedAt ? (
            <small>Đã ngừng {format.format(new Date(r.endedAt))}</small>
          ) : (
            !valid && <small>Thủ thuật đã đổi. Cần duyệt lại cặp.</small>
          )}
        </div>
        {manage && !r.endedAt && (
          <div className={c.actions}>
            {valid && (
              <button
                aria-label={'Sửa cặp ' + title(data, r.machineVersionId) + ' và ' + title(data, r.directVersionId)}
                onClick={() => edit({ row: r })}
              >
                Sửa
              </button>
            )}
            <button
              className={c.remove}
              aria-label={'Ngừng cặp ' + title(data, r.machineVersionId) + ' và ' + title(data, r.directVersionId)}
              onClick={() => edit({ row: r, retire: true })}
            >
              Ngừng
            </button>
          </div>
        )}
      </div>
    )
  }
  return (
    <>
      <div className={c.header}>
        <h3>{current.length} cặp chồng pha</h3>
        {manage && (
          <button className={s.primary} onClick={() => edit({})}>
            <Icon name='plus' />
            Thêm cặp chồng pha
          </button>
        )}
      </div>
      {!current.length && (
        <EmptyState title='Chưa cho phép chồng pha.'>Các thủ thuật trong nhóm này được xếp tuần tự.</EmptyState>
      )}
      {current.map(render)}
      {!!history.length && (
        <details>
          <summary>Lịch sử phê duyệt ({history.length})</summary>
          {history.map(render)}
        </details>
      )}
      {editing && <RuleEditor {...props} edit={editing} close={() => edit(undefined)} />}
    </>
  )
}
