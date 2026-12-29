import { useState, type ReactNode } from 'react'
import { useBlocker } from 'react-router'
import { Confirmation, DeskModal } from './Confirmation'
import { type State, Draft } from '../hooks/useDraft'

export function DraftGuard({ children }: { children: ReactNode }) {
  const [state, report] = useState<State>('clean')
  const block = useBlocker(({ nextLocation }) => state !== 'clean' && nextLocation.pathname !== '/login')
  const writing = state === 'writing'
  return (
    <Draft.Provider value={report}>
      {children}
      {block.state === 'blocked' &&
        (writing ? (
          <DeskModal title='Đang xử lý dữ liệu' dismiss={block.reset}>
            <p>Chờ thao tác hoàn tất trước khi chuyển trang.</p>
            <button onClick={block.reset}>Ở lại</button>
          </DeskModal>
        ) : (
          <Confirmation
            value={{
              title: 'Bỏ thay đổi chưa lưu?',
              message: 'Dữ liệu đang nhập sẽ mất nếu bạn chuyển trang.',
              action: 'Bỏ thay đổi',
              danger: true,
              cancel: 'Tiếp tục nhập',
              run: block.proceed
            }}
            blocked={false}
            cancel={block.reset}
            accept={block.proceed}
          />
        ))}
    </Draft.Provider>
  )
}
