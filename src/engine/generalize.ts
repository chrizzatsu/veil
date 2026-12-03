import type { Span } from './types'

const MAX_AGE = 120

const AGE_PATTERNS: readonly RegExp[] = [
  // "52-year-old", "52 Jahre alt", "52-jährig", "52 yo"
  /(?<![\d.,/-])(\d{1,3})(?=[\s-]*(?:jährig\w*|jahre?n?\s+alt|years?[\s-]*old|yrs?[\s-]*old|yo\b|y\/o))/giu,
  // "52 Jahre" (but not "5 Jahre Erfahrung")
  /(?<![\d.,/-])(\d{1,3})(?=\s+Jahre\b(?!\s+(?:Erfahrung|Berufserfahrung|lang|später|zuvor|her|Garantie|Laufzeit|Haft|Frist|Zeit|Kündigung|Betriebszugehörigkeit)))/gu,
  // "age 52", "aged 52", "Alter: 52", "Alter von 52", "âge: 52", "edad 52"
  /\b(?:age|aged|alter|âge|edad|età|leeftijd|wiek|yaş)\b[\s:]*(?:von\s+|of\s+)?(\d{1,3})(?!\d|[.,]\d|[/-]|\s*(?:%|€|\$|£))/giu,
  // "52 ans", "52 años", "52 anni", "52 anos", "52 jaar", "52 lat(a)", "52歳", "52 yaşında"
  /(?<![\d.,/-])(\d{1,3})\s*(?:ans|años|anni|anos|jaar|lata|lat|yaşında|歳|岁|साल)(?![\p{L}])(?!\s*(?:d['’]|de\s|di\s|of\s))/giu,
]

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

function validDate(y: number, m: number, d: number): boolean {
  return y >= 1000 && y <= 2999 && m >= 1 && m <= 12 && d >= 1 && d <= DAYS_IN_MONTH[m - 1]
}

const monthYear = (lang: string, y: number, m: number): string => {
  const opts: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric', timeZone: 'UTC' }
  const at = Date.UTC(y, m - 1, 1)
  try {
    return new Intl.DateTimeFormat(lang, opts).format(at)
  } catch {
    return new Intl.DateTimeFormat('en', opts).format(at)
  }
}

const decade = (age: number): string => `${Math.floor(age / 10) * 10}–${Math.floor(age / 10) * 10 + 9}`

function agesIn(text: string): Span[] {
  return AGE_PATTERNS.flatMap((re) =>
    [...text.matchAll(new RegExp(re.source, re.flags + 'd'))].flatMap((m) => {
      const age = Number(m[1])
      const range = m.indices?.[1]
      if (!range || age > MAX_AGE) return []
      return [{ start: range[0], end: range[1], text: m[1], category: 'custom' as const, source: 'pattern' as const, replacement: decade(age) }]
    }),
  )
}

type DateOrder = 'dmy' | 'mdy' | 'ymd'

function datesIn(text: string, lang: string): Span[] {
  const forms: ReadonlyArray<[RegExp, DateOrder]> = [
    [/(?<![\d.])(\d{1,2})\.(\d{1,2})\.(\d{4})(?!\d)/g, 'dmy'],
    [/(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/g, 'ymd'],
    [/(?<![\d/])(\d{1,2})\/(\d{1,2})\/(\d{4})(?!\d)/g, lang === 'en' ? 'mdy' : 'dmy'],
  ]
  return forms.flatMap(([re, order]) =>
    [...text.matchAll(re)].flatMap((m) => {
      const [a, b, c] = [Number(m[1]), Number(m[2]), Number(m[3])]
      let [y, mo, d] = order === 'dmy' ? [c, b, a] : order === 'mdy' ? [c, a, b] : [a, b, c]
      // Slash dates are ambiguous: if the "month" cannot be one, swap.
      if (!validDate(y, mo, d) && order !== 'ymd' && m[0].includes('/')) [mo, d] = [d, mo]
      if (!validDate(y, mo, d) || m.index === undefined) return []
      return [
        { start: m.index, end: m.index + m[0].length, text: m[0], category: 'custom' as const, source: 'pattern' as const, replacement: monthYear(lang, y, mo) },
      ]
    }),
  )
}

/** Spans that carry a coarser replacement: ages → decade, full dates → month + year. */
export function detectGeneralizable(text: string, lang: string): Span[] {
  const all = [...agesIn(text), ...datesIn(text, lang)].sort((a, b) => a.start - b.start)
  return all.filter((s, i) => i === 0 || s.start >= all[i - 1].end)
}
