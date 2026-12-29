export const sectionsByGroup = [
  [
    'Vận hành',
    [
      ['board', 'Điều phối', 'grid', '/board'],
      ['intake', 'Tiếp nhận', 'person', '/intake'],
      ['resources', 'Nguồn lực', 'bed', '/resources']
    ]
  ],
  [
    'Phân tích',
    [
      ['daily', 'Báo cáo', 'chart', '/reports/kpis'],
      ['reports', 'Mô phỏng', 'sim', '/simulation']
    ]
  ],
  [
    'Quản trị',
    [
      ['catalog', 'Danh mục', 'book', '/catalog'],
      ['accounts', 'Tài khoản', 'users', '/users'],
      ['audit', 'Nhật ký', 'audit', '/audit']
    ]
  ]
] as const

export type SectionId = (typeof sectionsByGroup)[number][1][number][0] | 'ops'

export function sidebarSection(pathname: string): SectionId {
  if (['/role-templates', '/settings', '/sessions'].includes(pathname)) return 'accounts'
  if (pathname === '/simulation') return 'reports'
  if (pathname.startsWith('/reports/')) return 'daily'
  if (pathname.startsWith('/intake')) return 'intake'
  if (pathname.startsWith('/ops/')) return 'ops'
  for (const [, items] of sectionsByGroup) {
    for (const [id, , , path] of items) if (path === pathname) return id
  }
  return 'resources'
}

export const sections = {
  rooms: 'Phòng',
  conditions: 'Bệnh và mẫu',
  stations: 'Giường và máy',
  staff: 'Nhân viên',
  calendar: 'Lịch làm việc',
  procedures: 'Thủ thuật',
  packages: 'Gói điều trị',
  'diagnosis-codes': 'Mã bệnh',
  policies: 'Chính sách',
  preferences: 'Tùy chọn điều phối'
}
export type Section = keyof typeof sections
