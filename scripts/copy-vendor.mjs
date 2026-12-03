// Copies the WebAssembly runtimes into public/vendor so the app never loads
// code from a third-party CDN. Runs before dev and build.
import { cpSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const out = join(root, 'public', 'vendor')

function copy(fromDir, toDir, filter) {
  mkdirSync(toDir, { recursive: true })
  for (const file of readdirSync(fromDir).filter(filter)) {
    cpSync(join(fromDir, file), join(toDir, file))
  }
}

copy(join(root, 'node_modules/onnxruntime-web/dist'), join(out, 'ort'), (f) =>
  /^ort-wasm-simd-threaded\.asyncify\.(wasm|mjs)$/.test(f),
)
copy(join(root, 'node_modules/tesseract.js/dist'), join(out, 'tesseract'), (f) => f === 'worker.min.js')
copy(join(root, 'node_modules/tesseract.js-core'), join(out, 'tesseract'), (f) => /lstm\.wasm\.js$/.test(f))
copy(join(root, 'node_modules/pdfjs-dist/build'), join(out, 'pdfjs'), (f) => f === 'pdf.worker.min.mjs')
