import LoadingSkeleton from '../../components/LoadingSkeleton'
import SearchSelect from '../../components/SearchSelect'
import { useRef, useState, type ReactNode } from 'react'
import { EmptyState } from '../../shared/ui/Workspace'
import { DataTable, PageHeader, Search } from './Panel'
import { ResourceLinks } from './Navigation'
import { DeskPage } from './DeskLayout'
import {
  canManage,
  draft,
  management,
  mounted,
  station,
  machineStatus,
  usage,
  type Bed,
  type Machine,
  type Snapshot
} from './resources'
import { Equipment, Icon, Status } from './Art'
import { Editor } from './Editor'
import { useResources } from './useResources'
import s from './Resources.module.css'

const compare = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' })
const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
const sortCode = (a: { code: string }, b: { code: string }) => compare.compare(a.code, b.code)

function MachineName({ machine }: { machine: Machine | undefined }) {
  if (!machine) return <small>Chưa gắn máy</small>
  return machine.admin === 'ACTIVE' && !machine.occupied ? (
    <small>Máy {machine.code}</small>
  ) : (
    <small className={s.amber}>
      <Icon name='fix' />
      {machine.code} · {machineStatus(machine)}
    </small>
  )
}

function Machines({
  data,
  machines,
  manage,
  select
}: {
  data: Snapshot
  machines: Machine[]
  manage: boolean
  select(m: Machine, trigger: HTMLButtonElement, mode: 'maintenance' | 'editMachine' | 'retireMachine'): void
}) {
  return (
    <DataTable label='Danh sách máy'>
      <thead>
        <tr>
          <th>Máy</th>
          <th>Loại thiết bị</th>
          <th>Hình thức</th>
          <th>Vị trí</th>
          <th>Trạng thái</th>
          {manage && <th>Thiết bị</th>}
        </tr>
      </thead>
      <tbody>
        {machines.map((m) => (
          <tr key={m.id} className={s.machineRow}>
            <td>
              <span className={s.identifier}>
                <Equipment portable={m.mobility === 'PORTABLE_POOL'} />
                <span>
                  <strong>{m.code}</strong>
                  <small>{m.name}</small>
                </span>
              </span>
            </td>
            <td data-caption='Loại thiết bị'>{m.device}</td>
            <td data-caption='Hình thức'>{m.mobility === 'PORTABLE_POOL' ? 'Lưu động' : 'Cố định'}</td>
            <td data-caption='Vị trí'>{station(data, m)?.code ?? m.storageZone ?? 'Chưa xác định'}</td>
            <td data-caption='Trạng thái'>
              {machineStatus(m)}
              {m.occupied && m.admin !== 'ACTIVE' && <small>Đang bận</small>}
            </td>
            {manage && (
              <td>
                {m.admin !== 'RETIRED' && (
                  <div className={s.machineActions}>
                    <button
                      disabled={m.occupied}
                      aria-label={'Sửa máy ' + m.code}
                      onClick={(e) => select(m, e.currentTarget, 'editMachine')}
                    >
                      Sửa
                    </button>
                    <button disabled={m.occupied} onClick={(e) => select(m, e.currentTarget, 'maintenance')}>
                      <Icon name='fix' />
                      {m.admin === 'MAINTENANCE' ? 'Hoàn tất' : 'Bảo trì'}
                    </button>
                    <button
                      disabled={m.occupied || !!m.location}
                      aria-label={'Ngừng dùng ' + m.code}
                      title={m.location ? 'Tháo máy khỏi trạm trước khi ngừng dùng' : undefined}
                      onClick={(e) => select(m, e.currentTarget, 'retireMachine')}
                    >
                      Ngừng dùng
                    </button>
                  </div>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </DataTable>
  )
}

interface BoardProps {
  data: Snapshot
  beds: Bed[]
  selected: string | undefined
  table: boolean
  pick(bed: Bed, button: HTMLButtonElement): void
}
function Board({ data, beds, selected, table, pick }: BoardProps) {
  const roomName = (code: string) => data.rooms?.find((r) => r.code === code)?.name ?? code
  const button = (bed: Bed, body: ReactNode) => (
    <button
      key={bed.id}
      type='button'
      data-station={bed.id}
      aria-pressed={selected === bed.id}
      onClick={(event) => pick(bed, event.currentTarget)}
    >
      {body}
      {selected === bed.id && (
        <span className={s.tick}>
          <Icon name='check' />
        </span>
      )}
    </button>
  )
  if (table)
    return (
      <DataTable label='Danh sách trạm'>
        <thead>
          <tr>
            <th>Trạm</th>
            <th>Khu vực</th>
            <th>Quản lý</th>
            <th>Sử dụng</th>
            <th>Máy gắn</th>
          </tr>
        </thead>
        <tbody>
          {beds.map((b) => (
            <tr key={b.id} data-picked={selected === b.id}>
              <td>
                {button(
                  b,
                  <span>
                    <strong>{b.code}</strong>
                    <small>{b.name}</small>
                  </span>
                )}
              </td>
              <td data-caption='Khu vực'>{roomName(b.zone)}</td>
              <td data-caption='Quản lý'>{management[b.admin]}</td>
              <td>
                <Status bed={b} />
              </td>
              <td>{b.kind === 'EXAM_DESK' ? '—' : <MachineName machine={mounted(data, b)} />}</td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    )
  const groups = Object.groupBy(
    beds.filter((b) => b.kind === 'TREATMENT_BED'),
    (b) => b.zone
  )
  return (
    <>
      {Object.entries(groups)
        .sort(([a], [b]) => compare.compare(a, b))
        .map(
          ([zone, rows]) =>
            rows && (
              <section key={zone} className={s.room}>
                <h2>
                  {roomName(zone)}
                  <small>{rows.length} giường</small>
                </h2>
                <div className={s.grid}>
                  {rows.map((b) => {
                    const machine = mounted(data, b)
                    return button(
                      b,
                      <>
                        <strong>{b.code}</strong>
                        {b.admin !== 'ACTIVE' && <span className={s.flag}>{management[b.admin]}</span>}
                        <Equipment bed={b} machine={!!machine} />
                        <Status bed={b} />
                        <MachineName machine={machine} />
                      </>
                    )
                  })}
                </div>
              </section>
            )
        )}
      <div className={s.desks}>
        {beds
          .filter((b) => b.kind === 'EXAM_DESK')
          .map((b) =>
            button(
              b,
              <>
                <Icon name='book' />
                <strong>{b.code}</strong>
                <span>
                  {b.name} · {roomName(b.zone)}
                </span>
                {b.admin !== 'ACTIVE' && <span className={s.flag}>{management[b.admin]}</span>}
                <Status bed={b} />
              </>
            )
          )}
      </div>
    </>
  )
}

export function ResourcesPage() {
  const { workspace, editor, setEditor, open, warning, notice, busy, refresh, submit, expire } = useResources()
  const [machinesTab, tab] = useState(false)
  const [table, toggle] = useState(false)
  const [query, search] = useState('')
  const [zone, area] = useState('')
  const [status, filter] = useState('')
  const trigger = useRef<HTMLButtonElement | null>(null)
  const { data, user } = workspace ?? {}
  const manage = user && canManage(user)
  const label = machinesTab ? 'máy' : 'trạm'
  function reset() {
    search('')
    area('')
    filter('')
  }
  function pick(b: Bed, button: HTMLButtonElement) {
    if (!data || busy) return
    trigger.current = button
    if (editor?.bed?.id === b.id) return
    const fixed = mounted(data, b)
    const swap = fixed && !fixed.occupied && b.admin === 'ACTIVE' && b.state === 'READY'
    open(draft(!manage || b.admin === 'RETIRED' ? 'view' : swap ? 'swap' : 'edit', b, fixed))
  }

  const match = (row: Bed | Machine) => normalize(row.code + ' ' + row.name).includes(normalize(query.trim()))
  const beds =
    data?.beds
      .filter((b) => match(b) && (!zone || b.zone === zone) && (!status || b.state === status || b.admin === status))
      .sort((a, b) => a.sortOrder - b.sortOrder || sortCode(a, b)) ?? []
  const machines =
    data?.machines.filter((m) => match(m) && (!status || status === machineStatus(m))).sort(sortCode) ?? []
  const empty = data && !(machinesTab ? data.machines.length : data.beds.length)
  const add = manage && (
    <button
      className={s.primary}
      disabled={busy}
      onClick={(e) => {
        trigger.current = e.currentTarget
        open(draft(machinesTab ? 'machine' : 'bed'))
      }}
    >
      <Icon name='plus' />
      Thêm {label}
    </button>
  )
  const feedback = warning ? (
    <div role='alert' className={s.warning}>
      <Icon name='alert' />
      <span>{warning.text}</span>
      {warning.reload && (
        <button type='button' disabled={busy} onClick={refresh}>
          {workspace ? 'Tải lại để đối chiếu' : 'Thử lại'}
        </button>
      )}
    </div>
  ) : (
    notice && (
      <p role='status' className={s.notice}>
        {notice}
      </p>
    )
  )

  return (
    <DeskPage user={user} readOnly={!manage} busy={busy} refresh={refresh}>
      <div className={s.office} data-resource-actions='true'>
        <nav aria-label='Chức năng' className={s.tabs}>
          <ResourceLinks current='stations' />
        </nav>
        <div className={s.layout}>
          <main className={s.main + ' ' + s.stations} aria-busy={busy}>
            <PageHeader title='Giường và máy'>{!empty && add}</PageHeader>
            {!editor && feedback}
            {!workspace && busy && <LoadingSkeleton label='Đang tải dữ liệu trạm và máy…' />}
            {data && (
              <>
                <div className={s.tabs}>
                  {['Giường và bàn khám', 'Máy'].map((title, i) => (
                    <button
                      key={title}
                      aria-pressed={machinesTab === !!i}
                      disabled={busy}
                      onClick={() => {
                        if (machinesTab !== !!i) {
                          open()
                          tab(!!i)
                          reset()
                        }
                      }}
                    >
                      {title}
                      <span>{i ? data.machines.length : data.beds.length}</span>
                    </button>
                  ))}
                  {!machinesTab && (
                    <div className={s.segment}>
                      {['Sơ đồ', 'Bảng'].map((name, i) => (
                        <button key={name} aria-pressed={table === !!i} onClick={() => toggle(!!i)}>
                          <Icon name={i ? 'list' : 'grid'} />
                          {name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {!empty && (
                  <Search
                    label={'Tìm ' + label}
                    placeholder={'Tìm theo mã hoặc tên ' + label}
                    query={query}
                    set={search}
                  >
                    {!machinesTab && (
                      <SearchSelect aria-label='Khu vực' value={zone} onChange={(e) => area(e.target.value)}>
                        <option value=''>Tất cả khu vực</option>
                        {[...new Set(data.beds.map((b) => b.zone))].sort(compare.compare).map((z) => (
                          <option key={z} value={z}>
                            {data.rooms?.find((r) => r.code === z)?.name ?? z}
                          </option>
                        ))}
                      </SearchSelect>
                    )}
                    <select aria-label='Trạng thái' value={status} onChange={(e) => filter(e.target.value)}>
                      <option value=''>Tất cả trạng thái</option>
                      {machinesTab
                        ? [...new Set(data.machines.map(machineStatus))].map((m) => <option key={m}>{m}</option>)
                        : Object.entries({ ...usage, ...management }).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                    </select>
                  </Search>
                )}
                {empty ? (
                  <div className={s.empty}>
                    <h2>Chưa có {label} nào</h2>
                    {add}
                  </div>
                ) : !(machinesTab ? machines.length : beds.length) ? (
                  <EmptyState title={'Không tìm thấy ' + label + ' phù hợp.'} reset={reset} />
                ) : machinesTab ? (
                  <Machines
                    data={data}
                    machines={machines}
                    manage={!!manage}
                    select={(m, el, mode) => {
                      trigger.current = el
                      open(draft(mode, undefined, m))
                    }}
                  />
                ) : (
                  <Board data={data} beds={beds} table={table} pick={pick} selected={editor?.bed?.id} />
                )}
              </>
            )}
          </main>
          {data && editor && (
            <Editor
              key={editor.bed?.id ?? editor.original?.id ?? editor.mode}
              data={data}
              value={editor}
              change={setEditor}
              manage={!!manage}
              busy={busy}
              blocked={!!warning?.reload}
              feedback={feedback}
              expire={expire}
              close={() => open()}
              submit={submit}
              trigger={trigger.current}
            />
          )}
        </div>
      </div>
    </DeskPage>
  )
}
