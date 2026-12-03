import type { Span } from '../types'
import { span } from './util'

export const IBAN_LENGTHS: Record<string, number> = {
  AD: 24, AE: 23, AL: 28, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BR: 29, BY: 28, CH: 21, CR: 22,
  CY: 28, CZ: 24, DE: 22, DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18, FO: 18, FR: 27, GB: 22, GE: 22,
  GI: 23, GL: 18, GR: 27, GT: 28, HR: 21, HU: 28, IE: 22, IL: 23, IQ: 23, IS: 26, IT: 27, JO: 30, KW: 30,
  KZ: 20, LB: 28, LC: 32, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27, MD: 24, ME: 22, MK: 19, MR: 27, MT: 31,
  MU: 30, NL: 18, NO: 15, PK: 24, PL: 28, PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, SA: 24, SC: 31, SE: 24,
  SI: 19, SK: 24, SM: 27, ST: 25, SV: 28, TL: 23, TN: 24, TR: 26, UA: 29, VA: 22, VG: 24, XK: 20,
}

export function isValidIban(raw: string): boolean {
  const iban = raw.replace(/[\s-]/g, '').toUpperCase()
  const expected = IBAN_LENGTHS[iban.slice(0, 2)]
  if (!expected || iban.length !== expected) return false
  const rearranged = iban.slice(4) + iban.slice(0, 4)
  let remainder = 0
  for (const ch of rearranged) {
    const code = ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch
    for (const digit of code) remainder = (remainder * 10 + Number(digit)) % 97
  }
  return remainder === 1
}

export function isLuhnValid(raw: string): boolean {
  const digits = raw.replace(/\D/g, '')
  if (digits.length < 13 || digits.length > 19) return false
  if (/^(\d)\1+$/.test(digits)) return false
  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i])
    if (i % 2 === 1) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
  }
  return sum % 10 === 0
}

const IBAN_START = /(?<![A-Za-z0-9])([A-Za-z]{2})\d{2}/g
const CARD_START = /(?<!\d)\d(?:[ -]?\d){12,18}/g

/**
 * Walk from `start`, collecting `count` characters that match `isChar`, allowing
 * single spaces or dashes between them. Returns the end index or -1.
 */
function takeChars(text: string, start: number, count: number, isChar: (c: string) => boolean): number {
  let i = start
  let taken = 0
  while (i < text.length && taken < count) {
    const c = text[i]
    if (isChar(c)) {
      taken++
      i++
    } else if ((c === ' ' || c === '-') && taken > 0 && isChar(text[i + 1] ?? '')) {
      i++
    } else {
      break
    }
  }
  return taken === count ? i : -1
}

const isAlnum = (c: string): boolean => /[A-Za-z0-9]/.test(c)
const isDigit = (c: string): boolean => c >= '0' && c <= '9'

export function detectIbans(text: string): Span[] {
  const out: Span[] = []
  for (const m of text.matchAll(IBAN_START)) {
    const start = m.index ?? 0
    const length = IBAN_LENGTHS[m[1].toUpperCase()]
    if (!length) continue
    const end = takeChars(text, start, length, isAlnum)
    if (end === -1 || isAlnum(text[end] ?? '')) continue
    const value = text.slice(start, end)
    if (isValidIban(value)) out.push(span(start, value, 'iban'))
  }
  return out
}

/** Try the longest Luhn-valid prefix (19 → 13 digits), so trailing numbers like "12/25" don't hide a card. */
export function detectCards(text: string): Span[] {
  const out: Span[] = []
  for (const m of text.matchAll(CARD_START)) {
    const start = m.index ?? 0
    for (let digits = 19; digits >= 13; digits--) {
      const end = takeChars(text, start, digits, isDigit)
      if (end === -1 || isDigit(text[end] ?? '')) continue
      const value = text.slice(start, end)
      if (isLuhnValid(value)) {
        out.push(span(start, value, 'card'))
        break
      }
    }
  }
  return out
}
