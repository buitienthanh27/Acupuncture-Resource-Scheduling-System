import type { Board, ManualChoice, ManualOption } from './types'

const normalized = (name: string) => name.trim().normalize('NFC').replace(/\s+/g, ' ').toLocaleLowerCase('vi')

// Compare the whole visible roster before filtering it down to eligible recipients.
function distinguish<T extends { id: string; name: string; code?: string }>(items: T[]) {
  const counts = new Map<string, number>()
  for (const item of items) {
    const key = normalized(item.name)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return items.map((item) =>
    item.code && counts.get(normalized(item.name))! > 1 ? { ...item, name: item.name.trim() + ' · ' + item.code } : item
  )
}

type Resources = Pick<Board, 'staff' | 'technicians' | 'doctors' | 'machines'>
export function dispatchLabels(data: Resources): Resources {
  const staff = distinguish(data.staff)
  const byId = new Map(staff.map((person) => [person.id, person]))
  return {
    staff,
    technicians: data.technicians.map((person) => byId.get(person.id) ?? person),
    doctors: distinguish(data.doctors),
    machines: distinguish(data.machines)
  }
}

// A draft can outlive an SSE change. Only the operator may discard an explicit choice.
export function unavailableChoices(
  choice: ManualChoice,
  option: ManualOption,
  staff: Resources['technicians'],
  eligible: Resources['technicians'],
  machines: Resources['machines']
) {
  const invalid: Partial<ManualChoice> = {}
  if (choice.employee && !eligible.some((p) => p.id === choice.employee)) invalid.employee = null
  if (choice.machine && (!option.machineRequired || !machines.some((m) => m.id === choice.machine)))
    invalid.machine = null
  for (const role of ['monitor', 'closer', 'mover'] as const) {
    const required = role === 'mover' ? option.machineRequired : option[role]
    if (choice[role] && (!required || !staff.some((p) => p.id === choice[role]))) invalid[role] = null
  }
  return Object.keys(invalid).length ? invalid : null
}
