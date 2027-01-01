import { useEffect, useMemo, useRef, useState } from 'react'
import { imageAccess, imageHistory, imageRead, imageChange } from '../apis/patientIdentity.api'
import type { Session } from '../types/session.type'
import type { ImageState, ImageEvent, ImageCommand } from '../types/patientIdentity.type'
import { ApiError } from '../utils/http'
import { useNotify } from './useNotify'

export default function usePatientImages(user: Session, id: string, version: number) {
  const target = useMemo(() => ({ patientId: id, patientVersion: version }), [id, version])
  const [access, setAccess] = useState<ImageState>()
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [history, setHistory] = useState<ImageEvent[]>()
  const [image, setImage] = useState<Blob>()
  const [full, setFull] = useState(false)
  const [revision, refresh] = useState(0)
  const flight = useRef<AbortController | null>(null)
  const notify = useNotify()
  function clear() {
    setHistory(undefined)
    setImage(undefined)
    setFull(false)
  }
  function close() {
    if (flight.current) return
    clear()
    setOpen(false)
    setError('')
    refresh((n) => n + 1)
  }
  useEffect(() => {
    let live = true
    let checking = false
    const c = new AbortController()
    const conceal = () => {
      flight.current?.abort()
      flight.current = null
      setBusy(false)
      clear()
      setOpen(false)
      setAccess(undefined)
    }
    const leave = () => {
      if (document.hidden) {
        conceal()
      } else refresh((n) => n + 1)
    }
    const offline = () => {
      c.abort()
      conceal()
      setError('Mất kết nối. Kiểm tra lại quyền ảnh.')
    }
    const verify = async () => {
      if (document.hidden || flight.current || checking || c.signal.aborted) return
      checking = true
      try {
        const value = await imageAccess(user, target, c.signal)
        if (!live || document.hidden || flight.current || c.signal.aborted) return
        setAccess((prev) =>
          prev?.imageVersion === value.imageVersion && prev.validForMs !== null && value.validForMs !== null
            ? { ...value, validForMs: Math.min(prev.validForMs, value.validForMs) }
            : value
        )
        if (!value.view) setImage(undefined)
        if (!value.history) setHistory(undefined)
        setError('')
      } catch (e) {
        if (!live || c.signal.aborted || flight.current) return
        conceal()
        setError(e instanceof ApiError && e.status === 403 ? '' : 'Chưa kiểm tra được quyền ảnh.')
      } finally {
        checking = false
      }
    }
    void verify()
    const timer = open ? window.setInterval(() => void verify(), 5000) : undefined
    window.addEventListener('online', leave)
    window.addEventListener('offline', offline)
    document.addEventListener('visibilitychange', leave)
    return () => {
      live = false
      c.abort()
      window.clearInterval(timer)
      window.removeEventListener('online', leave)
      window.removeEventListener('offline', offline)
      document.removeEventListener('visibilitychange', leave)
    }
  }, [user, target, revision, open])
  useEffect(
    () => () => {
      flight.current?.abort()
      flight.current = null
    },
    []
  )
  useEffect(() => {
    clear()
  }, [access?.imageVersion, access?.view])
  useEffect(() => {
    if (!open || !access?.validForMs) return
    const id = window.setTimeout(
      () => {
        clear()
        setAccess(undefined)
        setOpen(false)
        refresh((n) => n + 1)
      },
      Math.min(2147483647, access.validForMs)
    )
    return () => window.clearTimeout(id)
  }, [access, open])
  async function execute(work: (signal: AbortSignal) => Promise<void>, writing = false) {
    if (flight.current) return
    const c = new AbortController()
    flight.current = c
    setError('')
    setBusy(true)
    try {
      await work(c.signal)
    } catch (e) {
      if (c.signal.aborted) return
      clear()
      if (e instanceof ApiError && [401, 403].includes(e.status)) {
        setAccess(undefined)
        setOpen(false)
        return
      }
      if (e instanceof ApiError && e.status === 422) setError('Kiểm tra định dạng, dung lượng ảnh hoặc lý do xóa.')
      else {
        setError(
          writing
            ? 'Chưa rõ kết quả. Đóng và mở lại để kiểm tra phiên bản.'
            : 'Dữ liệu đã đổi hoặc kết nối bị gián đoạn. Mở lại để kiểm tra.'
        )
        setAccess(undefined)
      }
    } finally {
      if (flight.current === c) {
        flight.current = null
        setBusy(false)
      }
    }
  }
  const read = (large: boolean) =>
    access &&
    execute(async (signal) => {
      const blob = await imageRead(user, target, access.imageVersion, large ? 'VIEW' : 'THUMBNAIL', signal)
      if (!signal.aborted) {
        setImage(blob)
        setFull(large)
      }
    })
  const timeline = () =>
    execute(async (signal) => {
      const data = await imageHistory(user, target, signal)
      if (!signal.aborted) setHistory(data)
    })
  const save = (command: ImageCommand) =>
    access &&
    execute(async (signal) => {
      await imageChange(user, target, access.imageVersion, command, signal)
      if (signal.aborted) return
      clear()
      setAccess(undefined)
      setOpen(false)
      refresh((n) => n + 1)
      notify(command.action === 'DELETE' ? 'Đã xóa ảnh căn cước.' : 'Đã lưu ảnh căn cước.')
    }, true)
  return {
    access,
    error,
    open,
    busy,
    image,
    full,
    history,
    read,
    timeline,
    save,
    close,
    show: () => setOpen(true),
    retry: () => refresh((n) => n + 1)
  }
}
