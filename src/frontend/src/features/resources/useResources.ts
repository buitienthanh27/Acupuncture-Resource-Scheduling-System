import { workspaceActivity } from '../../apis/session.api'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSaveNotice } from '../../hooks/useNotify'
import * as api from './api'
import { canManage, command, reconcileDraft, validate, type Draft, type Session, type Snapshot } from './resources'

interface Workspace {
  user: Session
  data: Snapshot
}
type Warning = { text: string; reload: boolean }
const lost = 'Không thể kết nối dịch vụ tại máy. Kiểm tra lại trước khi tiếp tục.'
const signIn = 'Cần đăng nhập ClinicFlow bằng tài khoản có quyền xem nguồn lực.'
const changed = 'Dữ liệu đã thay đổi. Bản nháp vẫn được giữ. Tải lại để đối chiếu trước khi lưu.'
const denied = (e: unknown) => e instanceof api.ApiError && (e.status === 401 || e.status === 403)

export function useResources() {
  const [workspace, setWorkspace] = useState<Workspace>()
  const [editor, setEditor] = useState<Draft>()
  const [warning, setWarning] = useState<Warning>()
  const [notice, setNotice] = useSaveNotice()
  const [busy, setBusy] = useState(true)
  const generation = useRef(0)
  const pending = useRef<ReturnType<typeof api.intent> | undefined>(undefined)
  const lastActivity = useRef(0)
  const expire = useCallback(() => {
    generation.current++
    pending.current = undefined
    setWorkspace(undefined)
    setEditor(undefined)
    setNotice('')
    setBusy(false)
    setWarning({ text: signIn, reload: true })
  }, [setNotice])

  const reload = useCallback(
    async (previous?: Workspace, saved = '', success = false) => {
      const ticket = ++generation.current
      setBusy(true)
      try {
        const user = await api.session()
        const data = await api.snapshot(user)
        if (ticket !== generation.current) return
        const reset =
          previous &&
          (previous.user.id !== user.id ||
            previous.user.csrfToken !== user.csrfToken ||
            previous.data.recoveryEpoch !== data.recoveryEpoch ||
            canManage(previous.user) !== canManage(user))
        if (reset) {
          setEditor(undefined)
          pending.current = undefined
        } else if (previous) {
          setEditor((d) => reconcileDraft(d, previous.data, data))
        }
        setWorkspace({ user, data })
        setWarning(undefined)
        setNotice(
          reset
            ? 'Phiên hoặc dữ liệu đã đổi. Hãy chọn lại trạm.'
            : saved || (pending.current ? 'Đã tải trạng thái mới. Kiểm tra kết quả trước khi xác nhận lại.' : ''),
          !reset && success
        )
      } catch (e) {
        if (ticket !== generation.current) return
        if (denied(e)) return expire()
        const text =
          e instanceof api.ApiError && e.status === 409
            ? changed
            : e instanceof api.ApiError && e.status === 404
              ? 'Dịch vụ tài khoản chưa sẵn sàng trên máy này.'
              : lost
        setWarning({ text: saved ? saved + ' Chưa tải được danh sách mới.' : text, reload: true })
      } finally {
        if (ticket === generation.current) setBusy(false)
      }
    },
    [expire, setNotice]
  )

  useEffect(() => {
    void reload()
    return () => {
      generation.current += 1
    }
  }, [reload])

  const user = workspace?.user
  useEffect(() => {
    if (!user) return
    let active = true
    const timeout = setTimeout(expire, Math.min(user.idleUntil, user.expires) - Date.now())
    function activity() {
      if (!user || Date.now() - lastActivity.current < 30000) return
      lastActivity.current = Date.now()
      void workspaceActivity(user)
        .then((next) => {
          if (!active) return
          if (user.id !== next.id || user.csrfToken !== next.csrfToken || canManage(user) !== canManage(next))
            return expire()
          setWorkspace((w) => (w?.user === user ? { ...w, user: next } : w))
        })
        .catch((e) => {
          if (active && denied(e)) expire()
          else if (active) setWarning({ text: lost, reload: true })
        })
    }
    window.addEventListener('pointerdown', activity)
    window.addEventListener('keydown', activity)
    return () => {
      active = false
      clearTimeout(timeout)
      window.removeEventListener('pointerdown', activity)
      window.removeEventListener('keydown', activity)
    }
  }, [user, expire])

  function open(next?: Draft) {
    if (busy) return
    setEditor(next)
    setNotice('')
    if (!warning?.reload) setWarning(undefined)
  }

  async function submit() {
    if (busy || !editor || !workspace || !user || !canManage(user) || warning?.reload || editor.mode === 'view') return
    const { data } = workspace
    const bed = data.beds.find((b) => b.id === editor.bed?.id)
    if (Object.keys(validate(editor, data, bed)).length) return
    const action = api.intent(command(editor, data, bed), data)
    // Only an explicit retry of the exact same intent can reuse this key.
    if (pending.current?.body !== action.body || pending.current.path !== action.path) pending.current = action
    const ticket = ++generation.current
    setBusy(true)
    setWarning(undefined)
    try {
      await api.save(pending.current, user)
      if (ticket !== generation.current) return
      pending.current = undefined
      setEditor(undefined)
      const retiring = editor.mode === 'retire' && bed?.state !== 'READY'
      const message = retiring
        ? editor.code + ' đang chờ ngừng dùng. Công việc hiện tại vẫn tiếp tục.'
        : 'Đã lưu thay đổi cho ' + editor.code + '.'
      await reload(workspace, message, !retiring)
    } catch (e) {
      if (ticket !== generation.current) return
      setBusy(false)
      if (denied(e)) return expire()
      if (e instanceof api.ApiError && e.status < 500) {
        pending.current = undefined
        if (e.status === 409 || e.status === 404) setWarning({ text: changed, reload: true })
        else setWarning({ text: 'Chưa thể lưu. Kiểm tra lại thông tin và trạng thái thiết bị.', reload: false })
      } else {
        setWarning({
          text: 'Chưa rõ kết quả ghi. Tải lại để đối chiếu trước khi xác nhận lại. Bản nháp vẫn được giữ.',
          reload: true
        })
      }
    }
  }

  return { workspace, editor, setEditor, open, warning, notice, busy, refresh: () => reload(workspace), submit, expire }
}
