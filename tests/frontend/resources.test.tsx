// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { ResourcesPage } from '../../src/frontend/src/features/resources/ResourcesPage'
import type { Bed, Machine, Snapshot } from '../../src/frontend/src/features/resources/resources'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function fixture(role = 'ADMIN') {
  const bed: Bed = {
    id: 'b',
    code: 'G03',
    name: 'Giường 3',
    zone: 'Phòng A',
    kind: 'TREATMENT_BED',
    version: 5,
    state: 'READY',
    admin: 'ACTIVE',
    sortOrder: 16
  }
  const machine: Machine = {
    id: 'old',
    code: 'M03',
    name: 'Máy 3',
    device: 'ELECTRO',
    version: 7,
    admin: 'MAINTENANCE',
    location: 'b',
    mobility: 'FIXED_TO_STATION',
    occupied: false
  }
  const next: Machine = { ...machine, id: 'new', code: 'M10', name: 'Máy 10', admin: 'ACTIVE', location: null }
  const data: Snapshot = {
    beds: [bed, { ...bed, id: 'g5', code: 'G05', name: 'Giường 5', state: 'IN_TREATMENT' }],
    machines: [
      machine,
      next,
      { ...next, id: 'busy', code: 'M06', occupied: true },
      { ...next, id: 'port', code: 'M11', mobility: 'PORTABLE_POOL', location: 'g5' },
      { ...next, id: 'm5', code: 'M05', location: 'g5' }
    ],
    actorId: 'user',
    revision: '8',
    configVersion: 2,
    recoveryEpoch: 'epoch'
  }
  const session = {
    id: 'user',
    roles: [role],
    csrfToken: 'local',
    idleUntil: Date.now() + 500000,
    expires: Date.now() + 900000
  }
  const writes: { path: string; key: string; csrf: string; body: Record<string, unknown> }[] = []
  const calls: string[] = []
  const ok = () => Response.json({ configVersion: 3 })
  const controls = { read: () => Response.json({ value: data }), write: ok, auth: () => Response.json(session) }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init: RequestInit) => {
      calls.push(path)
      if (path.includes('/auth/')) return controls.auth()
      if (path.endsWith('/stations')) return controls.read()
      if (path.endsWith('/assignments'))
        return Response.json({ value: [{ bedId: 'b', machineId: 'old', start: 1700000000000, end: null }] })
      const headers = new Headers(init.headers)
      writes.push({
        path,
        key: headers.get('Idempotency-Key')!,
        csrf: headers.get('X-CSRF-Token')!,
        body: JSON.parse(String(init.body))
      })
      return controls.write()
    })
  )
  return { data, controls, bed, next, writes, calls }
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const panel = () => within(screen.getByRole('dialog'))
const fill = (label: RegExp, value: string) => fireEvent.change(panel().getByLabelText(label), { target: { value } })
async function open(name = /^G03/) {
  render(<ResourcesPage />)
  fireEvent.click(await screen.findByRole('button', { name }))
}

it('CAT-01 creates one station at the end, flags duplicate codes and only shows committed rows', async () => {
  const { data, bed, writes, controls } = fixture()
  controls.write = () => {
    data.beds.push({ ...bed, id: 'g10', name: 'Giường 10', code: 'G10', sortOrder: 17 })
    return Response.json({ configVersion: 3 })
  }
  await open(/Thêm trạm/)
  fill(/Mã trạm/, 'g03')
  expect(screen.getByRole('alert').textContent).toMatch(/G03 đã tồn tại/)
  expect(panel().getByRole('button', { name: 'Thêm trạm' }).hasAttribute('disabled')).toBe(true)
  fill(/Mã trạm/, 'g10')
  fill(/Tên trạm/, 'Giường 10')
  fill(/Khu vực/, 'Phòng A')
  expect(screen.queryByRole('button', { name: /^G10/ })).toBeNull()
  fireEvent.click(panel().getByRole('button', { name: 'Thêm trạm' }))
  await screen.findByRole('button', { name: /^G10/ })
  expect(writes).toHaveLength(1)
  expect(writes[0]).toMatchObject({
    path: '/api/v1/resources/beds',
    csrf: 'local',
    body: {
      expectedConfigVersion: 2,
      expectedRecoveryEpoch: 'epoch',
      reason: 'Thêm trạm G10',
      data: { code: 'G10', kind: 'TREATMENT_BED', zone: 'Phòng A', sortOrder: 17 }
    }
  })
})

it('CAT-02 keeps selection, history, reason and disabled choices, then blocks a newly occupied machine', async () => {
  const { next, controls, writes } = fixture()
  controls.write = () => Response.json({ error: { code: 'STALE_REVISION' } }, { status: 409 })
  await open()
  await screen.findByText(/^Gắn M03/)
  for (const code of ['M05', 'M06', 'M11'])
    expect(
      panel()
        .getByRole('option', { name: new RegExp(code) })
        .hasAttribute('disabled')
    ).toBe(true)
  fill(/Chọn máy thay thế/, 'new')
  fill(/Lý do/, 'Máy cũ đang bảo trì')
  fireEvent.click(button('Bảng'))
  expect(button(/^G03/).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(button('Sơ đồ'))
  fireEvent.click(button('Gắn M10 vào G03'))
  await screen.findByText(/Dữ liệu đã thay đổi/)
  next.location = 'g5'
  fireEvent.click(button('Tải lại để đối chiếu'))
  await screen.findByText(/Máy này không còn trống/)
  expect((panel().getByLabelText(/Lý do/) as HTMLTextAreaElement).value).toContain('Máy cũ')
  expect(button('Gắn M10 vào G03').hasAttribute('disabled')).toBe(true)
  expect(writes[0]?.body.data).toEqual({ expectedVersion: 5, remove: 'old', install: 'new' })
})

it('CAT-01 keeps actual work and the mounted machine while retirement is pending', async () => {
  const { controls, data, writes } = fixture()
  controls.write = () => {
    data.beds[1]!.admin = 'DRAINING'
    return Response.json({ configVersion: 3 })
  }
  await open(/^G05/)
  fireEvent.click(button('Ngừng dùng'))
  fill(/Lý do/, 'Giảm quy mô')
  fireEvent.click(button('Chờ ngừng dùng G05'))
  fireEvent.click(button('Xác nhận ngừng dùng'))
  await screen.findByRole('button', { name: /G05.*Chờ ngừng dùng.*Đang điều trị.*M05/ })
  expect(writes[0]?.body).toMatchObject({
    reason: 'Giảm quy mô',
    data: { expectedVersion: 5, admin: 'RETIRED', patch: {} }
  })
  expect(writes).toHaveLength(1)
})

it('CAT-02 blocks a device type change while a machine is attached', async () => {
  const { writes } = fixture()
  await open(/^Máy/)
  fireEvent.click(button('Sửa máy M05'))
  fill(/Loại thiết bị/, 'OTHER')
  expect(screen.getByRole('alert').textContent).toMatch(/Tháo máy khỏi trạm/)
  expect(button('Lưu thay đổi').hasAttribute('disabled')).toBe(true)
  expect(writes).toHaveLength(0)
})

it('CAT-02 edits an available machine and protects linked or busy units', async () => {
  const { writes } = fixture()
  await open(/^Máy/)
  expect(button('Ngừng dùng M03').hasAttribute('disabled')).toBe(true)
  expect(button('Sửa máy M06').hasAttribute('disabled')).toBe(true)
  fireEvent.click(button('Sửa máy M10'))
  fill(/Tên máy/, 'Máy thay thế')
  fireEvent.click(button('Lưu thay đổi'))
  await screen.findByText(/Đã lưu thay đổi cho M10/)
  expect(writes[0]?.path).toMatch(/machines\/new$/)
  expect(writes[0]?.body.data).toMatchObject({ expectedVersion: 7, patch: { name: 'Máy thay thế' } })
  fireEvent.click(button('Ngừng dùng M10'))
  fill(/Lý do/, 'Hỏng')
  fireEvent.click(panel().getByRole('button', { name: 'Ngừng dùng M10' }))
  expect(writes).toHaveLength(1)
  fireEvent.click(button('Xác nhận ngừng dùng'))
  await waitFor(() => expect(writes).toHaveLength(2))
  expect(writes[1]?.body.data).toEqual({ expectedVersion: 7, admin: 'RETIRED', patch: {} })
})

it('CAT-02 creates a portable unit with its own storage and device type', async () => {
  const { writes } = fixture()
  await open(/^Máy/)
  fireEvent.click(button('Thêm máy'))
  fireEvent.click(button('Lưu động'))
  fill(/Mã máy/, 'M12')
  fill(/Tên máy/, 'Máy phụ')
  fill(/Loại thiết bị/, 'ELECTRO')
  fill(/Vị trí cất máy/, 'Kho')
  fireEvent.click(panel().getByRole('button', { name: 'Thêm máy' }))
  await screen.findByText(/Đã lưu thay đổi cho M12/)
  expect(writes[0]?.body.data).toEqual({
    code: 'M12',
    name: 'Máy phụ',
    device: 'ELECTRO',
    mobility: 'PORTABLE_POOL',
    storageZone: 'Kho'
  })
})

it('CAT-01 preserves drafts after a lost response, reloads before an explicit retry and reuses the key', async () => {
  const { controls, writes } = fixture()
  controls.write = () => {
    throw new Error('private details')
  }
  await open()
  fireEvent.click(button('Sửa thông tin'))
  fill(/Tên trạm/, 'Tên mới')
  fireEvent.click(button('Lưu thay đổi'))
  await screen.findByText(/Chưa rõ kết quả/)
  expect(button('Lưu thay đổi').hasAttribute('disabled')).toBe(true)
  expect(document.body.textContent).not.toContain('private details')
  fireEvent.click(button('Tải lại để đối chiếu'))
  await screen.findByText(/Đã tải trạng thái mới/)
  expect(writes).toHaveLength(1)
  controls.write = () => Response.json({ configVersion: 3 })
  fireEvent.click(button('Lưu thay đổi'))
  await screen.findByText(/Đã lưu thay đổi/)
  expect(writes[1]?.key).toBeTruthy()
  expect(writes[1]).toEqual(writes[0])
})

it('CAT-01 compares the current station with the draft and requires a fresh session after denial', async () => {
  const { controls, bed, data, writes } = fixture()
  controls.write = () => Response.json({ error: { code: 'STALE_REVISION' } }, { status: 409 })
  await open()
  fireEvent.click(button('Sửa thông tin'))
  fill(/Tên trạm/, 'Tên mới')
  fireEvent.click(button('Lưu thay đổi'))
  await screen.findByText(/Dữ liệu đã thay đổi/)
  bed.name = 'Tên vừa sửa'
  bed.version++
  data.configVersion++
  fireEvent.click(button('Tải lại để đối chiếu'))
  await screen.findByText(/Hiện tại là Tên vừa sửa/)
  expect((panel().getByLabelText(/Tên trạm/) as HTMLInputElement).value).toBe('Tên mới')
  controls.write = () => Response.json({}, { status: 403 })
  fireEvent.click(button('Lưu thay đổi'))
  await screen.findByText(/Cần đăng nhập/)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(writes[1]?.body).toMatchObject({ expectedConfigVersion: 3, data: { expectedVersion: 6 } })
})

it('CAT-01/02 shows no writes or restricted history to front desk, including an empty list', async () => {
  const { calls, data } = fixture('TEAM_LEAD')
  await open()
  expect(screen.queryByText(/Thêm trạm|Thay máy|Ngừng dùng|Lịch sử gắn/)).toBeNull()
  expect(calls.some((path) => path.endsWith('/assignments'))).toBe(false)
  fireEvent.click(button('Đóng'))
  data.beds = []
  fireEvent.click(button('Tải lại'))
  await screen.findByText(/Chưa có trạm nào/)
  expect(screen.queryByText('Thêm trạm')).toBeNull()
})

it('CAT-02 never resubmits a swap after the response was lost but the refreshed assignment is current', async () => {
  const { data, next, controls, writes, bed } = fixture()
  controls.write = () => {
    data.machines[0]!.location = null
    next.location = bed.id
    data.configVersion++
    bed.version++
    throw new Error('no response')
  }
  await open()
  fill(/Chọn máy thay thế/, 'new')
  fill(/Lý do/, 'Bảo trì')
  fireEvent.click(button('Gắn M10 vào G03'))
  await screen.findByText(/Chưa rõ kết quả/)
  fireEvent.click(button('Tải lại để đối chiếu'))
  await screen.findByText(/Đã tải trạng thái mới/)
  expect(button('Gắn M10 vào G03').hasAttribute('disabled')).toBe(true)
  expect(writes).toHaveLength(1)
})

it('CAT-01 locks the draft during a failed refresh and recovers without a write', async () => {
  const { controls, writes, data } = fixture()
  await open()
  fill(/Lý do/, 'Bảo trì')
  controls.read = () => {
    throw new Error('offline')
  }
  fireEvent.click(button('Tải lại'))
  await screen.findByText(/Không thể kết nối dịch vụ/)
  expect(panel().getByRole('button', { name: 'Thay máy', pressed: true })).toBeTruthy()
  expect(
    panel()
      .getAllByRole('button', { name: 'Thay máy' })
      .some((b) => b.hasAttribute('disabled'))
  ).toBe(true)
  controls.read = () => Response.json({ value: data })
  fireEvent.click(button('Tải lại để đối chiếu'))
  await waitFor(() => expect(screen.queryByText(/Không thể kết nối dịch vụ/)).toBeNull())
  expect((panel().getByLabelText(/Lý do/) as HTMLTextAreaElement).value).toBe('Bảo trì')
  expect(writes).toHaveLength(0)
})

it.each(['Giường 3', '  Giường 3 '])(
  'CAT-01 preserves a concurrent rename for an unchanged local name "%s"',
  async (name) => {
    const { bed, data, writes } = fixture()
    await open()
    fireEvent.click(button('Sửa thông tin'))
    fill(/Tên trạm/, name)
    fill(/Khu vực/, 'Phòng B')
    bed.name = 'Tên mới từ máy chủ'
    bed.version++
    data.configVersion++
    fireEvent.click(button('Tải lại'))
    await screen.findByText(/Hiện tại là Tên mới từ máy chủ/)
    expect((panel().getByLabelText(/Tên trạm/) as HTMLInputElement).value).toBe(bed.name)
    expect((panel().getByLabelText(/Khu vực/) as HTMLInputElement).value).toBe('Phòng B')
    fireEvent.click(button('Lưu thay đổi'))
    await screen.findByText(/Đã lưu thay đổi/)
    expect(writes[0]?.body.data).toMatchObject({ expectedVersion: 6, patch: { zone: 'Phòng B' } })
    expect((writes[0]?.body.data as { patch: object }).patch).not.toHaveProperty('name')
  }
)

it('CAT-01 returns focus to the selected bed after switching view and closing with Escape', async () => {
  fixture()
  await open()
  fireEvent.click(button('Bảng'))
  fireEvent.keyDown(panel().getByLabelText(/Lý do/), { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement === button(/^G03/)).toBe(true)
})

it('CAT-02 gives an accessible explanation when the selected replacement is no longer available', async () => {
  const { next } = fixture()
  await open()
  fill(/Chọn máy thay thế/, 'new')
  next.occupied = true
  fireEvent.click(button('Tải lại'))
  await screen.findByText(/Máy này không còn trống/)
  expect(
    panel()
      .getByRole('combobox', { name: /Chọn máy thay thế/ })
      .getAttribute('aria-invalid')
  ).toBe('true')
  expect(button('Gắn M10 vào G03').hasAttribute('disabled')).toBe(true)
})

it('CAT-01 does not request resources without a valid session', async () => {
  const { controls, calls } = fixture()
  controls.auth = () => Response.json({}, { status: 401 })
  render(<ResourcesPage />)
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Cần đăng nhập'))
  expect(calls).toEqual(['/api/v1/auth/me'])
})
