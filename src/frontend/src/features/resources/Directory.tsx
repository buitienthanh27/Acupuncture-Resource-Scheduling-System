import SearchSelect from '../../components/SearchSelect'
import { useState } from 'react'
import { EmptyState } from '../../shared/ui/Workspace'
import { Icon } from './Art'
import { access } from './administration'
import { writeIntent } from './api'
import { useConfirmation } from '../../hooks/useConfirmation'
import type { ConditionCatalog, Group } from './Conditions'
import { Feedback, Panel, Search, PageHeader } from './Panel'
import { match as matchText } from '../../utils/search'
import { sameVersion, type Controls } from './useAdministration'
import s from './Resources.module.css'
import c from './Conditions.module.css'
import { deleteDecision } from './deleteDecision'

export type Disease = Group & { groupId: string }
export type Room = Omit<Group, 'active'> & { stations: number }
interface Props {
  ui: Controls
  data: ConditionCatalog
}
type Target = { group: Group; row?: Disease; remember(code: string): void } | { row?: Room }

function DeleteEntry({
  ui,
  data,
  entity,
  row,
  blocked
}: Props & {
  entity: 'room' | 'detail'
  row: Group | Room
  blocked?: string
}) {
  const confirm = useConfirmation(ui.busy)
  const title = entity === 'room' ? 'phòng' : 'bệnh'
  return (
    <>
      <button
        className={c.remove}
        disabled={ui.busy || !!blocked}
        title={blocked || undefined}
        aria-label={'Xóa ' + title + ' ' + row.name}
        onClick={() => confirm.ask(deleteDecision(ui, data, entity, row))}
      >
        Xóa
      </button>
      {confirm.modal}
    </>
  )
}

function EntryEditor({ ui, data, close, target }: Props & { target: Target; close(): void }) {
  const [source] = useState(data)
  const { row } = target
  const disease = 'group' in target
  const [code, setCode] = useState(row?.code ?? '')
  const [name, setName] = useState(row?.name ?? '')
  const [notes, setNotes] = useState(row?.notes ?? '')
  const [groupId, select] = useState(disease ? target.group.id : '')
  const [active, activate] = useState(row && 'active' in row ? row.active : true)
  const label = disease ? 'bệnh chi tiết' : 'phòng'
  const title = (row ? 'Sửa ' : 'Thêm ') + label
  const stale = !sameVersion(source, data)
  const conflict = (disease ? source.details : source.rooms).some(
    (o) =>
      o.id !== row?.id &&
      (o.code === code ||
        ('groupId' in o && o.groupId === groupId && o.name.toLowerCase() === name.trim().toLowerCase()))
  )
  function commit(reason: string) {
    const base = row ? { id: row.id, version: row.version, name, notes } : { code, name, notes }
    const change = disease
      ? { ...base, kind: row ? 'editDetail' : 'detail', groupId, ...(row ? { active } : {}) }
      : { ...base, kind: row ? 'editRoom' : 'room' }
    if (disease) target.remember(source.groups.find((g) => g.id === groupId)!.code)
    ui.submit(writeIntent(source, 'POST', 'catalog/conditions', change, reason || title))
  }
  return (
    <Panel
      title={title}
      subtitle={row?.code ?? (disease ? 'Danh mục bệnh' : 'Nguồn lực')}
      ui={ui}
      close={close}
      action={row ? 'Lưu thay đổi' : title}
      commit={commit}
      optionalReason
      invalid={stale || conflict || !name.trim() || (!row && !/^[A-Z0-9_-]{1,32}$/.test(code))}
    >
      {stale && <p role='alert'>Dữ liệu đã thay đổi. Mở lại để xem phiên bản hiện tại.</p>}
      {disease && (
        <label className={s.field}>
          Nhóm bệnh
          <SearchSelect value={groupId} onChange={(e) => select(e.target.value)}>
            {source.groups
              .filter((g) => g.active)
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
          </SearchSelect>
        </label>
      )}
      <label className={s.field}>
        Mã {label}
        <input
          value={code}
          maxLength={32}
          required
          readOnly={!!row}
          onChange={(e) => setCode(e.target.value.trim().toUpperCase())}
        />
      </label>
      {!row && <small>Dùng chữ A–Z, số, gạch ngang hoặc gạch dưới.</small>}
      <label className={s.field}>
        Tên {label}
        <input required maxLength={128} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      {conflict && <p role='alert'>{disease ? 'Mã đã có hoặc tên bệnh trùng trong nhóm.' : 'Mã phòng đã có.'}</p>}
      <label className={s.field}>
        Ghi chú
        <textarea maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      {disease && row && (
        <label className={s.field}>
          Trạng thái
          <select value={active ? 'active' : 'inactive'} onChange={(e) => activate(e.target.value === 'active')}>
            <option value='active'>Đang dùng</option>
            <option value='inactive'>Ngừng dùng</option>
          </select>
        </label>
      )}
    </Panel>
  )
}

export function Details({ ui, data, group, remember }: Props & { group: Group; remember(code: string): void }) {
  const [editing, edit] = useState<Target>()
  const rows = data.details.filter((r) => r.groupId === group.id)
  const manage = access(ui.user).manage
  return (
    <>
      <div className={c.header}>
        <h3>{rows.length} bệnh</h3>
        {manage && group.active && (
          <button className={s.primary} onClick={() => edit({ group, remember })}>
            <Icon name='plus' />
            Thêm bệnh chi tiết
          </button>
        )}
      </div>
      {!rows.length && (
        <EmptyState title='Chưa có bệnh chi tiết.'>
          {manage && group.active ? 'Thêm bệnh đầu tiên vào nhóm ' + group.name + '.' : null}
        </EmptyState>
      )}
      {rows.map((r) => (
        <div className={c.entry} key={r.id}>
          <div>
            <strong>{r.name}</strong>
            <small>
              {r.code}
              {!r.active ? ' · Đã ngừng' : ''}
            </small>
            {r.notes && <p>{r.notes}</p>}
          </div>
          {manage && (
            <div className={c.actions}>
              {group.active && (
                <button onClick={() => edit({ group, row: r, remember })} aria-label={'Sửa bệnh ' + r.name}>
                  Sửa
                </button>
              )}
              {data.disposable && <DeleteEntry data={data} ui={ui} entity='detail' row={r} />}
            </div>
          )}
        </div>
      ))}
      {editing && <EntryEditor data={data} ui={ui} target={editing} close={() => edit(undefined)} />}
    </>
  )
}

export function Rooms({ ui, data }: Props) {
  const [query, search] = useState('')
  const [editing, edit] = useState<Target>()
  const rows = data.rooms.filter((r) => matchText(r.name + ' ' + r.code, query))
  const manage = access(ui.user).manage
  return (
    <main className={s.main + ' ' + c.page + ' ' + c.roomsPage}>
      <PageHeader title='Phòng'>
        {manage && (
          <button className={s.primary} onClick={() => edit({})}>
            <Icon name='plus' />
            Thêm phòng
          </button>
        )}
      </PageHeader>
      {!editing && <Feedback ui={ui} />}
      <Search label='Tìm phòng' query={query} set={search} />
      <section aria-label='Danh sách phòng' className={c.rooms}>
        {rows.map((r) => (
          <div key={r.id} className={c.entry}>
            <div>
              <strong>{r.name}</strong>
              <small>
                {r.code} · {r.stations} trạm
              </small>
              {r.notes && <p>{r.notes}</p>}
            </div>
            {manage && (
              <div className={c.actions}>
                <button aria-label={'Sửa phòng ' + r.name} onClick={() => edit({ row: r })}>
                  Sửa
                </button>
                {data.disposable && (
                  <DeleteEntry
                    ui={ui}
                    data={data}
                    entity='room'
                    row={r}
                    blocked={r.stations ? 'Còn trạm liên kết với phòng.' : ''}
                  />
                )}
              </div>
            )}
          </div>
        ))}
        {!rows.length &&
          (query ? (
            <EmptyState title='Không có phòng phù hợp.' reset={() => search('')} />
          ) : (
            <EmptyState title='Chưa có phòng.' />
          ))}
      </section>
      {editing && <EntryEditor ui={ui} data={data} target={editing} close={() => edit(undefined)} />}
    </main>
  )
}
