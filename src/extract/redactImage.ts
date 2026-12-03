import type { Span } from '../engine/types'
import type { OcrWord } from './index'

/** Words that overlap any hidden span. Pure, so it can be tested. */
export function wordsToCover(words: readonly OcrWord[], spans: readonly Span[]): OcrWord[] {
  return words.filter((w) => spans.some((s) => w.start < s.end && s.start < w.end))
}

/** Draw the image with solid boxes over every hidden word and return a PNG blob. */
export async function redactImage(url: string, words: readonly OcrWord[], spans: readonly Span[]): Promise<Blob> {
  const img = new Image()
  img.src = url
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas not available')
  ctx.drawImage(img, 0, 0)
  ctx.fillStyle = '#0b0b0c'
  const pad = Math.max(2, Math.round(canvas.width / 400))
  for (const w of wordsToCover(words, spans)) {
    ctx.fillRect(w.box.x0 - pad, w.box.y0 - pad, w.box.x1 - w.box.x0 + pad * 2, w.box.y1 - w.box.y0 + pad * 2)
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), 'image/png'),
  )
}
