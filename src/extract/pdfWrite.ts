export interface PdfImagePage {
  /** JPEG file bytes. */
  readonly jpeg: Uint8Array
  readonly width: number
  readonly height: number
  /** Page size in PDF points. */
  readonly pointsWidth: number
  readonly pointsHeight: number
}

const enc = new TextEncoder()

/** Minimal PDF 1.4 writer: one full-page JPEG per page, no text, no fonts. */
export function buildImagePdf(pages: readonly PdfImagePage[]): Uint8Array {
  const chunks: Uint8Array[] = []
  const offsets: number[] = []
  let size = 0
  const push = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? enc.encode(part) : part
    chunks.push(bytes)
    size += bytes.length
  }
  const startObj = (n: number) => {
    offsets[n] = size
    push(`${n} 0 obj\n`)
  }

  push('%PDF-1.4\n')
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')
  startObj(1)
  push('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  startObj(2)
  push(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>\nendobj\n`)

  pages.forEach((p, i) => {
    const page = 3 + i * 3
    const content = page + 1
    const image = page + 2
    const draw = `q ${p.pointsWidth} 0 0 ${p.pointsHeight} 0 0 cm /Im0 Do Q`
    startObj(page)
    push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.pointsWidth} ${p.pointsHeight}] ` +
        `/Resources << /XObject << /Im0 ${image} 0 R >> >> /Contents ${content} 0 R >>\nendobj\n`,
    )
    startObj(content)
    push(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream\nendobj\n`)
    startObj(image)
    push(
      `<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB ` +
        `/BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`,
    )
    push(p.jpeg)
    push('\nendstream\nendobj\n')
  })

  const count = 3 + pages.length * 3
  const xref = size
  push(`xref\n0 ${count}\n0000000000 65535 f \n`)
  for (let n = 1; n < count; n++) push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`)
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)

  const out = new Uint8Array(size)
  let at = 0
  for (const c of chunks) {
    out.set(c, at)
    at += c.length
  }
  return out
}
