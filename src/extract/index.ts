import type { PdfTextItem } from './pdfLayout'

export interface OcrWord {
  readonly start: number
  readonly end: number
  readonly box: { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }
}

export interface Extracted {
  readonly text: string
  readonly kind: 'text' | 'pdf' | 'docx' | 'image'
  readonly name: string
  /** Only for images: where each word sits, so we can black it out. */
  /** Only for PDFs: original bytes and text positions, to export a redacted copy. */
  readonly pdf?: { readonly data: Uint8Array; readonly items: readonly PdfTextItem[] }
  readonly image?: { readonly url: string; readonly width: number; readonly height: number; readonly words: readonly OcrWord[] }
}

export type ProgressFn = (fraction: number) => void

export const MAX_FILE_BYTES = 50 * 1024 * 1024

const TEXT_EXT = /\.(txt|md|markdown|csv|tsv|json|jsonl|xml|html?|log|ya?ml|ini|env|conf|sql|eml|vcf|ics|js|ts|tsx|jsx|py|rb|go|java|kt|swift|php|cs|c|cpp|h|rs|sh)$/i

export class UnsupportedFileError extends Error {}
export class FileTooLargeError extends Error {}

export async function extractFile(file: File, ocrLang: string, onProgress: ProgressFn = () => {}): Promise<Extracted> {
  if (file.size > MAX_FILE_BYTES) throw new FileTooLargeError(file.name)
  const name = file.name
  const type = file.type

  if (type === 'application/pdf' || /\.pdf$/i.test(name)) {
    const { extractPdf } = await import('./pdf')
    const pdf = await extractPdf(file, onProgress)
    return { text: pdf.text, kind: 'pdf', name, pdf: { data: pdf.data, items: pdf.items } }
  }
  if (/\.docx$/i.test(name) || type.includes('wordprocessingml')) {
    const { extractDocx } = await import('./docx')
    return { text: await extractDocx(file), kind: 'docx', name }
  }
  if (type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(name)) {
    const { extractImage } = await import('./ocr')
    return { ...(await extractImage(file, ocrLang, onProgress)), kind: 'image', name }
  }
  if (type.startsWith('text/') || TEXT_EXT.test(name) || type === 'application/json') {
    return { text: await file.text(), kind: 'text', name }
  }
  throw new UnsupportedFileError(name)
}
