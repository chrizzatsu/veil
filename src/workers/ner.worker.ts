/// <reference lib="webworker" />
import { env, pipeline } from '@huggingface/transformers'
import type { NerToken } from '../engine/ner'
import { NER_DTYPE, NER_MODEL, type NerRequest, type NerResponse } from './protocol'

declare const self: DedicatedWorkerGlobalScope

env.allowLocalModels = false
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = new URL('/vendor/ort/', self.location.origin).href
  env.backends.onnx.wasm.proxy = false
}

type Classifier = (text: string, opts: { ignore_labels: string[] }) => Promise<unknown>

let classifier: Promise<Classifier> | null = null
const fileProgress = new Map<string, { loaded: number; total: number }>()

const post = (msg: NerResponse) => self.postMessage(msg)

function onProgress(info: unknown) {
  const p = info as { status?: string; file?: string; loaded?: number; total?: number }
  if (p.status !== 'progress' || !p.file || !p.total) return
  fileProgress.set(p.file, { loaded: p.loaded ?? 0, total: p.total })
  let loaded = 0
  let total = 0
  for (const f of fileProgress.values()) {
    loaded += f.loaded
    total += f.total
  }
  post({ type: 'progress', loaded, total })
}

function load(): Promise<Classifier> {
  classifier ??= pipeline('token-classification', NER_MODEL, {
    dtype: NER_DTYPE,
    device: 'wasm',
    progress_callback: onProgress,
  }).then((p) => p as unknown as Classifier)
  return classifier
}

function toTokens(raw: unknown): NerToken[] {
  if (!Array.isArray(raw)) return []
  return raw.map((r) => {
    const t = r as { word?: string; entity?: string; score?: number }
    return { word: String(t.word ?? ''), entity: String(t.entity ?? 'O'), score: Number(t.score ?? 0) }
  })
}

self.onmessage = async (event: MessageEvent<NerRequest>) => {
  const msg = event.data
  try {
    const run = await load()
    if (msg.type === 'load') {
      post({ type: 'ready' })
      return
    }
    const tokens: NerToken[][] = []
    for (const chunk of msg.chunks) {
      tokens.push(chunk.trim() ? toTokens(await run(chunk, { ignore_labels: [] })) : [])
    }
    post({ type: 'result', id: msg.id, tokens })
  } catch (error: unknown) {
    classifier = null
    post({ type: 'error', id: msg.type === 'run' ? msg.id : undefined, message: error instanceof Error ? error.message : String(error) })
  }
}
