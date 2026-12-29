export interface Session {
  workbook?: string[]
  employeeId?: string | null
  position?: string
  positions?: string[]
  recovery?: boolean
  displayName?: string
  id: string
  roles: string[]
  csrfToken: string
  expires: number
  idleUntil: number
  requiresPasswordChange: boolean
}
