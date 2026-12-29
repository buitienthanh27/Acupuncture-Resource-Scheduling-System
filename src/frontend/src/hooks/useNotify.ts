import { createContext, useCallback, useContext, useState } from 'react'

const noToast = () => {}
export const Notify = createContext<(message: string) => void>(noToast)
export const useNotify = () => useContext(Notify)

// Only confirmed success can disappear. Keep follow-up actions visible in the workspace.
export function useSaveNotice() {
  const toast = useNotify()
  const [notice, setNotice] = useState('')
  const show = useCallback(
    (message: string, success = false) => {
      if (success && toast !== noToast) {
        setNotice('')
        toast(message)
      } else setNotice(message)
    },
    [toast]
  )
  return [notice, show] as const
}
