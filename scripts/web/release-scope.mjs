// Read-only cross-check for OC-07. No item is closed or approved by this report.
import { readFileSync } from 'node:fs'
import { reconcileQueue } from './review-local.mjs'

const onsite = new Set(['Đã kiểm local', 'Cần bằng chứng', 'VPS và phục hồi', 'Thiết bị và UAT'])
const evidenceOwners = new Map([
  ['Chủ phòng khám và người phụ trách vận hành', 'clinic'],
  ['Quầy, bác sĩ, hồ sơ', 'clinic'],
  ['Chủ phòng khám và người nhận tệp', 'clinic'],
  ['Quản trị và người duyệt G3', 'clinic'],
  ['Hai thiết bị thật và quầy chung', 'equipment'],
  ['Mạng đích', 'equipment'],
  ['Sáu vị trí', 'equipment'],
  ['VPS đích và hai mạng', 'infrastructure'],
  ['Quản trị Microsoft 365 và chủ giữ khóa', 'infrastructure'],
  ['Chủ giữ khóa, ổ lưu riêng và máy khôi phục', 'infrastructure']
])
const later = new Set(['Giá, tính công, phân bổ và báo cáo giá trị', 'QR và ảnh căn cước', 'Cloudinary'])
const outside = new Set(['Cần mẫu hoặc đầu nhận tại cơ sở', 'Đối soát và đo tải giá trị tại đích'])
const local = new Set(['Định danh', 'Điều phối và cấu hình', 'Đợt và khôi phục', 'Báo cáo ngày và KPI'])

export function releaseScope(tasks, queue, fieldNotes, evidence) {
  const master = reconcileQueue(tasks, queue)
  const field = reconcileQueue(tasks, fieldNotes)
  const byId = new Map(field.groups.flatMap(({ group, ids }) => ids.map((id) => [id, group])))
  const checked = new Set()
  for (const line of evidence.split(/\r?\n/)) {
    if (!/^\| \d/.test(line)) continue
    const [, id, covered, pending] = line.split('|').map((s) => s.trim())
    if (!covered || !pending) throw Error('INCOMPLETE_EVIDENCE ' + id)
    if (checked.has(id)) throw Error('DUPLICATE_EVIDENCE ' + id)
    checked.add(id)
  }
  const required = { clinic: [], equipment: [], infrastructure: [] }
  const reopened = { entire: [], partial: [] }
  const mixedField = [],
    mixedLocal = [],
    deferred = [],
    gates = []
  for (const { group, ids } of master.groups) {
    for (const id of ids) {
      const condition = byId.get(id)
      // Older release candidates still use the deferred labels.
      const mixed = group === 'Ghép phần hoãn' || group === 'Mở lại một phần'
      const whole = group === 'Đã hoãn' || group === 'Mở lại'
      if (mixed !== (local.has(condition) || outside.has(condition)) || mixed !== checked.has(id))
        throw Error('REVIEW_MIXED_SCOPE ' + id)
      if (whole !== later.has(condition) || (group === 'Phát hành') !== (condition === 'G6 và G7'))
        throw Error('REVIEW_RELEASE_BOUNDARY ' + id)
      if (mixed) {
        checked.delete(id)
        if (group === 'Mở lại một phần') reopened.partial.push(id)
        if (outside.has(condition)) mixedField.push(id)
        else mixedLocal.push(id)
      } else if (group === 'Mở lại') reopened.entire.push(id)
      else if (group === 'Đã hoãn') deferred.push(id)
      else if (group === 'Phát hành') gates.push(id)
      else if (onsite.has(group) && evidenceOwners.has(condition)) required[evidenceOwners.get(condition)].push(id)
      else throw Error('UNCLASSIFIED ' + group)
    }
  }
  if (checked.size) throw Error('STALE_EVIDENCE')
  const fieldRequired = Object.values(required).flat()
  return {
    openSpec: { total: master.total, complete: master.complete, open: master.remaining },
    firstRelease: {
      outstandingEvidence: fieldRequired.length + mixedField.length,
      required,
      mixedField,
      mixedLocal,
      gates
    },
    reopened,
    deferred: {
      entire: deferred,
      partial: [...mixedField, ...mixedLocal].filter((id) => !reopened.partial.includes(id))
    },
    releaseDecision: null
  }
}

export function readReleaseScope(read = (file) => readFileSync(file, 'utf8')) {
  const root = 'Docs/process/evidence/oc07-'
  return releaseScope(
    read('openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md'),
    read(root + 'local-queue.md'),
    read(root + 'onsite-remaining.md'),
    read(root + 'mixed-audit.md')
  )
}

if (import.meta.main) console.log(JSON.stringify(readReleaseScope(), null, 2))
