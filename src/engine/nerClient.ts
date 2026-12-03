import { chunkText, tokensToSpans } from './ner'
import type { Span } from './types'
import type { NerRequest, NerResponse } from '../workers/protocol'

export type ModelStatus =
  | { readonly state: 'off' }
  | { readonly state: 'loading'; readonly progress: number }
  | { readonly state: 'ready' }
  | { readonly state: 'error'; readonly message: string }

type Listener = (status: ModelStatus) => void

/** Thin wrapper around the NER web worker. One instance per page. */
export class NerClient {
  private worker: Worker | null = null
  private status: ModelStatus = { state: 'off' }
  private readonly listeners = new Set<Listener>()
  private nextId = 1
  private readonly pending = new Map<number, (spans: Span[] | Error) => void>()
  private readonly texts = new Map<number, string>()

  getStatus(): ModelStatus {
    return this.status
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private setStatus(status: ModelStatus) {
    this.status = status
    this.listeners.forEach((l) => l(status))
  }

  load(): void {
    if (this.worker) return
    this.setStatus({ state: 'loading', progress: 0 })
    this.worker = new Worker(new URL('../workers/ner.worker.ts', import.meta.url), { type: 'module' })
    this.worker.onmessage = (e: MessageEvent<NerResponse>) => this.handle(e.data)
    this.worker.onerror = (e) => this.fail(e.message || 'Worker failed')
    this.send({ type: 'load' })
  }

  private send(msg: NerRequest) {
    this.worker?.postMessage(msg)
  }

  private fail(message: string) {
    this.setStatus({ state: 'error', message })
    this.worker?.terminate()
    this.worker = null
    this.pending.forEach((resolve) => resolve(new Error(message)))
    this.pending.clear()
    this.texts.clear()
  }

  private handle(msg: NerResponse) {
    if (msg.type === 'progress') {
      this.setStatus({ state: 'loading', progress: msg.total ? msg.loaded / msg.total : 0 })
    } else if (msg.type === 'ready') {
      this.setStatus({ state: 'ready' })
    } else if (msg.type === 'result') {
      const text = this.texts.get(msg.id) ?? ''
      const chunks = chunkText(text)
      const spans = chunks.flatMap((c, i) => tokensToSpans(c.text, msg.tokens[i] ?? [], c.offset))
      this.pending.get(msg.id)?.(spans)
      this.pending.delete(msg.id)
      this.texts.delete(msg.id)
    } else if (msg.type === 'error') {
      if (msg.id !== undefined) {
        this.pending.get(msg.id)?.(new Error(msg.message))
        this.pending.delete(msg.id)
        this.texts.delete(msg.id)
      } else {
        this.fail(msg.message)
      }
    }
  }

  /** Detect names, organisations and places. Resolves to [] when the model is not ready. */
  detect(text: string): Promise<Span[]> {
    if (this.status.state !== 'ready' || !this.worker || !text.trim()) return Promise.resolve([])
    const id = this.nextId++
    this.texts.set(id, text)
    const chunks = chunkText(text).map((c) => c.text)
    return new Promise((resolve, reject) => {
      this.pending.set(id, (result) => (result instanceof Error ? reject(result) : resolve(result)))
      this.send({ type: 'run', id, chunks })
    })
  }
}

/** True when the model files are already in the browser cache (no download needed). */
export async function isModelCached(modelId: string): Promise<boolean> {
  try {
    if (!('caches' in globalThis)) return false
    const cache = await caches.open('transformers-cache')
    const keys = await cache.keys()
    return keys.some((r) => r.url.includes(modelId) && r.url.endsWith('.onnx'))
  } catch {
    return false
  }
}
