import { useRef, type ReactNode } from 'react'
import * as Menu from '@radix-ui/react-dropdown-menu'
import * as Tabs from '@radix-ui/react-tabs'
import s from './Workspace.module.css'

export function AnimatedTabs<T extends string>({
  label,
  value,
  onChange,
  tabs
}: {
  label: string
  value: T
  onChange(value: T): void
  tabs: { id: T; label: string; content: ReactNode }[]
}) {
  return (
    <Tabs.Root className={s.tabs} value={value} onValueChange={(id) => onChange(id as T)}>
      <Tabs.List className={s.track} aria-label={label}>
        {tabs.map((t) => (
          <Tabs.Trigger className={s.tab} key={t.id} value={t.id}>
            {t.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {tabs.map((t) => (
        <Tabs.Content className={s.content} key={t.id} value={t.id}>
          {t.content}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  )
}

type Action = { label: string; name?: string; danger?: boolean; blocked?: string; run(): void }
export function ActionMenu({
  label,
  actions,
  disabled,
  children,
  heading
}: {
  label: string
  actions: Action[]
  disabled?: boolean
  children?: ReactNode
  heading?: ReactNode
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  const next = useRef<Action | null>(null)
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        aria-label={label}
        title={label}
        className={children ? undefined : s.more}
        ref={trigger}
        disabled={!!disabled}
      >
        {children ?? (
          <svg width='20' height='20' viewBox='0 0 20 20' fill='currentColor' aria-hidden='true'>
            {[4, 10, 16].map((x) => (
              <circle key={x} cx={x} cy='10' r='1.6' />
            ))}
          </svg>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          className={s.menu}
          align='end'
          collisionPadding={12}
          sideOffset={6}
          onCloseAutoFocus={(event) => {
            // Let the next dialog remember the persistent trigger, not an unmounted menu item.
            const action = next.current
            next.current = null
            if (!action) return
            event.preventDefault()
            if (!trigger.current?.isConnected || trigger.current.disabled) return
            trigger.current.focus({ preventScroll: true })
            action.run()
          }}
        >
          {heading && <Menu.Label>{heading}</Menu.Label>}
          {actions.map((a) => (
            <Menu.Item
              key={a.label}
              aria-label={a.name ?? a.label}
              data-danger={a.danger}
              disabled={!!a.blocked}
              onSelect={() => {
                next.current = a
              }}
            >
              {a.label}
              {a.blocked && <small>{a.blocked}</small>}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

export function EmptyState({ title, children, reset }: { title: string; children?: ReactNode; reset?: () => void }) {
  return (
    <div className={s.empty}>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {reset && (
        <button type='button' onClick={reset}>
          Xóa bộ lọc
        </button>
      )}
    </div>
  )
}

export function LoadingSkeleton({ label = 'Đang tải dữ liệu…' }: { label?: string }) {
  return (
    <div role='status' className={s.loader}>
      {label}
      {[0, 1, 2, 3, 4].map((index) => (
        <div key={index} aria-hidden='true'>
          <i />
          <i />
          <i />
        </div>
      ))}
    </div>
  )
}
