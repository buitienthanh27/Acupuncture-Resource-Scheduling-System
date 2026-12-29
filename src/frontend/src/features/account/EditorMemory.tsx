import { createContext, useContext, useLayoutEffect, useState } from 'react'

// Only callers holding non-secret editor values opt in. Nothing survives a reload.
export type DraftScope = { values: Map<string, unknown>; suspended: boolean }
export const EditorMemory = createContext<DraftScope | null>(null)
export function useEditorState<T>(key: string, initial: T) {
  const memory = useContext(EditorMemory)
  const [restored] = useState(() => !!memory?.values.has(key))
  const [value, set] = useState<T>(() => (restored ? (memory!.values.get(key) as T) : initial))
  useLayoutEffect(() => {
    if (!memory) return
    memory.values.set(key, value)
    return () => {
      if (!memory.suspended) memory.values.delete(key)
    }
  }, [memory, key, value])
  return [value, set, restored] as const
}
