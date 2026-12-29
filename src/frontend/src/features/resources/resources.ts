import type { Session } from '../../types/session.type'
export type { Session } from '../../types/session.type'

export const usage = { READY: 'Sẵn sàng', RESERVED: 'Đã giữ', IN_TREATMENT: 'Đang điều trị', CLEANING: 'Đang vệ sinh' }
export const management = {
  ACTIVE: 'Hoạt động',
  MAINTENANCE: 'Bảo trì',
  DRAINING: 'Chờ ngừng dùng',
  RETIRED: 'Đã ngừng dùng'
}
export const roles: Record<string, string> = {
  OWNER: 'Chủ phòng khám',
  ADMIN: 'Quản trị viên',
  TEAM_LEAD: 'Điều phối viên'
}

interface Item {
  id: string
  code: string
  name: string
  version: number
  admin: keyof typeof management
}
export interface Bed extends Item {
  state: keyof typeof usage
  kind: 'TREATMENT_BED' | 'EXAM_DESK'
  sortOrder: number
  zone: string
}
export interface Machine extends Item {
  mobility: 'FIXED_TO_STATION' | 'PORTABLE_POOL'
  storageZone?: string | null
  location: string | null
  device: string
  occupied: boolean
}
export interface Assignment {
  bedId: string
  machineId: string
  start: number
  end: number | null
}
export interface Snapshot {
  beds: Bed[]
  rooms?: { id: string; name: string; code: string }[]
  machines: Machine[]
  actorId: string
  configVersion: number
  recoveryEpoch: string
  revision: string
}
export const canManage = (user: Session) => user.roles.some((role) => role === 'OWNER' || role === 'ADMIN')
export const mounted = (data: Snapshot, bed: Bed) =>
  data.machines.find((m) => m.mobility === 'FIXED_TO_STATION' && m.location === bed.id)
export const station = (data: Snapshot, machine: Machine) => data.beds.find((b) => b.id === machine.location)
export function machineStatus(m: Machine) {
  if (m.admin !== 'ACTIVE') return management[m.admin]
  if (m.occupied) return 'Đang bận'
  return m.location && m.mobility === 'FIXED_TO_STATION' ? 'Đã gắn' : 'Sẵn sàng'
}
export const available = (m: Machine) =>
  m.mobility === 'FIXED_TO_STATION' && !m.location && !m.occupied && m.admin === 'ACTIVE'

export type Mode =
  'bed' | 'machine' | 'edit' | 'swap' | 'detach' | 'maintenance' | 'retire' | 'view' | 'editMachine' | 'retireMachine'
export interface Draft {
  mode: Mode
  bed?: Bed
  original?: Machine
  kind: Bed['kind']
  mobility: Machine['mobility']
  code: string
  name: string
  zone: string
  device: string
  storage?: string
  install: string
  reason: string
}

export function draft(mode: Mode, bed?: Bed, original?: Machine): Draft {
  if (original && !bed)
    return {
      mode,
      original,
      kind: 'TREATMENT_BED',
      mobility: original.mobility,
      code: original.code,
      name: original.name,
      device: original.device,
      zone: original.storageZone ?? '',
      install: '',
      reason: ''
    }
  return {
    mode,
    ...(bed && { bed }),
    ...(original && { original }),
    kind: bed?.kind ?? 'TREATMENT_BED',
    mobility: 'FIXED_TO_STATION',
    code: bed?.code ?? '',
    name: bed?.name ?? '',
    zone: bed?.zone ?? '',
    device: '',
    install: '',
    reason: ''
  }
}

// On refresh, adopt server changes only for fields the operator did not edit.
export function reconcileDraft(d: Draft | undefined, before: Snapshot, after: Snapshot) {
  if (!d?.bed) return d
  const prior = before.beds.find((b) => b.id === d.bed?.id)
  const current = after.beds.find((b) => b.id === d.bed?.id)
  if (!prior || !current || current.version === prior.version) return d
  return {
    ...d,
    name: d.name.trim() === prior.name ? current.name : d.name,
    zone: d.zone.trim() === prior.zone ? current.zone : d.zone
  }
}

export function validate(d: Draft, data: Snapshot, bed?: Bed) {
  const creating = d.mode === 'bed' || d.mode === 'machine'
  const editing = d.mode === 'editMachine'
  const machine = d.mode === 'machine' || editing
  const errors: Partial<Record<'code' | 'name' | 'zone' | 'device' | 'install' | 'reason' | 'form', string>> = {}
  if (creating) {
    if (!/^[A-Z0-9_-]{1,32}$/.test(d.code)) errors.code = 'Dùng chữ A–Z, số, dấu gạch ngang hoặc gạch dưới.'
    else if ((machine ? data.machines : data.beds).some((row) => row.code === d.code))
      errors.code = 'Mã ' + d.code + ' đã tồn tại.'
  } else if (d.mode === 'maintenance' || editing || d.mode === 'retireMachine') {
    const target = data.machines.find((m) => m.id === d.original?.id)
    if (!target || target.version !== d.original?.version || target.occupied || target.admin === 'RETIRED')
      errors.form = 'Máy đang bận hoặc đã thay đổi. Hãy mở lại máy để kiểm tra.'
    if (
      target?.location &&
      (d.mode === 'retireMachine' || (editing && (target.mobility !== d.mobility || target.device !== d.device.trim())))
    )
      errors.form = 'Tháo máy khỏi trạm trước khi thay loại, hình thức hoặc ngừng dùng.'
    if (!editing && !d.reason.trim()) errors.reason = 'Nhập lý do để lưu nhật ký.'
  } else if (!bed || bed.admin === 'RETIRED') errors.form = 'Trạm này không còn cho phép thay đổi.'
  if (creating || editing || d.mode === 'edit') {
    if (!d.name.trim()) errors.name = 'Nhập tên ' + (machine ? 'máy.' : 'trạm.')
    if (!machine && !d.zone.trim()) errors.zone = 'Nhập khu vực.'
    if (machine && !d.device.trim()) errors.device = 'Nhập loại thiết bị.'
  }
  if (d.mode === 'detach') {
    if (!d.reason.trim()) errors.reason = 'Nhập lý do tháo máy.'
    if (!d.storage?.trim()) errors.zone = 'Nhập vị trí cất máy.'
    if (
      !bed ||
      bed.state !== 'READY' ||
      !d.original ||
      mounted(data, bed)?.id !== d.original.id ||
      mounted(data, bed)?.occupied
    )
      errors.form = 'Chỉ tháo khi trạm và máy đã hết việc và vẫn gắn với nhau.'
  }
  if (d.mode === 'swap' || d.mode === 'retire') {
    if (!d.reason.trim()) errors.reason = 'Nhập lý do để lưu nhật ký.'
    if (d.mode === 'swap') {
      const next = data.machines.find((m) => m.id === d.install)
      if (!next || !available(next))
        errors.install = d.install ? 'Máy này không còn trống. Hãy chọn máy khác.' : 'Chọn máy thay thế.'
      if (
        !bed ||
        bed.admin !== 'ACTIVE' ||
        bed.state !== 'READY' ||
        mounted(data, bed)?.id !== d.original?.id ||
        mounted(data, bed)?.occupied
      )
        errors.form = 'Trạm hoặc máy đang gắn đã thay đổi hoặc đang bận. Hãy mở lại trạm để kiểm tra.'
    } else if (bed?.state === 'READY' && mounted(data, bed)) {
      errors.form = 'Cần tháo máy đang gắn trước khi ngừng dùng trạm này.'
    } else if (bed?.admin === 'DRAINING' && bed.state !== 'READY') errors.form = 'Trạm đang chờ hoàn tất công việc.'
  }
  return errors
}

export function command(d: Draft, data: Snapshot, bed?: Bed) {
  const name = d.name.trim(),
    zone = d.zone.trim(),
    code = d.code
  if (d.mode === 'machine')
    return {
      path: 'machines',
      method: 'POST',
      reason: 'Thêm máy ' + code,
      data: { code, name, storageZone: zone || null, mobility: d.mobility, device: d.device.trim() }
    }
  if (d.mode === 'bed')
    return {
      path: 'beds',
      method: 'POST',
      reason: 'Thêm trạm ' + code,
      data: { code, name, zone, kind: d.kind, sortOrder: data.beds.reduce((n, b) => Math.max(n, b.sortOrder), 0) + 1 }
    }
  if (d.mode === 'editMachine' && d.original)
    return {
      path: 'machines/' + d.original.id,
      method: 'PATCH',
      reason: 'Cập nhật máy ' + code,
      data: {
        expectedVersion: d.original.version,
        patch: { name, device: d.device.trim(), mobility: d.mobility, storageZone: zone || null }
      }
    }
  if (d.mode === 'retireMachine' && d.original)
    return {
      path: 'machines/' + d.original.id,
      method: 'PATCH',
      reason: d.reason.trim(),
      data: { expectedVersion: d.original.version, admin: 'RETIRED', patch: {} }
    }
  if (d.mode === 'maintenance' && d.original)
    return {
      path: 'machines/' + d.original.id,
      method: 'PATCH',
      reason: d.reason.trim(),
      data: {
        expectedVersion: d.original.version,
        patch: {},
        admin: d.original.admin === 'ACTIVE' ? 'MAINTENANCE' : 'ACTIVE'
      }
    }
  if (!bed || d.mode === 'view') throw new Error('Missing target')
  const expectedVersion = bed.version
  const path = 'beds/' + bed.id
  if (d.mode === 'detach')
    return {
      path: path + '/machine',
      method: 'PATCH',
      reason: d.reason.trim(),
      data: { expectedVersion, remove: d.original?.id, install: null, storageZone: d.storage?.trim() }
    }
  if (d.mode === 'swap')
    return {
      path: path + '/machine',
      method: 'PATCH',
      reason: d.reason.trim(),
      data: { expectedVersion, remove: d.original?.id ?? null, install: d.install }
    }
  if (d.mode === 'retire')
    return { path, method: 'PATCH', reason: d.reason.trim(), data: { expectedVersion, admin: 'RETIRED', patch: {} } }
  const patch = { ...(name !== bed.name && { name }), ...(zone !== bed.zone && { zone }) }
  return { path, method: 'PATCH', reason: 'Cập nhật thông tin trạm ' + code, data: { expectedVersion, patch } }
}
