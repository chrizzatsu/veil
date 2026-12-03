import { useEffect, useMemo, useState } from 'react'
import { isModelCached, NerClient, type ModelStatus } from '../../engine/nerClient'
import { NER_MODEL } from '../../workers/protocol'

export function useModel(wanted: boolean): { ner: NerClient; status: ModelStatus; load: () => void } {
  const ner = useMemo(() => new NerClient(), [])
  const [status, setStatus] = useState<ModelStatus>(ner.getStatus())

  useEffect(() => ner.subscribe(setStatus), [ner])

  useEffect(() => {
    if (wanted) {
      ner.load()
      return
    }
    // Already downloaded earlier? Then switch it on silently.
    let cancelled = false
    isModelCached(NER_MODEL).then((cached) => {
      if (cached && !cancelled) ner.load()
    })
    return () => {
      cancelled = true
    }
  }, [wanted, ner])

  return { ner, status, load: () => ner.load() }
}

export async function removeCachedModel(): Promise<void> {
  if ('caches' in globalThis) await caches.delete('transformers-cache')
}
