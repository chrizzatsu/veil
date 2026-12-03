import { useEffect, useMemo, useState } from 'react'
import type { CountryCode } from 'libphonenumber-js'
import { detectCustom, detectPatterns, isAllowed } from '../../engine/detectors'
import { mergeSpans } from '../../engine/merge'
import type { NerClient } from '../../engine/nerClient'
import type { Span } from '../../engine/types'
import type { Settings } from './useSettings'

interface Input {
  readonly text: string
  readonly settings: Settings
  readonly manualTerms: readonly string[]
  readonly ignored: readonly string[]
  readonly ner: NerClient
  readonly modelReady: boolean
}

/** Rule-based detection runs instantly; the AI model result arrives shortly after. */
export function useDetection({ text, settings, manualTerms, ignored, ner, modelReady }: Input): {
  spans: Span[]
  scanning: boolean
} {
  const [modelSpans, setModelSpans] = useState<{ text: string; spans: Span[] }>({ text: '', spans: [] })
  const [scanning, setScanning] = useState(false)
  const { enabled, customTerms, allowlist, country } = settings

  useEffect(() => {
    if (!modelReady || !text.trim()) {
      setScanning(false)
      return
    }
    let cancelled = false
    const timer = setTimeout(() => {
      setScanning(true)
      ner
        .detect(text)
        .then((spans) => !cancelled && setModelSpans({ text, spans }))
        .catch(() => !cancelled && setModelSpans({ text, spans: [] }))
        .finally(() => !cancelled && setScanning(false))
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(timer)
      setScanning(false)
    }
  }, [text, modelReady, ner])

  const spans = useMemo(() => {
    const allow = [...allowlist, ...ignored]
    const rules = detectPatterns(text, {
      defaultCountry: country as CountryCode,
      customTerms,
      allowlist: allow,
      enabled,
    })
    const manual = detectCustom(text, manualTerms).map((s) => ({ ...s, source: 'manual' as const }))
    const fromModel =
      modelSpans.text === text
        ? modelSpans.spans.filter((s) => enabled[s.category] && !isAllowed(s.text, allow))
        : []
    return mergeSpans([...rules, ...manual, ...fromModel], text)
  }, [text, country, customTerms, allowlist, ignored, enabled, manualTerms, modelSpans])

  return { spans, scanning: scanning && modelReady }
}
