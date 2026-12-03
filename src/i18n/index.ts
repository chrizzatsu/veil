import { en, type MessageKey, type Messages } from './locales/en'

export interface LanguageInfo {
  readonly code: string
  readonly name: string
  /** Default phone region when nothing better is known. */
  readonly region: string
}

export const LANGUAGES: readonly LanguageInfo[] = [
  { code: 'en', name: 'English', region: 'US' },
  { code: 'de', name: 'Deutsch', region: 'DE' },
  { code: 'es', name: 'Español', region: 'ES' },
  { code: 'fr', name: 'Français', region: 'FR' },
  { code: 'pt', name: 'Português', region: 'BR' },
  { code: 'it', name: 'Italiano', region: 'IT' },
  { code: 'nl', name: 'Nederlands', region: 'NL' },
  { code: 'pl', name: 'Polski', region: 'PL' },
  { code: 'tr', name: 'Türkçe', region: 'TR' },
  { code: 'ja', name: '日本語', region: 'JP' },
  { code: 'zh', name: '中文', region: 'CN' },
  { code: 'hi', name: 'हिन्दी', region: 'IN' },
]

const loaders = import.meta.glob<Record<string, Messages>>(['./locales/*.ts', '!./locales/en.ts'])

export async function loadMessages(code: string): Promise<Messages> {
  if (code === 'en') return en
  const loader = loaders[`./locales/${code}.ts`]
  if (!loader) return en
  try {
    const mod = await loader()
    return { ...en, ...mod[code] }
  } catch {
    return en
  }
}

export function detectLanguage(saved: string | null, browser: readonly string[]): string {
  const supported = new Set(LANGUAGES.map((l) => l.code))
  if (saved && supported.has(saved)) return saved
  for (const tag of browser) {
    const base = tag.toLowerCase().split('-')[0]
    if (supported.has(base)) return base
  }
  return 'en'
}

/** Region from a browser tag like "de-AT" → "AT", else the language default. */
export function detectRegion(code: string, browser: readonly string[]): string {
  for (const tag of browser) {
    const [lang, region] = tag.split('-')
    if (lang?.toLowerCase() === code && region && /^[A-Za-z]{2}$/.test(region)) return region.toUpperCase()
  }
  return LANGUAGES.find((l) => l.code === code)?.region ?? 'US'
}

export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string

export function makeTranslate(messages: Messages): Translate {
  return (key, vars) => {
    const template = messages[key] ?? en[key] ?? key
    if (!vars) return template
    return template.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m))
  }
}

export { en }
export type { MessageKey, Messages }
