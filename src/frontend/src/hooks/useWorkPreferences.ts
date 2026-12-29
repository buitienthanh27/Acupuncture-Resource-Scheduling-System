import { useRef, useState } from 'react'
import { keyText, type Board, type Control } from '../features/clinical/types'
import type { WorkChoice, WorkMember } from '../types/work-preferences.type'

export function useWorkPreferences(data: Board, control: Control) {
  const [query, search] = useState('')
  const [feedback, report] = useState<{ message: string; failed: boolean }>()
  const lock = useRef(false)
  const [saving, setSaving] = useState(false)
  const busy = control.busy || saving
  const rows = (data.tasks ?? [])
    .filter((e) => keyText(e.code + ' ' + e.name).includes(keyText(query)))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi') || a.code.localeCompare(b.code, 'vi'))
  async function toggle(person: WorkMember, field: WorkChoice) {
    if (lock.current || busy || !data.windowKey) return
    lock.current = true
    setSaving(true)
    report(undefined)
    const text =
      person.code + ' · ' + (person[field] ? 'Đã tắt ' : 'Đã bật ') + (field === 'exam' ? 'nhận khám' : 'nhận điều trị')
    try {
      const ok = await control.send(
        data,
        {
          action: 'WORK_PREFERENCES',
          windowKey: data.windowKey,
          employeeId: person.id,
          employeeVersion: person.version,
          exam: person.exam,
          treat: person.treat,
          [field]: !person[field]
        },
        text
      )
      report({ message: ok ? text : 'Chưa xác nhận thay đổi. Đối chiếu lại lựa chọn trên máy chủ.', failed: !ok })
    } finally {
      lock.current = false
      setSaving(false)
    }
  }
  return { query, search, rows, toggle, busy, saving, feedback }
}
