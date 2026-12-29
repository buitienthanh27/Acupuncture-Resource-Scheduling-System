import { DomainError } from '../../../domain/shared/domain-error.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { RecoveryDependencies as Dependencies, RestoredAccount, RestoreMarker } from '../../ports/recovery.js'

function accountReview({ roles, access }: RestoredAccount) {
  if (!access) return roles.join(' · ')
  const staff = access.employee ? 'NV ' + access.employee + (access.inactive ? ' (ngừng)' : '') : 'Không gắn nhân viên'
  const lines = [access.username, staff, ...roles]
  for (const p of access.positions) {
    const template = p.templateId
      ? [p.template, 'v' + p.version, p.active ? p.actions.join(', ') : 'mẫu ngừng'].join(' · ')
      : 'mặc định'
    const link = p.employeeId !== access.employeeId ? 'sai liên kết nhân viên' : p.medical ? 'y tế' : ''
    lines.push(
      [p.position, link, 'Quyền riêng: ' + (p.grants.join(', ') || 'không'), 'Mẫu: ' + template]
        .filter(Boolean)
        .join(' / ')
    )
  }
  return lines.join(' · ')
}

function check(value: unknown, code = 'STALE_REVISION'): asserts value {
  if (!value) throw new DomainError(code)
}

export class BeginRecovery {
  constructor(private readonly d: Dependencies) {}
  execute(m: RestoreMarker) {
    const d = this.d
    return d.uow.run(async (tx) => {
      const s = await d.state(tx, true)
      check(s.datasetId === m.datasetId && m.startedAt <= s.now && m.point <= m.startedAt, 'CATALOG_UNAVAILABLE')
      const { entries } = await d.ledger.read(tx, m.epoch)
      if (s.epoch === m.epoch) {
        const prior = entries.find((e) => e.event === 'RECOVERY_STARTED')?.data
        check(
          prior?.startedAt === m.startedAt && prior.point === m.point && prior.datasetId === m.datasetId,
          'CATALOG_UNAVAILABLE'
        )
        check(s.recovery || entries.some((e) => e.event === 'RECOVERY_RELEASED'), 'CATALOG_UNAVAILABLE')
        return
      }
      check(!entries.length, 'CATALOG_UNAVAILABLE')
      await d.resources.pause(tx, m.epoch, m.point)
      await d.ledger.begin(tx, m, s.epoch)
    })
  }
}

async function review(d: Dependencies, tx: Tx) {
  const state = await d.state(tx, true)
  check(state.recovery, 'RECOVERY_REQUIRED')
  const { id: actor, owner } = await d.verify(tx)
  const { entries, users, reports } = await d.ledger.read(tx, state.epoch)
  const start = entries.find((e) => e.event === 'RECOVERY_STARTED')?.data
  check(
    start?.startedAt && start.point && start.epoch === state.epoch && start.datasetId === state.datasetId,
    'CATALOG_UNAVAILABLE'
  )
  const stations = await d.resources.stations(tx)
  const clinical = await d.clinical.inspect(tx)
  const checks = new Map(entries.filter((e) => e.event === 'RECOVERY_CHECKED').map((e) => [e.data.key, e.data]))
  function item(key: string, category: string, label: string, value: string, access?: RestoredAccount['access']) {
    const digest = d.digest(JSON.stringify([state.epoch, key, value, label, ...(access ? [access] : [])]))
    const prior = checks.get(key)
    return { key, category, label, value, digest, match: prior?.digest === digest ? (prior.match ?? null) : null }
  }
  const rows = stations.map((s) =>
    item(
      s.kind + '-' + s.id,
      s.kind,
      s.code,
      [s.state, ...clinical.holds.filter((h) => h.id === s.id).map((h) => h.kind + ' / ' + h.phase)].join(' · ')
    )
  )
  for (const u of users) rows.push(item('USER-' + u.id, 'USER', u.name, accountReview(u), u.access))
  for (const p of clinical.pending)
    rows.push(item('PATIENT-' + p.id, 'PATIENT', p.code, 'Tiếp tục chặn điều trị đến khi xác minh lịch sử'))
  rows.push(
    item(
      'HISTORY',
      'HISTORY',
      'Lịch sử sau mốc phục hồi',
      clinical.sessions + ' lượt · ' + clinical.steps + ' bước · ' + clinical.pending.length + ' hồ sơ đang chặn'
    )
  )
  rows.push(
    item(
      'REPORTS',
      'REPORTS',
      'Đối chiếu tệp Excel đã giao',
      reports.map((r) => r.day).join(', ') || 'Không có mốc đính chính trong nhật ký'
    )
  )
  const version = d.digest(JSON.stringify([state.epoch, state.revision, rows, entries.length]))
  const blocked = rows.filter((r) => r.match !== true).length
  return {
    actor,
    epoch: state.epoch,
    startedAt: start.startedAt,
    point: start.point,
    now: state.now,
    version,
    rows: owner ? rows : rows.filter((r) => r.category !== 'USER'),
    blocked
  }
}

export class GetRecoveryReview {
  constructor(private readonly d: Dependencies) {}
  execute() {
    return this.d.uow.run(async (tx) => {
      const view = await review(this.d, tx)
      return view
    })
  }
}
export class ReconcileRecovery {
  constructor(private readonly d: Dependencies) {}
  execute(input: {
    epoch: string
    version: string
    reason: string
    item?: { key: string; match: boolean; evidence: string } | undefined
  }) {
    const d = this.d
    return d.uow.run(async (tx) => {
      const v = await review(d, tx)
      check(v.epoch === input.epoch && v.version === input.version)
      if (input.item) {
        const entry = input.item
        if (entry.key.startsWith('USER-'))
          check(
            v.rows.some((r) => r.key === entry.key),
            'FORBIDDEN'
          )
        const row = v.rows.find((r) => r.key === entry.key)
        check(row && entry.evidence.trim() && input.reason.trim(), 'INVALID_DATA')
        await d.ledger.record(tx, v.actor, v.epoch, 'RECOVERY_CHECKED', input.reason, {
          key: row.key,
          digest: row.digest,
          match: entry.match,
          evidence: entry.evidence
        })
        return { released: false }
      }
      check(!v.blocked && input.reason.trim(), 'RECOVERY_UNRESOLVED')
      await d.resources.release(tx, v.actor)
      await d.ledger.revoke(tx)
      const elapsed = v.now - v.startedAt
      await d.ledger.record(tx, v.actor, v.epoch, 'RECOVERY_RELEASED', input.reason, { elapsed, version: v.version })
      return { released: true, elapsed }
    })
  }
}
