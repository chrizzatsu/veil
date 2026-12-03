import { CITIES, EMAIL_DOMAINS, FIRST_NAMES, LAST_NAMES, LEGAL_SUFFIX, ORG_NAMES, ORG_NOUNS, STREETS } from './fakeData'
import { IBAN_LENGTHS } from './detectors/finance'
import type { Category } from './types'

/** Random integer in [0, n). Uses the browser's CSPRNG so fakes cannot be derived from the original. */
function rnd(n: number): number {
  const buf = new Uint32Array(1)
  globalThis.crypto.getRandomValues(buf)
  return buf[0] % n
}

const pick = <T>(list: readonly T[]): T => list[rnd(list.length)]
const digit = (min = 0): string => String(min + rnd(10 - min))
const digits = (n: number): string => Array.from({ length: n }, () => digit()).join('')
const ascii = (s: string): string =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]/gi, '').toLowerCase()

function mod97(numeric: string): number {
  let rest = 0
  for (const ch of numeric) rest = (rest * 10 + Number(ch)) % 97
  return rest
}

const toNumeric = (s: string): string => [...s].map((c) => (/[A-Z]/.test(c) ? String(c.charCodeAt(0) - 55) : c)).join('')

function fakeIban(original: string): string | null {
  const compact = original.replace(/[\s-]/g, '').toUpperCase()
  const country = compact.slice(0, 2)
  const length = IBAN_LENGTHS[country]
  if (!length) return null
  const bban = digits(length - 4)
  const check = String(98 - mod97(toNumeric(`${bban}${country}00`))).padStart(2, '0')
  const iban = `${country}${check}${bban}`
  return /\s/.test(original) ? (iban.match(/.{1,4}/g) ?? [iban]).join(' ') : iban
}

function luhnCheckDigit(body: string): string {
  let sum = 0
  for (let i = 0; i < body.length; i++) {
    let d = Number(body[body.length - 1 - i])
    if (i % 2 === 0) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
  }
  return String((10 - (sum % 10)) % 10)
}

/** Put `values` into the digit slots of `template`, keeping every other character. */
function fillDigits(template: string, values: string): string {
  let i = 0
  return template.replace(/\d/g, () => values[i++])
}

function fakeCard(original: string): string | null {
  const n = original.replace(/\D/g, '').length
  if (n < 13 || n > 19) return null
  const body = original.replace(/\D/g, '')[0] + digits(n - 2)
  return fillDigits(original, body + luhnCheckDigit(body))
}

function fakePhone(original: string): string {
  const all = original.replace(/\D/g, '')
  const keep = original.startsWith('+') ? (/^\+[17]/.test(original) ? 1 : 2) : original.startsWith('00') ? 4 : original.startsWith('0') ? 1 : 0
  const prefix = all.slice(0, keep)
  const rest = digits(all.length - keep)
  const body = prefix + (keep > 0 && rest.startsWith('0') ? digit(1) + rest.slice(1) : rest)
  return fillDigits(original, body)
}

function fakePerson(): string {
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`
}

function fakeOrg(original: string): string {
  const suffix = LEGAL_SUFFIX.exec(original.trim())?.[1]
  const name = `${pick(ORG_NAMES)} ${pick(ORG_NOUNS)}`
  return suffix ? `${name} ${suffix}` : name
}

function fakeEmail(): string {
  const local = `${ascii(pick(FIRST_NAMES))}.${ascii(pick(LAST_NAMES))}`
  return `${local}@${pick(EMAIL_DOMAINS)}`
}

function fakeIp(original: string): string | null {
  if (original.includes(':')) return null
  if (/^10\./.test(original)) return `10.${rnd(256)}.${rnd(256)}.${1 + rnd(254)}`
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(original)) return `172.${16 + rnd(16)}.${rnd(256)}.${1 + rnd(254)}`
  if (/^192\.168\./.test(original)) return `192.168.${rnd(256)}.${1 + rnd(254)}`
  return `${pick(['203.0.113', '198.51.100', '192.0.2'])}.${1 + rnd(254)}`
}

function fakeUrl(original: string): string {
  const scheme = /^https?:\/\//i.exec(original)?.[0] ?? ''
  return `${scheme}${ascii(pick(ORG_NAMES))}${rnd(90) + 10}.example.org`
}

/** Same shape as the original: digits stay digits, letters stay letters (case kept). */
function fakeId(original: string): string {
  return [...original]
    .map((c) => (/\d/.test(c) ? digit() : /[A-Z]/.test(c) ? String.fromCharCode(65 + rnd(26)) : /[a-z]/.test(c) ? String.fromCharCode(97 + rnd(26)) : c))
    .join('')
}

function generate(category: Category, original: string): string | null {
  switch (category) {
    case 'person':
      return fakePerson()
    case 'org':
      return fakeOrg(original)
    case 'email':
      return fakeEmail()
    case 'phone':
      return fakePhone(original)
    case 'iban':
      return fakeIban(original)
    case 'card':
      return fakeCard(original)
    case 'location':
      return pick(CITIES)
    case 'address':
      return `${pick(STREETS)} ${1 + rnd(120)}`
    case 'ip':
      return fakeIp(original)
    case 'url':
      return fakeUrl(original)
    case 'id':
      return /\d/.test(original) ? fakeId(original) : null
    default:
      // Secrets and your own words stay placeholders: a lookalike key would only confuse.
      return null
  }
}

export interface FakeContext {
  /** Lower-cased strings a fake must never equal (originals, other fakes). */
  readonly taken: ReadonlySet<string>
  /** The whole input; a fake must not occur anywhere in it. */
  readonly text: string
}

const wordIn = (haystack: string, word: string): boolean =>
  new RegExp(`(?<![\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(haystack)

function isFresh(candidate: string, category: Category, original: string, ctx: FakeContext): boolean {
  const lower = candidate.toLowerCase()
  if (lower === original.toLowerCase() || ctx.taken.has(lower)) return false
  if (ctx.text.toLowerCase().includes(lower)) return false
  // A name part must not match a real word of the input either: restore treats it as an alias.
  return category !== 'person' || !candidate.split(' ').some((part) => wordIn(ctx.text, part) || ctx.taken.has(part.toLowerCase()))
}

/** A believable fake for `original`, or null when this kind of value has none (use a placeholder). */
export function makeFake(category: Category, original: string, ctx: FakeContext): string | null {
  for (let attempt = 0; attempt < 60; attempt++) {
    const candidate = generate(category, original)
    if (candidate === null) return null
    if (isFresh(candidate, category, original, ctx)) return candidate
  }
  return null
}
