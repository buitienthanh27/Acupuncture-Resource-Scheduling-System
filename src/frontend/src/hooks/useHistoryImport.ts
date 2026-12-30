import { useEffect, useRef, useState } from 'react'
import { historyTemplate, requestHistory } from '../apis/history.api'
import { useDraft } from './useDraft'
import { useNotify } from './useNotify'
import { downloadBlob } from '../utils/download'
import { historyRights } from '../utils/historyRights'
import { rights } from '../features/intake/desk'
import { canMap, encodeFile, errorsCsv, groupFailed, initial, problems, totals } from '../features/intake/history'
import type { Session } from '../features/resources/resources'
import type { Group, HistoryCommand, HistoryResult, ImportPreview, Mapping } from '../types/history.type'
import { ApiError } from '../utils/http'
import { match } from '../utils/search'

type View = 'all' | 'pending' | 'errors' | 'done'
export default function useHistoryImport(user: Session, expire: () => void) {
  const role = user.position
    ? historyRights(user)
    : { ...rights(user.roles), template: rights(user.roles).write, errors: true }
  const [clinical, mode] = useState(role.clinical && !role.write)
  const [file, pick] = useState<File>(),
    [preview, show] = useState<ImportPreview>()
  const [selected, select] = useState(''),
    [filter, find] = useState(''),
    [error, warn] = useState('')
  const [view, setView] = useState<View>('all')
  const [mappings, set] = useState<Record<string, Mapping>>({}),
    [marked, mark] = useState<string[]>([])
  const [reason, why] = useState(''),
    [agree, accept] = useState(false),
    [over, ack] = useState(false)
  const [busy, run] = useState(false),
    [results, report] = useState<Record<string, string>>({})
  const [bulkPkg, pkg] = useState(''),
    [bulkStatus, status] = useState(''),
    [bulkEmployee, staff] = useState('')
  const [uncertain, recover] = useState<HistoryCommand>()
  const [loadingTemplate, setLoadingTemplate] = useState(false)
  const notify = useNotify()
  const active = useRef<AbortController | null>(null)
  useEffect(
    () => () => {
      active.current?.abort()
    },
    []
  )
  useDraft(!!file && (!preview || marked.length > 0 || !!reason || !Object.keys(results).length), busy)
  const groups = preview?.groups ?? []
  const bucket = (g: Group) =>
    g.problems.length || groupFailed(results[g.group]) ? 'errors' : !g.pending || results[g.group] ? 'done' : 'pending'
  const counts = { all: groups.length, pending: 0, errors: 0, done: 0 }
  for (const g of groups) counts[bucket(g)]++
  const visible = groups.filter((g) => (view === 'all' || view === bucket(g)) && match(g.code + ' ' + g.name, filter))
  const focus = visible.find((g) => g.group === selected) ?? visible[0]
  const ready = groups.filter(
    (g) => bucket(g) === 'pending' && (clinical ? canMap(g, mappings[g.group] ?? initial(g)) : role.lead && g.verified)
  )
  const ids = new Set(ready.map((g) => g.group))
  const eligible = visible.filter((g) => ids.has(g.group))
  const selectedIds = new Set(marked)
  const chosen = eligible.filter((g) => selectedIds.has(g.group))
  const editable = (g: Group) => clinical && bucket(g) === 'pending'
  const completed = Object.values(results).filter((code) => code === 'VERIFIED' || code === 'IMPORTED').length
  const exceeded = chosen.some((g) => totals(g, mappings[g.group] ?? initial(g)).some((c) => c.over))
  async function download(kind: 'template' | 'errors') {
    const template = kind === 'template'
    if (active.current || uncertain || (template ? !role.template : !role.errors)) return
    const controller = new AbortController()
    active.current = controller
    setLoadingTemplate(template)
    run(true)
    warn('')
    try {
      if (template) {
        const blob = await historyTemplate(user, controller.signal)
        if (controller.signal.aborted) return
        downloadBlob(blob, 'ClinicFlow-History-v1.xlsx')
        notify('Đã chuyển mẫu Excel tới trình duyệt.')
        return
      }
      if (!file || !preview) return
      let rows = groups
      if (user.position) {
        const bytes = await encodeFile(file)
        const fresh = await requestHistory<Pick<ImportPreview, 'file' | 'groups'>>(
          user,
          'errors',
          { file: bytes },
          crypto.randomUUID(),
          controller.signal
        )
        if (fresh.file !== preview.file) throw new Error()
        const indexed = new Map(fresh.groups.map((g) => [g.group, g]))
        rows = groups.map((g) => ({ ...g, problems: indexed.get(g.group)!.problems }))
      }
      if (controller.signal.aborted) return
      const csv = errorsCsv(rows, results)
      if (!csv) return warn('Không còn lỗi trong tệp. Hãy đối chiếu lại.')
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'Loi-lich-su.csv')
    } catch (e) {
      if (controller.signal.aborted) return
      if (e instanceof ApiError && [401, 403].includes(e.status)) return expire()
      warn(template ? 'Chưa tải được mẫu Excel. Hãy thử lại.' : 'Chưa thể tải danh sách lỗi. Hãy thử lại.')
    } finally {
      active.current = null
      if (!controller.signal.aborted) {
        setLoadingTemplate(false)
        run(false)
      }
    }
  }

  function choose(ids: string[]) {
    mark(ids)
    accept(false)
    ack(false)
    if (!ids.length) why('')
  }
  function resetSelection() {
    select('')
    if (marked.length) choose([])
  }
  function clear() {
    select('')
    show(undefined)
    warn('')
    set({})
    choose([])
    report({})
    why('')
    find('')
    setView('all')
    pkg('')
    staff('')
    status('')
  }
  function update(g: Group, m: Mapping) {
    set((old) => ({ ...old, [g.group]: m }))
    choose(marked.filter((key) => key !== g.group))
  }
  function applyCommon() {
    const changes: Record<string, Mapping> = {}
    for (const g of visible)
      if (
        editable(g) &&
        !g.verified &&
        !mappings[g.group] &&
        !g.existing &&
        g.courses.length === 1 &&
        g.visits.every((v) => v.primary)
      )
        changes[g.group] = {
          employeeId: bulkEmployee,
          steps: [],
          data: [{ id: bulkPkg, status: bulkStatus as 'ACTIVE' | 'COMPLETED', row: g.courses[0]!.row, courseId: null }]
        }
    set((old) => ({ ...old, ...changes }))
    ack(false)
    accept(false)
  }
  async function request(commit = false) {
    if (!role.write || !file || active.current || (!commit && uncertain)) return
    const controller = new AbortController()
    active.current = controller
    run(true)
    warn('')
    let command = uncertain
    try {
      if (!commit) {
        const bytes = await encodeFile(file)
        if (controller.signal.aborted) return
        const next = await requestHistory<ImportPreview>(
          user,
          clinical ? 'verify' : 'preview',
          { file: bytes },
          crypto.randomUUID(),
          controller.signal
        )
        if (controller.signal.aborted) return
        if (next.actorId !== user.id) return expire()
        clear()
        if (!next.groups.length) return warn('Mẫu chưa có dữ liệu. Có thể bỏ qua và tiếp nhận ngay.')
        show(next)
        return
      }
      if (!command) {
        if (!preview || !chosen.length || !agree || (exceeded && !over) || !reason.trim()) return
        const bytes = await encodeFile(file)
        if (controller.signal.aborted) return
        command = {
          key: crypto.randomUUID(),
          operation: clinical ? 'verify' : 'confirm',
          data: {
            file: bytes,
            reason: reason.trim(),
            expectedRecoveryEpoch: preview.epoch,
            expectedConfigVersion: preview.configVersion,
            decisions: chosen.map((g) => ({
              group: g.group,
              token: g.token,
              acknowledgeOverrun: over,
              ...(clinical && { mapping: mappings[g.group] ?? initial(g) })
            }))
          }
        }
      }
      const result = await requestHistory<HistoryResult>(
        user,
        command.operation,
        command.data,
        command.key,
        controller.signal
      )
      if (controller.signal.aborted) return
      const statuses = new Map(result.results.map((x) => [x.group, x.status]))
      if (
        statuses.size !== command.data.decisions.length ||
        !command.data.decisions.every((x) => statuses.get(x.group))
      )
        throw new Error()
      const next = { ...results, ...Object.fromEntries(statuses) }
      report(next)
      recover(undefined)
      choose([])
      why('')
      find('')
      select('')
      setView(groups.some((g) => g.problems.length || groupFailed(next[g.group])) ? 'errors' : 'all')
    } catch (e) {
      if (controller.signal.aborted) return
      if (e instanceof ApiError && [401, 403].includes(e.status)) return expire()
      if (command && (!(e instanceof ApiError) || e.status >= 500 || e.status === 408)) {
        // A group may already be committed. Retain only this command in this mounted session.
        recover(command)
      } else {
        recover(undefined)
        warn((e instanceof ApiError && problems[e.code]) || 'Chưa kiểm tra được dữ liệu. Hãy đối chiếu lại tệp.')
        if (commit) choose([])
      }
    } finally {
      active.current = null
      if (!controller.signal.aborted) run(false)
    }
  }
  return {
    role,
    clinical,
    mode,
    file,
    pick,
    preview,
    select,
    filter,
    find,
    error,
    warn,
    view,
    setView,
    visible,
    counts,
    resetSelection,
    mappings,
    marked,
    choose,
    reason,
    why,
    agree,
    accept,
    over,
    ack,
    busy,
    results,
    bulkPkg,
    pkg,
    bulkStatus,
    status,
    bulkEmployee,
    staff,
    groups,
    eligible,
    chosen,
    focus,
    download,
    loadingTemplate,
    editable,
    completed,
    exceeded,
    clear,
    update,
    applyCommon,
    request,
    uncertain
  }
}
