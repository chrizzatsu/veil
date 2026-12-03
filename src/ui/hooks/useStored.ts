import { useCallback, useEffect, useState } from 'react'

function read<T>(key: string, fallback: T, validate: (v: unknown) => v is T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    const parsed: unknown = JSON.parse(raw)
    return validate(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

/** useState that persists to localStorage (validated on read). Pass enabled=false to keep it in memory only. */
export function useStored<T>(
  key: string,
  fallback: T,
  validate: (v: unknown) => v is T,
  enabled = true,
): [T, (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => (enabled ? read(key, fallback, validate) : fallback))

  useEffect(() => {
    try {
      if (enabled) localStorage.setItem(key, JSON.stringify(value))
      else localStorage.removeItem(key)
    } catch {
      // Storage full or blocked (private mode): keep working in memory.
    }
  }, [key, value, enabled])

  const set = useCallback((next: T | ((prev: T) => T)) => setValue(next), [])
  return [value, set]
}

export const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')
export const isBoolean = (v: unknown): v is boolean => typeof v === 'boolean'
export const isString = (v: unknown): v is string => typeof v === 'string'
