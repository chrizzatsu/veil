import { CATEGORY_PRIORITY, PRIORITY, type Span } from './types'

function rank(s: Span): number {
  return PRIORITY[s.source] * 100 + CATEGORY_PRIORITY[s.category]
}

const overlaps = (a: Span, b: Span): boolean => a.start < b.end && b.start < a.end

/**
 * Resolve overlapping spans: the stronger source/category wins, ties go to the
 * longer span. Returns a new array sorted by position.
 */
export function mergeSpans(spans: readonly Span[]): Span[] {
  const ordered = [...spans]
    .filter((s) => s.end > s.start)
    .sort((a, b) => rank(b) - rank(a) || b.end - b.start - (a.end - a.start) || a.start - b.start)
  const kept: Span[] = []
  for (const candidate of ordered) {
    if (!kept.some((k) => overlaps(k, candidate))) kept.push(candidate)
  }
  return kept.sort((a, b) => a.start - b.start)
}
