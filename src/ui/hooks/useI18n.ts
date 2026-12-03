import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { detectLanguage, en, loadMessages, makeTranslate, type Messages, type Translate } from '../../i18n'

export interface I18n {
  readonly lang: string
  readonly t: Translate
  readonly setLang: (code: string) => void
}

export const I18nContext = createContext<I18n>({ lang: 'en', t: makeTranslate(en), setLang: () => {} })

export const useT = (): I18n => useContext(I18nContext)

export function useI18nState(): I18n {
  const [lang, setLangState] = useState(() =>
    detectLanguage(safeGet('veil.lang'), typeof navigator === 'undefined' ? [] : navigator.languages ?? []),
  )
  const [messages, setMessages] = useState<Messages>(en)

  useEffect(() => {
    let cancelled = false
    loadMessages(lang).then((m) => {
      if (cancelled) return
      setMessages(m)
      document.documentElement.lang = lang
      document.title = m['meta.title']
      setMeta('meta[name="description"]', m['meta.description'])
      setMeta('meta[property="og:title"]', m['meta.title'])
      setMeta('meta[property="og:description"]', m['meta.description'])
    })
    return () => {
      cancelled = true
    }
  }, [lang])

  return useMemo(
    () => ({
      lang,
      t: makeTranslate(messages),
      setLang: (code: string) => {
        safeSet('veil.lang', code)
        setLangState(code)
      },
    }),
    [lang, messages],
  )
}

function setMeta(selector: string, content: string) {
  document.querySelector(selector)?.setAttribute('content', content)
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // ignore
  }
}
