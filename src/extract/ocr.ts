import { createWorker } from 'tesseract.js'
import type { OcrWord, ProgressFn } from './index'

/** UI language → Tesseract language pack. English is always added. */
const TESS_LANG: Record<string, string> = {
  en: 'eng', de: 'deu', es: 'spa', fr: 'fra', pt: 'por', it: 'ita', nl: 'nld',
  pl: 'pol', tr: 'tur', ja: 'jpn', zh: 'chi_sim', hi: 'hin',
}

interface BBox { x0: number; y0: number; x1: number; y1: number }
interface WordLike { text: string; bbox: BBox }
interface LineLike { words: WordLike[] }
interface ParagraphLike { lines: LineLike[] }
interface BlockLike { paragraphs: ParagraphLike[] }

async function imageSize(url: string): Promise<{ width: number; height: number }> {
  const img = new Image()
  img.src = url
  await img.decode()
  return { width: img.naturalWidth, height: img.naturalHeight }
}

export async function extractImage(
  file: File,
  uiLang: string,
  onProgress: ProgressFn,
): Promise<{ text: string; image: { url: string; width: number; height: number; words: OcrWord[] } }> {
  const langs = [...new Set(['eng', TESS_LANG[uiLang] ?? 'eng'])]
  const worker = await createWorker(langs, 1, {
    workerPath: '/vendor/tesseract/worker.min.js',
    corePath: '/vendor/tesseract/',
    workerBlobURL: false,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') onProgress(0.3 + m.progress * 0.7)
      else onProgress(Math.min(0.3, m.progress * 0.3))
    },
  })
  try {
    const url = URL.createObjectURL(file)
    const { data } = await worker.recognize(file, {}, { blocks: true })
    const words: OcrWord[] = []
    let text = ''
    for (const block of (data.blocks ?? []) as unknown as BlockLike[]) {
      for (const para of block.paragraphs) {
        for (const line of para.lines) {
          line.words.forEach((w, i) => {
            if (i > 0) text += ' '
            words.push({ start: text.length, end: text.length + w.text.length, box: w.bbox })
            text += w.text
          })
          text += '\n'
        }
        text += '\n'
      }
    }
    return { text: text.trim(), image: { url, ...(await imageSize(url)), words } }
  } finally {
    await worker.terminate()
  }
}
