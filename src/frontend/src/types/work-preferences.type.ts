export type WorkChoice = 'exam' | 'treat'
export type WorkMember = {
  id: string
  code: string
  name: string
  version: number
  duty: 'ON_DUTY' | 'ON_BREAK' | 'OFF_DUTY'
  pending: 'ON_BREAK' | 'OFF_DUTY' | null
  exam: boolean
  treat: boolean
  canExamine: boolean
  canTreat: boolean
  doctor: boolean
  technician: boolean
}
