import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'

// In the browser the worker is served from our own origin (no CDN). Node (tests) keeps pdf.js defaults.
if (typeof window !== 'undefined') GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs'

/** pdf.js transfers the buffer to its worker, so always hand it a copy. */
export function openPdf(data: Uint8Array) {
  return getDocument({ data: data.slice() })
}
