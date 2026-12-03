import type { ProgressFn } from './index'
import type { PdfLayout } from './pdfRedact'
import { extractPdfLayout } from './pdfRedact'

export interface PdfExtraction extends PdfLayout {
  /** Original bytes, kept in memory so a redacted copy can be rendered later. */
  readonly data: Uint8Array
}

export async function extractPdf(file: File, onProgress: ProgressFn): Promise<PdfExtraction> {
  const data = new Uint8Array(await file.arrayBuffer())
  return { ...(await extractPdfLayout(data, onProgress)), data }
}
