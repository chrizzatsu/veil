import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'
import type { ProgressFn } from './index'

GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs'

interface TextItemLike {
  readonly str?: string
  readonly hasEOL?: boolean
}

export async function extractPdf(file: File, onProgress: ProgressFn): Promise<string> {
  const data = new Uint8Array(await file.arrayBuffer())
  const pdf = await getDocument({ data }).promise
  const pages: string[] = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const text = (content.items as TextItemLike[])
      .map((item) => (item.str ?? '') + (item.hasEOL ? '\n' : ''))
      .join('')
      .replace(/[ \t]+\n/g, '\n')
    pages.push(text.trim())
    onProgress(i / pdf.numPages)
  }
  await pdf.cleanup()
  return pages.join('\n\n')
}
