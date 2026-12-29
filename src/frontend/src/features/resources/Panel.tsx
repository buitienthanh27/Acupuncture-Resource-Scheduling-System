import { useDrawer } from '../../hooks/useConfirmation'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { Controls } from './useAdministration'
import { Icon } from './Art'
import s from './Resources.module.css'

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className={s.heading}>
      <h1>{title}</h1>
      {children}
    </div>
  )
}
export function DataTable({ label, children, empty }: { label: string; children: ReactNode; empty?: ReactNode }) {
  return (
    <div className={s.sheet} role='region' aria-label={label} tabIndex={0}>
      <table aria-label={label}>{children}</table>
      {empty}
    </div>
  )
}
export function Search({
  query,
  set,
  label,
  children,
  placeholder
}: {
  query: string
  set(v: string): void
  label: string
  children?: ReactNode
  placeholder?: string
}) {
  return (
    <div className={s.filters}>
      <label>
        <Icon name='search' />
        <input
          data-lookup
          type='search'
          placeholder={placeholder ?? label}
          aria-label={label}
          value={query}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {children}
    </div>
  )
}
export function Summary({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <div className={s.summary}>
      {rows.map(([k, v]) => (
        <p key={k}>
          {k}
          <strong>{v}</strong>
        </p>
      ))}
    </div>
  )
}
export function Feedback({ ui }: { ui: Controls }) {
  return ui.issue ? (
    <div role='alert' className={s.warning}>
      <Icon name='alert' />
      <span>{ui.issue.text}</span>
      {ui.issue.reload && (
        <button type='button' disabled={ui.busy} onClick={ui.reload}>
          Tải lại để đối chiếu
        </button>
      )}
    </div>
  ) : null
}
export function Comparison({
  rows,
  current = 'Hiện tại',
  proposed = 'Đề xuất'
}: {
  rows: [string, ReactNode, ReactNode][]
  current?: string
  proposed?: string
}) {
  return (
    <div className={s.compare}>
      <table>
        <thead>
          <tr>
            <th>Nội dung</th>
            <th>{current}</th>
            <th>{proposed}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, a, b]) => (
            <tr key={k} data-change={a !== b}>
              <th>{k}</th>
              <td>{a}</td>
              <td>{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
interface PanelProps {
  title: string
  subtitle: string
  close(): void
  children: ReactNode
  ui: Controls
  action?: string | undefined
  commit?(reason: string): void
  invalid?: boolean
  wide?: boolean
  danger?: boolean
  extra?: ReactNode
  stale?: boolean
  optionalReason?: boolean
  compactActions?: boolean
  apply?: { message: string; disabled: boolean; run: (reason: string) => void } | undefined
}
export function Panel({
  title,
  subtitle,
  children,
  close,
  ui,
  action,
  commit,
  invalid,
  wide,
  danger,
  extra,
  stale,
  apply,
  optionalReason = false,
  compactActions = false
}: PanelProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const guard = useDrawer(ref, ui.busy, close)
  const id = useId()
  const [reason, setReason] = useState('')
  const [accepted, accept] = useState<string>()
  const blocked =
    ui.busy || invalid || ui.issue?.reload || (stale && accepted !== ui.revision) || (!optionalReason && !reason.trim())
  useEffect(() => {
    const node = ref.current!
    const source = document.activeElement as HTMLElement | null
    if (node.showModal) node.showModal()
    else node.setAttribute('open', '')
    node.querySelector('button')?.focus()
    return () => {
      node.close?.()
      if (source?.isConnected) source.focus({ preventScroll: true })
    }
  }, [wide])
  useEffect(() => {
    if (ui.issue) ref.current?.querySelector<HTMLElement>('[role=alert]')?.scrollIntoView?.({ block: 'nearest' })
  }, [ui.issue])
  return (
    <dialog
      ref={ref}
      className={s.drawer}
      data-wide={!!wide}
      aria-labelledby={id}
      {...guard.bind}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
          e.preventDefault()
          guard.leave()
        }
        if (e.key === 'Tab' && e.currentTarget.matches(':modal')) {
          const all = e.currentTarget.querySelectorAll<HTMLElement>(
            'button:enabled,input:enabled,select:enabled,textarea:enabled'
          )
          const a = all[0],
            b = all[all.length - 1]
          if (a && b && e.target === (e.shiftKey ? a : b)) {
            e.preventDefault()
            ;(e.shiftKey ? b : a).focus()
          }
        }
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (blocked || !action) return
          if (danger)
            guard.ask({
              title: action + '?',
              message: title + ' · ' + subtitle,
              action,
              danger: true,
              run: () => commit?.(reason.trim())
            })
          else commit?.(reason.trim())
        }}
      >
        <div className={s.panelHead}>
          <div>
            <h2 id={id}>{title}</h2>
            <small>{subtitle}</small>
          </div>
          <button type='button' aria-label='Đóng ngăn' disabled={ui.busy} onClick={guard.leave}>
            <Icon name='close' />
          </button>
        </div>
        <div className={s.body}>
          <Feedback ui={ui} />
          <fieldset disabled={ui.busy}>
            {children}
            {action && (
              <label className={s.field}>
                {optionalReason ? 'Lý do (tùy chọn)' : 'Lý do'}
                <textarea
                  required={!optionalReason}
                  rows={2}
                  maxLength={255}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
            )}
            {stale && (
              <label className={s.warning}>
                <input
                  type='checkbox'
                  checked={accepted === ui.revision}
                  onChange={(e) => accept(e.target.checked ? ui.revision : undefined)}
                />
                Tôi đã đối chiếu dữ liệu mới với bản nháp
              </label>
            )}
          </fieldset>
        </div>
        <footer data-compact-actions={compactActions}>
          <button disabled={ui.busy} type='button' onClick={guard.leave}>
            {action ? 'Hủy' : 'Đóng'}
          </button>
          {extra}
          {action && (
            <button className={danger ? s.danger : apply ? undefined : s.primary} type='submit' disabled={!!blocked}>
              <Icon name='check' />
              {ui.busy ? 'Đang xử lý…' : action}
            </button>
          )}
          {apply && (
            <button
              type='button'
              className={s.primary}
              disabled={!!blocked || apply.disabled}
              onClick={() =>
                guard.ask({
                  title: 'Lưu và áp dụng?',
                  message: apply.message,
                  action: 'Lưu và áp dụng',
                  run: () => apply.run(reason.trim())
                })
              }
            >
              Lưu và áp dụng
            </button>
          )}
        </footer>
      </form>
      {guard.modal}
    </dialog>
  )
}
