import { isPlaceholder } from './anonymize'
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

interface Hit {
  readonly start: number
  readonly end: number
  readonly entry: MappingEntry
  readonly value: string
}

function placeholderHits(text: string, mapping: Mapping, unknown: string[]): Hit[] {
  const byPlaceholder = new Map(mapping.entries.filter((e) => isPlaceholder(e.placeholder)).map((e) => [e.placeholder.toUpperCase(), e]))
  const hits: Hit[] = []
  for (const m of text.matchAll(PLACEHOLDER_RE)) {
    const [whole, open, label, sep, num, close] = m
    const index = m.index ?? 0
    // A bare word like "person 1" in prose is only a placeholder when it is
    // uppercase, underscored or bracketed.
    const looksLikePlaceholder = Boolean(open && close) || (label === label.toUpperCase() && sep === '_')
    if (!looksLikePlaceholder) continue
    const entry = byPlaceholder.get(`[${label.toUpperCase()}_${num}]`)
    if (!entry) {
      if (open && close) unknown.push(whole)
      continue
    }
    // Keep an opening bracket that was not part of the placeholder pair.
    const start = index + (open && !close ? open.length : 0)
    const end = index + whole.length - (close && !open ? close.length : 0)
    hits.push({ start, end, entry, value: entry.original })
  }
  return hits
}

interface FakeKey {
  readonly entry: MappingEntry
  readonly value: string
}

/**
 * Realistic fakes are matched literally (any letter case). For fake person names,
 * a lone first or last name also counts, as long as it is unambiguous.
 */
function fakeLookup(mapping: Mapping): Map<string, FakeKey> {
  const fakes = mapping.entries.filter((e) => !isPlaceholder(e.placeholder))
  const lookup = new Map<string, FakeKey>(fakes.map((e) => [e.placeholder.toLowerCase(), { entry: e, value: e.original }]))
  const originalWords = new Set(mapping.entries.flatMap((e) => e.original.toLowerCase().split(/\s+/)))
  const aliasCount = new Map<string, number>()
  const aliases: Array<[string, FakeKey]> = []
  for (const e of fakes.filter((f) => f.category === 'person')) {
    const fakeParts = e.placeholder.split(/\s+/)
    const realParts = e.original.split(/\s+/)
    if (fakeParts.length < 2) continue
    const pairs: Array<[string, string]> = [
      [fakeParts[0], realParts.length > 1 ? realParts[0] : e.original],
      [fakeParts[fakeParts.length - 1], realParts.length > 1 ? realParts[realParts.length - 1] : e.original],
    ]
    for (const [alias, value] of pairs) {
      const k = alias.toLowerCase()
      aliasCount.set(k, (aliasCount.get(k) ?? 0) + 1)
      aliases.push([k, { entry: e, value }])
    }
  }
  for (const [k, v] of aliases) {
    if (k.length >= 3 && aliasCount.get(k) === 1 && !lookup.has(k) && !originalWords.has(k)) lookup.set(k, v)
  }
  return lookup
}

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function fakeHits(text: string, mapping: Mapping): Hit[] {
  const lookup = fakeLookup(mapping)
  if (lookup.size === 0) return []
  const alt = [...lookup.keys()].sort((a, b) => b.length - a.length).map(escape).join('|')
  const re = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${alt})(?![\\p{L}\\p{N}_])`, 'giu')
  return [...text.matchAll(re)].flatMap((m) => {
    const hit = lookup.get(m[0].toLowerCase())
    const start = m.index ?? 0
    return hit ? [{ start, end: start + m[0].length, entry: hit.entry, value: hit.value }] : []
  })
}

const overlaps = (a: Hit, b: Hit): boolean => a.start < b.end && b.start < a.end

export function restore(text: string, mapping: Mapping): RestoreResult {
  const unknown: string[] = []
  const byPlaceholder = placeholderHits(text, mapping, unknown)
  const fromFakes = fakeHits(text, mapping).filter((f) => !byPlaceholder.some((p) => overlaps(p, f)))
  const hits = [...byPlaceholder, ...fromFakes].sort((a, b) => a.start - b.start)

  const ranges: Array<{ start: number; end: number; entry: MappingEntry }> = []
  let output = ''
  let cursor = 0
  for (const h of hits) {
    output += text.slice(cursor, h.start)
    ranges.push({ start: output.length, end: output.length + h.value.length, entry: h.entry })
    output += h.value
    cursor = h.end
  }
  output += text.slice(cursor)
  return { output, count: hits.length, unknown: [...new Set(unknown)], ranges }
}
