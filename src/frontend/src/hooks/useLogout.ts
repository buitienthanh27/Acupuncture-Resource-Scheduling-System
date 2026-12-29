import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '../utils/http'
import type { Session } from '../types/session.type'
import { useConfirmation } from './useConfirmation'
import { write } from '../apis/session.api'

export function useLogout(user: Session) {
  const [busy, setBusy] = useState(false)
  const [error, show] = useState('')
  const navigate = useNavigate()
  const { ask, modal } = useConfirmation(busy)
  const endSession = () => {
    if (busy) return
    setBusy(true)
    show('')
    void write('auth/logout', {}, user)
      .then(() => navigate('/login', { replace: true }))
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) navigate('/login', { replace: true })
        else {
          show('Chưa xác nhận được đăng xuất. Hãy thử lại.')
          setBusy(false)
        }
      })
  }
  const logout = () =>
    ask({
      title: 'Đăng xuất khỏi ClinicFlow?',
      message: 'Ca làm việc và các lượt điều trị vẫn được giữ nguyên.',
      action: 'Đăng xuất',
      cancel: 'Ở lại',
      run: endSession
    })
  return { logout, endSession, modal, busy, error }
}
