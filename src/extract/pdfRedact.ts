import { Util } from 'pdfjs-dist'
import type { Span } from '../engine/types'
import { boxesForSpans, normalizeWithMap, type PdfTextItem } from './pdfLayout'
import { openPdf } from './pdfjs'
import { buildImagePdf, type PdfImagePage } from './pdfWrite'

interface TextItemLike {
  readonly str?: string
  readonly hasEOL?: boolean
  readonly transform?: number[]
  readonly width?: number
  readonly height?: number
}

export interface PdfLayout {
  readonly text: string
  readonly items: readonly PdfTextItem[]
}

/** Text plus the position of every text item, so hidden spans can be blacked out later. */
export async function extractPdfLayout(data: Uint8Array, onProgress: (fraction: number) => void = () => {}): Promise<PdfLayout> {
  const pdf = await openPdf(data).promise
  const pageTexts: string[] = []
  const items: PdfTextItem[] = []
  let offset = 0
  for (let p = 0; p < pdf.numPages; p++) {
    const page = await pdf.getPage(p + 1)
    const viewport = page.getViewport({ scale: 1 })
    const content = await page.getTextContent()
    let raw = ''
    const pending: Array<{ rawStart: number; rawEnd: number; item: TextItemLike }> = []
    for (const item of content.items as TextItemLike[]) {
      const str = item.str ?? ''
      pending.push({ rawStart: raw.length, rawEnd: raw.length + str.length, item })
      raw += str + (item.hasEOL ? '\n' : '')
    }
    const { text, map } = normalizeWithMap(raw)
    const base = pageTexts.length > 0 ? offset + 2 : offset
    for (const { rawStart, rawEnd, item } of pending) {
      if (!item.str || !item.transform) continue
      const m = Util.transform(viewport.transform, item.transform)
      items.push({
        page: p,
        start: base + map[rawStart]!,
        end: base + map[rawEnd]!,
        str: item.str,
        x: m[4]!,
        y: m[5]!,
        width: (item.width ?? 0) * viewport.scale,
        height: Math.hypot(m[2]!, m[3]!),
      })
    }
    pageTexts.push(text)
    offset = base + text.length
    onProgress((p + 1) / pdf.numPages)
  }
  await pdf.cleanup()
  return { text: pageTexts.join('\n\n'), items }
}

/** Canvas as needed here, so it works with a DOM canvas in the browser and a Node canvas in tests. */
export interface CanvasLike {
  readonly width: number
  readonly height: number
  getContext(type: '2d'): CanvasRenderingContext2D
  toJpeg(): Promise<Uint8Array>
  /** The native canvas object handed to pdf.js. */
  readonly raw: unknown
}

export interface RedactOptions {
  readonly createCanvas: (width: number, height: number) => CanvasLike
  /** Render scale; 2 is sharp enough for reading. */
  readonly scale?: number
}

/**
 * Renders every page to an image, paints solid black boxes over the hidden
 * spans and writes an image-only PDF, so no text of the original survives.
 */
export async function redactPdf(
  data: Uint8Array,
  items: readonly PdfTextItem[],
  spans: readonly Span[],
  options: RedactOptions,
): Promise<Uint8Array> {
  const scale = options.scale ?? 2
  const boxes = boxesForSpans(items, spans)
  const task = openPdf(data)
  const pdf = await task.promise
  const pages: PdfImagePage[] = []
  for (let p = 0; p < pdf.numPages; p++) {
    const page = await pdf.getPage(p + 1)
    const viewport = page.getViewport({ scale })
    const width = Math.ceil(viewport.width)
    const height = Math.ceil(viewport.height)
    const canvas = options.createCanvas(width, height)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    await page.render({ canvasContext: ctx, canvas: canvas.raw as HTMLCanvasElement, viewport }).promise
    ctx.fillStyle = '#000000'
    const pad = 2 * scale
    for (const b of boxes.filter((x) => x.page === p)) {
      ctx.fillRect(b.x * scale - pad, b.y * scale - pad, b.width * scale + pad * 2, b.height * scale + pad * 2)
    }
    const unit = page.getViewport({ scale: 1 })
    pages.push({ jpeg: await canvas.toJpeg(), width, height, pointsWidth: unit.width, pointsHeight: unit.height })
    page.cleanup()
  }
  await task.destroy()
  return buildImagePdf(pages)
}

/** Browser canvas for redactPdf. */
export function domCanvas(width: number, height: number): CanvasLike {
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  return {
    width,
    height,
    getContext: () => {
      const ctx = el.getContext('2d')
      if (!ctx) throw new Error('Canvas not available')
      return ctx
    },
    toJpeg: () =>
      new Promise((resolve, reject) =>
        el.toBlob(
          (b) => (b ? void b.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)), reject) : reject(new Error('Export failed'))),
          'image/jpeg',
          0.9,
        ),
      ),
    raw: el,
  }
}
