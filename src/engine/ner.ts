import type { Category, Span } from './types'

/** One token as returned by a BERT-style token-classification model. */
export interface NerToken {
  readonly word: string
  readonly entity: string
  readonly score: number
}

const LABEL_TO_CATEGORY: Record<string, Category> = {
  PER: 'person',
  ORG: 'org',
  LOC: 'location',
}

const MIN_SCORE = 0.6

/** Split long text into model-sized chunks at line or sentence breaks. */
export function chunkText(text: string, maxChars = 900): Array<{ readonly offset: number; readonly text: string }> {
  const chunks: Array<{ offset: number; text: string }> = []
  let start = 0
  while (start < text.length) {
    let end = Math.min(start + maxChars, text.length)
    if (end < text.length) {
      const window = text.slice(start, end)
      const cut = Math.max(window.lastIndexOf('\n'), window.lastIndexOf('. '), window.lastIndexOf(' '))
      if (cut > maxChars * 0.5) end = start + cut + 1
    }
    chunks.push({ offset: start, text: text.slice(start, end) })
    start = end
  }
  return chunks
}

interface Located {
  readonly start: number
  readonly end: number
  readonly type: string
  readonly begin: boolean
  readonly score: number
  readonly subword: boolean
}

/** Map tokens back to character offsets by walking the text left to right. */
function locate(text: string, tokens: readonly NerToken[]): Located[] {
  const out: Located[] = []
  let cursor = 0
  for (const t of tokens) {
    const subword = t.word.startsWith('##')
    const piece = subword ? t.word.slice(2) : t.word
    if (!piece || piece === '[UNK]' || piece === '[CLS]' || piece === '[SEP]') continue
    const at = text.indexOf(piece, cursor)
    if (at === -1 || at - cursor > 40) continue
    cursor = at + piece.length
    const [prefix, type] = t.entity.includes('-') ? t.entity.split('-') : ['O', 'O']
    out.push({ start: at, end: cursor, type: type ?? 'O', begin: prefix === 'B', score: t.score, subword })
  }
  return out
}

/** Group located tokens into entity spans (B-/I- tagging plus ## subwords). */
export function tokensToSpans(text: string, tokens: readonly NerToken[], offset = 0): Span[] {
  const located = locate(text, tokens)
  const spans: Span[] = []
  let current: { start: number; end: number; type: string; scores: number[] } | null = null

  const flush = () => {
    if (!current) return
    const category = LABEL_TO_CATEGORY[current.type]
    const score = current.scores.reduce((a, b) => a + b, 0) / current.scores.length
    const value = text.slice(current.start, current.end)
    if (category && score >= MIN_SCORE && /\p{L}{2,}/u.test(value)) {
      spans.push({ start: offset + current.start, end: offset + current.end, text: value, category, source: 'model', score })
    }
    current = null
  }

  for (const tok of located) {
    const continues =
      current !== null &&
      (tok.subword || (tok.type === current.type && !tok.begin)) &&
      tok.start - current.end <= 1
    if (continues && current) {
      current.end = tok.end
      if (!tok.subword) current.scores.push(tok.score)
      continue
    }
    flush()
    if (tok.type !== 'O' && !tok.subword) {
      current = { start: tok.start, end: tok.end, type: tok.type, scores: [tok.score] }
    }
  }
  flush()
  return spans
}
