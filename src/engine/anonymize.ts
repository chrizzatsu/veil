import { LABELS, type Category, type Mapping, type MappingEntry, type Span } from './types'

/** Two mentions of the same thing get the same key → same placeholder. */
export function entityKey(category: Category, value: string): string {
  const v = value.trim().toLowerCase()
  if (category === 'phone' || category === 'card' || category === 'iban') {
    return `${category}:${v.replace(/[^0-9a-z+]/g, '')}`
  }
  return `${category}:${v.replace(/\s+/g, ' ')}`
}

function nextPlaceholder(category: Category, entries: readonly MappingEntry[]): string {
  const label = LABELS[category]
  const used = entries.filter((e) => e.category === category).length
  return `[${label}_${used + 1}]`
}

const tokens = (v: string): string[] => v.toLowerCase().split(/\s+/).filter(Boolean)

/**
 * "Daniel" after "Daniel Brooks" → same person, same placeholder.
 * Only for single-word person mentions that match exactly one known full name.
 */
function findPersonAlias(s: Span, entries: readonly MappingEntry[]): MappingEntry | undefined {
  if (s.category !== 'person') return undefined
  const word = tokens(s.text)
  if (word.length !== 1) return undefined
  const matches = entries.filter((e) => e.category === 'person' && tokens(e.original).length > 1 && tokens(e.original).includes(word[0]))
  return matches.length === 1 ? matches[0] : undefined
}

export interface AnonymizeResult {
  readonly output: string
  readonly mapping: Mapping
  /** One entry per span, in order: which placeholder replaced it. */
  readonly replacements: ReadonlyArray<{ readonly span: Span; readonly placeholder: string }>
}

/**
 * Replace every span with a placeholder. Reuses placeholders from `mapping`
 * so a conversation stays consistent across messages. Never mutates inputs.
 */
export function anonymize(text: string, spans: readonly Span[], mapping: Mapping): AnonymizeResult {
  const sorted = [...spans].sort((a, b) => a.start - b.start)
  let entries: readonly MappingEntry[] = mapping.entries
  const replacements: Array<{ span: Span; placeholder: string }> = []
  let output = ''
  let cursor = 0

  for (const s of sorted) {
    if (s.start < cursor) continue
    const key = entityKey(s.category, s.text)
    let entry = entries.find((e) => e.key === key) ?? findPersonAlias(s, entries)
    if (!entry) {
      entry = { placeholder: nextPlaceholder(s.category, entries), original: s.text, category: s.category, key }
      entries = [...entries, entry]
    }
    output += text.slice(cursor, s.start) + entry.placeholder
    replacements.push({ span: s, placeholder: entry.placeholder })
    cursor = s.end
  }
  output += text.slice(cursor)
  return { output, mapping: { entries }, replacements }
}
