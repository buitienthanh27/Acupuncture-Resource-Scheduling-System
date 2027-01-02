import { expect, it } from 'vitest'
import { dispatchLabels, unavailableChoices } from '../../src/frontend/src/features/clinical/dispatchLabels'

it('Không gửi lại người mất quyền hoặc máy đã rút khi tính lại phân thủ công', () => {
  const technician = { id: 't', name: 'An' }
  const doctor = { id: 'd', name: 'An' }
  const machine = { id: 'm', name: 'Máy', code: 'M1', location: null, admin: 'ACTIVE' }
  const choice = { visit: 'v', bed: 'b', employee: 't', monitor: 'd', closer: 't', mover: 'x', machine: 'm' }
  const option = { visit: 'v', doctor: true, monitor: true, closer: false, machineRequired: true, machines: [] }
  const invalid = unavailableChoices(choice, option, [technician, doctor], [doctor], [])
  expect(invalid).toEqual({ employee: null, closer: null, mover: null, machine: null })
  expect(choice.employee).toBe('t')
  const updated = { ...choice, ...invalid, employee: 'd', machine: 'm' }
  expect(unavailableChoices(updated, { ...option, machines: ['m'] }, [doctor], [doctor], [machine])).toBeNull()
})

it('Phân biệt trùng tên theo danh mục gốc, giữ mã, ID, trạng thái và người đủ điều kiện', () => {
  const a = { id: 'a', name: 'Hà An', code: 'NV01' }
  const b = { id: 'b', name: 'HÀ  AN', code: 'NV02' }
  const c = { id: 'c', name: 'Hà Vy', code: 'NV03' }
  const resource = {
    staff: [a, b, c],
    doctors: [
      { ...a, accepting: false },
      { ...b, accepting: true }
    ],
    technicians: [{ id: b.id, name: b.name }, c],
    machines: ['M1', 'M2'].map((code) => ({ id: code, code, name: 'Máy thử', location: null, admin: 'ACTIVE' }))
  }
  const labels = dispatchLabels(resource)
  expect(labels.staff.map((p) => p.name)).toEqual(['Hà An · NV01', 'HÀ  AN · NV02', 'Hà Vy'])
  expect(labels.technicians).toEqual([{ ...b, name: 'HÀ  AN · NV02' }, c])
  expect(labels.doctors[0]).toEqual({ ...a, accepting: false, name: 'Hà An · NV01' })
  expect(labels.machines.map((m) => m.name)).toEqual(['Máy thử · M1', 'Máy thử · M2'])
  expect(resource.staff[0]?.name).toBe('Hà An')
  expect(dispatchLabels({ ...resource, staff: [b, c] }).technicians[0]?.name).toBe('HÀ  AN')
})
