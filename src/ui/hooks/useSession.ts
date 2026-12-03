import { useCallback } from 'react'
import { parseEntries } from '../../engine/vault'
import { EMPTY_MAPPING, type Mapping } from '../../engine/types'
import { isStringArray, useStored } from './useStored'

const isMapping = (v: unknown): v is Mapping =>
  typeof v === 'object' && v !== null && parseEntries((v as { entries?: unknown }).entries) !== null

export interface SessionApi {
  /** Placeholders already handed to the AI (committed on copy / tab switch). */
  readonly mapping: Mapping
  /** Words the user selected to hide by hand. */
  readonly manualTerms: readonly string[]
  /** Values the user chose to show in this session. */
  readonly ignored: readonly string[]
  commit: (mapping: Mapping) => void
  replace: (mapping: Mapping) => void
  hideTerm: (term: string) => void
  ignore: (value: string) => void
  unignore: (value: string) => void
  reset: () => void
}

export function useSession(remember: boolean): SessionApi {
  const [mapping, setMapping] = useStored<Mapping>('veil.session', EMPTY_MAPPING, isMapping, remember)
  const [manualTerms, setManual] = useStored<string[]>('veil.session.manual', [], isStringArray, remember)
  const [ignored, setIgnored] = useStored<string[]>('veil.session.ignored', [], isStringArray, remember)

  const commit = useCallback(
    (next: Mapping) => setMapping((prev) => (next.entries.length > prev.entries.length ? next : prev)),
    [setMapping],
  )

  return {
    mapping,
    manualTerms,
    ignored,
    commit,
    replace: (imported) =>
      setMapping((prev) => ({
        entries: [...prev.entries, ...imported.entries.filter((e) => !prev.entries.some((p) => p.placeholder === e.placeholder))],
      })),
    hideTerm: (term) => {
      const t = term.trim()
      if (t.length < 2) return
      setIgnored((prev) => prev.filter((x) => x.toLowerCase() !== t.toLowerCase()))
      setManual((prev) => (prev.some((x) => x.toLowerCase() === t.toLowerCase()) ? prev : [...prev, t]))
    },
    ignore: (value) => {
      setManual((prev) => prev.filter((x) => x.toLowerCase() !== value.toLowerCase()))
      setIgnored((prev) => (prev.includes(value) ? prev : [...prev, value]))
    },
    unignore: (value) => setIgnored((prev) => prev.filter((x) => x !== value)),
    reset: () => {
      setMapping(EMPTY_MAPPING)
      setManual([])
      setIgnored([])
    },
  }
}
