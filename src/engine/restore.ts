import { LABELS, type Mapping, type MappingEntry } from './types'

const LABEL_ALT = [...new Set(Object.values(LABELS))].join('|')

/**
 * Matches placeholders even after an AI reformatted them:
 * [PERSON_1], PERSON_1, [Person 1], \[PERSON\_1\], **[PERSON_1]**, 「PERSON_1」
 */
const PLACEHOLDER_RE = new RegExp(
  `(\\\\?[\\[【「(<{]\\s*)?\\b(${LABEL_ALT})(?:\\\\?([_\\s-]))?(\\d{1,4})\\b(\\s*\\\\?[\\]】」)>}])?`,
  'gi',
)

export interface RestoreResult {
  readonly output: string
  readonly count: number
  readonly unknown: readonly string[]
  /** Character ranges in `output` that hold restored values (for highlighting). */
  readonly ranges: ReadonlyArray<{ readonly start: number; readonly end: number; readonly entry: MappingEntry }>
}

export function restore(text: string, mapping: Mapping): RestoreResult {
  const byPlaceholder = new Map(mapping.entries.map((e) => [e.placeholder.toUpperCase(), e]))
  const unknown: string[] = []
  const ranges: Array<{ start: number; end: number; entry: MappingEntry }> = []
  let output = ''
  let cursor = 0
  let count = 0

  for (const m of text.matchAll(PLACEHOLDER_RE)) {
    const [whole, open, label, sep, num, close] = m
    const index = m.index ?? 0
    // A bare word like "person 1" in prose is only a placeholder when it is
    // uppercase, underscored or bracketed.
    const looksLikePlaceholder = Boolean(open && close) || (label === label.toUpperCase() && sep === '_')
    if (!looksLikePlaceholder) continue
    const key = `[${label.toUpperCase()}_${num}]`
    const entry = byPlaceholder.get(key)
    if (!entry) {
      if (open && close) unknown.push(whole)
      continue
    }
    // Keep an opening bracket that was not part of the placeholder pair.
    const start = index + (open && !close ? open.length : 0)
    const end = index + whole.length - (close && !open ? close.length : 0)
    output += text.slice(cursor, start)
    ranges.push({ start: output.length, end: output.length + entry.original.length, entry })
    output += entry.original
    cursor = end
    count++
  }
  output += text.slice(cursor)
  return { output, count, unknown: [...new Set(unknown)], ranges }
}
