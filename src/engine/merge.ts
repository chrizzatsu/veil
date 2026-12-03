import { CATEGORY_PRIORITY, PRIORITY, type Span } from './types'

function rank(s: Span): number {
  return PRIORITY[s.source] * 100 + CATEGORY_PRIORITY[s.category]
}

const overlaps = (a: Span, b: Span): boolean => a.start < b.end && b.start < a.end

/**
 * Resolve overlapping spans: the stronger source/category wins, ties go to the
 * longer span. Returns a new array sorted by position.
 */
export function mergeSpans(spans: readonly Span[], source?: string): Span[] {
  const ordered = [...spans]
    .filter((s) => s.end > s.start)
    .sort((a, b) => rank(b) - rank(a) || b.end - b.start - (a.end - a.start) || a.start - b.start)
  let kept: Span[] = []
  for (const candidate of ordered) {
    const hit = kept.find((k) => overlaps(k, candidate))
    // A weaker span that reaches past the winner widens it, so no part of
    // either value is left visible (e.g. a hidden word inside an email).
    kept = hit ? kept.map((k) => (k === hit ? union(k, candidate, source) : k)) : [...kept, candidate]
  }
  const sorted = kept.sort((a, b) => a.start - b.start)
  return sorted.reduce<Span[]>((acc, s) => {
    const last = acc[acc.length - 1]
    return last && overlaps(last, s) ? [...acc.slice(0, -1), union(last, s, source)] : [...acc, s]
  }, [])
}

function union(winner: Span, other: Span, source?: string): Span {
  const start = Math.min(winner.start, other.start)
  const end = Math.max(winner.end, other.end)
  if (start === winner.start && end === winner.end) return winner
  const text = source ? source.slice(start, end) : other.end - other.start >= winner.end - winner.start ? other.text : winner.text
  return { ...winner, start, end, text }
}
