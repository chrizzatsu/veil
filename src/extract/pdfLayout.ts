import type { Span } from '../engine/types'

/** One pdf.js text item: where it sits in the extracted text and on the page (px at scale 1, y down). */
export interface PdfTextItem {
  readonly page: number
  /** Offsets into the extracted text. */
  readonly start: number
  readonly end: number
  readonly str: string
  /** Left edge and baseline in page pixels. */
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export interface PdfBox {
  readonly page: number
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/**
 * Same normalisation as before (drop blanks before a line break, trim) but
 * also returns where each raw character ended up (map[raw index] = new index).
 */
export function normalizeWithMap(raw: string): { text: string; map: number[] } {
  const keep: boolean[] = new Array<boolean>(raw.length).fill(true)
  for (const m of raw.matchAll(/[ \t]+(?=\n)/g)) {
    for (let i = m.index; i < m.index + m[0].length; i++) keep[i] = false
  }
  let first = 0
  while (first < raw.length && (!keep[first] || /\s/.test(raw[first]!))) first++
  let last = raw.length
  while (last > first && (!keep[last - 1] || /\s/.test(raw[last - 1]!))) last--
  const map: number[] = new Array<number>(raw.length + 1).fill(0)
  let text = ''
  for (let i = 0; i <= raw.length; i++) {
    map[i] = text.length
    if (i < raw.length && i >= first && i < last && keep[i]) text += raw[i]
  }
  return { text, map }
}

/** Boxes (page px at scale 1) covering the parts of items that overlap a hidden span. */
export function boxesForSpans(items: readonly PdfTextItem[], spans: readonly Span[]): PdfBox[] {
  const boxes: PdfBox[] = []
  for (const item of items) {
    const len = item.end - item.start
    if (len <= 0) continue
    for (const s of spans) {
      const lo = Math.max(s.start, item.start)
      const hi = Math.min(s.end, item.end)
      if (lo >= hi) continue
      const h = Math.max(item.height, 4)
      boxes.push({
        page: item.page,
        x: item.x + (item.width * (lo - item.start)) / len,
        y: item.y - h,
        width: (item.width * (hi - lo)) / len,
        height: h * 1.3,
      })
    }
  }
  return boxes
}
