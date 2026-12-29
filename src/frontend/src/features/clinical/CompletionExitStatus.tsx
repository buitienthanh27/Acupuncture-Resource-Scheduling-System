import { useEffect, useState } from 'react'
import { useConfirmation } from '../../hooks/useConfirmation'
import type { Session } from '../resources/resources'
import { completeExit, dismissExit, exitKeys, exitResult } from '../account/completion-exit'
import { ApiError } from '../../utils/http'
import confirmationReference from '../../utils/confirmationReference'
import s from './Clinical.module.css'

type Result = { key: string; status: Awaited<ReturnType<typeof exitResult>>['status'] }

export function CompletionExitStatus({ user, busy }: { user: Session; busy: boolean }) {
  const [check, read] = useState(0)
  const [receipt, set] = useState<{ user: string; items: Result[]; offline: boolean }>()
  const mine = receipt?.user === user.id ? receipt : undefined
  const results = mine?.items ?? []
  const [sending, send] = useState(false)
  const [failed, fail] = useState(false)
  const { ask, modal } = useConfirmation(busy || sending, user.id)
  useEffect(() => {
    let active = true,
      offline = false
    void Promise.all(
      exitKeys().map(async (key) => {
        try {
          return { key, ...(await exitResult(key, user)) }
        } catch (error) {
          if (
            error instanceof TypeError ||
            (error instanceof ApiError && error.status >= 500) ||
            (error instanceof DOMException && error.name === 'TimeoutError')
          )
            offline = true
          return null
        }
      })
    ).then((values) => {
      if (active) set({ user: user.id, items: values.filter((r) => r !== null), offline })
    })
    return () => {
      active = false
    }
  }, [user, check])

  if (!results.length && !mine?.offline) return null
  function dismiss(key: string) {
    dismissExit(key)
    set((old) => old && { ...old, items: old.items.filter((x) => x.key !== key) })
  }
  return (
    <div className={s.receipts}>
      {mine?.offline && (
        <div role='alert' data-state='UNKNOWN'>
          <strong>
            <span aria-hidden='true'>?</span>Chưa thể kiểm tra trạng thái
          </strong>
          <button disabled={busy || sending} onClick={() => read((n) => n + 1)}>
            Kiểm tra lại
          </button>
        </div>
      )}
      {results.map(({ key, status }) => (
        <div data-state={status} key={key}>
          <p role='status'>
            <span aria-hidden='true'>{status === 'RECORDED' ? '✓' : status === 'CHANGED' ? '↻' : '!'}</span>
            <strong>
              {status === 'RECORDED'
                ? 'Đã ghi nhận công đoạn'
                : status === 'CHANGED'
                  ? 'Công đoạn đã thay đổi'
                  : 'Chưa ghi nhận công đoạn'}
            </strong>
            <small>{confirmationReference(key)}</small>
            {status === 'CHANGED' && <small>Kiểm tra lại công việc hiện tại.</small>}
          </p>
          {status === 'PENDING' && (
            <button
              disabled={busy || sending}
              onClick={() =>
                ask({
                  title: 'Gửi lại xác nhận và đăng xuất?',
                  action: 'Gửi lại và đăng xuất',
                  message: confirmationReference(key) + '. Chỉ gửi lại khi đúng mã và công đoạn đã hoàn tất.',
                  run: () => {
                    fail(false)
                    send(true)
                    void completeExit(user, key).catch(() => {
                      send(false)
                      fail(true)
                    })
                  }
                })
              }
            >
              Gửi lại và đăng xuất
            </button>
          )}
          {status !== 'PENDING' && (
            <button disabled={busy || sending} onClick={() => dismiss(key)}>
              Đã xem
            </button>
          )}
        </div>
      ))}
      {failed && <p role='alert'>Chưa thể bảo vệ phiên trên trình duyệt này. Kiểm tra cài đặt lưu trữ.</p>}
      {modal}
    </div>
  )
}
