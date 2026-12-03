import type { NerToken } from '../engine/ner'

export const NER_MODEL = 'Xenova/distilbert-base-multilingual-cased-ner-hrl'
export const NER_DTYPE = 'q8'
/** Approximate one-time download, shown to the user before they opt in. */
export const NER_DOWNLOAD_MB = 136

export type NerRequest =
  | { readonly type: 'load' }
  | { readonly type: 'run'; readonly id: number; readonly chunks: readonly string[] }

export type NerResponse =
  | { readonly type: 'progress'; readonly loaded: number; readonly total: number }
  | { readonly type: 'ready' }
  | { readonly type: 'result'; readonly id: number; readonly tokens: ReadonlyArray<readonly NerToken[]> }
  | { readonly type: 'error'; readonly id?: number; readonly message: string }
