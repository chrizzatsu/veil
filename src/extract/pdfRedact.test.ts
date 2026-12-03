// @vitest-environment node
import { createCanvas } from '@napi-rs/canvas'
import { describe, expect, it } from 'vitest'
import type { Span } from '../engine/types'
import { buildImagePdf } from './pdfWrite'
import { boxesForSpans, normalizeWithMap, type PdfTextItem } from './pdfLayout'
import { extractPdfLayout, redactPdf, type CanvasLike } from './pdfRedact'

/** A tiny real PDF with selectable text (Helvetica), one line per page. */
function makeTextPdf(lines: readonly string[]): Uint8Array {
  const objs: string[] = []
  const n = lines.length
  objs.push('<< /Type /Catalog /Pages 2 0 R >>')
  objs.push(`<< /Type /Pages /Kids [${lines.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${n} >>`)
  objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
  lines.forEach((line, i) => {
    const stream = `BT /F1 16 Tf 72 700 Td (${line}) Tj ET`
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`)
    objs.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`)
  })
  let out = '%PDF-1.4\n'
  const offsets: number[] = []
  objs.forEach((o, i) => {
    offsets.push(out.length)
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = out.length
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new TextEncoder().encode(out)
}

const nodeCanvas = (w: number, h: number): CanvasLike => {
  const c = createCanvas(w, h)
  return {
    width: w,
    height: h,
    getContext: () => c.getContext('2d') as unknown as CanvasRenderingContext2D,
    toJpeg: async () => new Uint8Array(await c.encode('jpeg', 85)),
    raw: c,
  }
}

describe('normalizeWithMap', () => {
  it('matches the extractor normalisation and maps raw offsets', () => {
    const raw = '  Hi  \nthere\t\nyou'
    const { text, map } = normalizeWithMap(raw)
    expect(text).toBe(raw.replace(/[ \t]+\n/g, '\n').trim())
    expect(text).toBe('Hi\nthere\nyou')
    expect(text[map[raw.indexOf('there')]!]).toBe('t')
  })
})

describe('boxesForSpans', () => {
  const item: PdfTextItem = { page: 0, start: 10, end: 20, str: '0123456789', x: 100, y: 200, width: 100, height: 20 }
  it('covers only the overlapping part of an item proportionally', () => {
    const spans: Span[] = [{ start: 12, end: 15, text: '234', category: 'person', source: 'manual' }]
    const [box] = boxesForSpans([item], spans)
    expect(box!.page).toBe(0)
    expect(box!.x).toBeCloseTo(120)
    expect(box!.width).toBeCloseTo(30)
    expect(box!.y).toBeLessThan(200)
  })
  it('ignores items outside any span', () => {
    expect(boxesForSpans([item], [{ start: 0, end: 5, text: 'x', category: 'person', source: 'manual' }])).toEqual([])
  })
})

describe('buildImagePdf', () => {
  it('writes a valid PDF containing only images', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9])
    const pdf = new TextDecoder('latin1').decode(buildImagePdf([{ jpeg, width: 10, height: 20, pointsWidth: 5, pointsHeight: 10 }]))
    expect(pdf.startsWith('%PDF-1.4')).toBe(true)
    expect(pdf).toContain('/DCTDecode')
    expect(pdf).toContain('/MediaBox [0 0 5 10]')
    expect(pdf).not.toContain('/Font')
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true)
  })
})

describe('redactPdf (real PDF through pdf.js)', () => {
  const secretLine = 'Contact Maximilian Mustermann at DE89370400440532013000'
  it('extracts text with item geometry', async () => {
    const layout = await extractPdfLayout(makeTextPdf([secretLine]))
    expect(layout.text).toContain('Maximilian Mustermann')
    expect(layout.items.length).toBeGreaterThan(0)
    expect(layout.items[0]!.width).toBeGreaterThan(50)
  })

  it('outputs an image-only PDF with none of the sensitive strings and no text layer', async () => {
    const data = makeTextPdf([secretLine, 'Second page secret Hunter2Password'])
    const layout = await extractPdfLayout(data)
    const spans: Span[] = ['Maximilian Mustermann', 'DE89370400440532013000', 'Hunter2Password'].map((s) => {
      const start = layout.text.indexOf(s)
      return { start, end: start + s.length, text: s, category: 'person', source: 'manual' } as Span
    })
    expect(spans.map((s) => s.start >= 0), JSON.stringify(layout.text)).toEqual([true, true, true])
    const out = await redactPdf(data, layout.items, spans, { createCanvas: nodeCanvas, scale: 1.5 })
    const raw = new TextDecoder('latin1').decode(out)
    for (const s of ['Maximilian', 'Mustermann', 'DE89', 'Hunter2', 'Contact', 'Helvetica']) expect(raw).not.toContain(s)
    expect(raw).not.toContain('/Font')
    // pdf.js finds no text at all in the result
    const again = await extractPdfLayout(out)
    expect(again.text.trim()).toBe('')
    expect((raw.match(/\/Type \/Page\b/g) ?? []).length).toBe(2)
  })

  it('paints black boxes where the secret was', async () => {
    const data = makeTextPdf([secretLine])
    const layout = await extractPdfLayout(data)
    const s = 'Mustermann'
    const start = layout.text.indexOf(s)
    const spans: Span[] = [{ start, end: start + s.length, text: s, category: 'person', source: 'manual' }]
    let page: CanvasLike | undefined
    await redactPdf(data, layout.items, spans, {
      createCanvas: (w, h) => (page = nodeCanvas(w, h)),
      scale: 1,
    })
    const box = boxesForSpans(layout.items, spans)[0]!
    const ctx = page!.getContext('2d')
    const px = ctx.getImageData(Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2), 1, 1).data
    expect(px[0]! + px[1]! + px[2]!).toBeLessThan(60)
  })
})

describe('extractPdf (File wrapper)', () => {
  it('returns text, positions and the original bytes', async () => {
    const { extractPdf } = await import('./pdf')
    const bytes = makeTextPdf(['Hello Veil'])
    const out = await extractPdf(new File([bytes as BlobPart], 'a.pdf'), () => {})
    expect(out.text).toContain('Hello Veil')
    expect(out.data.length).toBe(bytes.length)
    expect(out.items.length).toBeGreaterThan(0)
  })
})
