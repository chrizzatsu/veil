import type { Category, Span, SpanSource } from '../types'

export function span(
  start: number,
  text: string,
  category: Category,
  source: SpanSource = 'pattern',
  score?: number,
): Span {
  return { start, end: start + text.length, text, category, source, score }
}

/** Run a global regex over text and map each match (optionally a capture group) to a span. */
export function regexSpans(
  text: string,
  re: RegExp,
  category: Category,
  opts: { group?: number; validate?: (value: string) => boolean } = {},
): Span[] {
  const out: Span[] = []
  const flags = (re.flags.includes('g') ? re.flags : re.flags + 'g') + (re.flags.includes('d') ? '' : 'd')
  const rx = new RegExp(re.source, flags)
  for (const m of text.matchAll(rx)) {
    const group = opts.group ?? 0
    const value = m[group]
    if (!value || m.index === undefined) continue
    const offset = group === 0 ? 0 : (m.indices?.[group]?.[0] ?? m.index) - m.index
    const trimmed = value.replace(/[\s.,;:]+$/u, '')
    if (!trimmed) continue
    if (opts.validate && !opts.validate(trimmed)) continue
    out.push(span(m.index + offset, trimmed, category))
  }
  return out
}

export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
