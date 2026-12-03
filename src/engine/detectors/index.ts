import type { CountryCode } from 'libphonenumber-js'
import type { Category, Span } from '../types'
import { detectEmails, detectIps, detectPhones, detectUrls } from './contact'
import { detectCards, detectIbans } from './finance'
import { detectIds } from './ids'
import { detectAddresses, detectPeople } from './people'
import { detectSecrets } from './secrets'
import { detectPreset, presetEnabled, type PresetId } from '../presets'
import { escapeRegExp, regexSpans } from './util'

export interface DetectOptions {
  readonly defaultCountry?: CountryCode
  readonly customTerms?: readonly string[]
  readonly allowlist?: readonly string[]
  readonly enabled?: Partial<Record<Category, boolean>>
  readonly presets?: readonly PresetId[]
}

export const DEFAULT_ENABLED: Record<Category, boolean> = {
  person: true,
  org: true,
  location: true,
  address: true,
  email: true,
  phone: true,
  iban: true,
  card: true,
  id: true,
  ip: true,
  url: false,
  secret: true,
  custom: true,
}

export function detectCustom(text: string, terms: readonly string[]): Span[] {
  const cleaned = [...new Set(terms.map((t) => t.trim()).filter((t) => t.length > 1))]
  if (cleaned.length === 0) return []
  cleaned.sort((a, b) => b.length - a.length)
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${cleaned.map(escapeRegExp).join('|')})(?![\\p{L}\\p{N}])`, 'giu')
  return regexSpans(text, re, 'custom').map((s) => ({ ...s, source: 'custom' as const }))
}

export function isAllowed(value: string, allowlist: readonly string[]): boolean {
  const v = value.trim().toLowerCase()
  return allowlist.some((a) => a.trim().toLowerCase() === v)
}

/** All rule-based detectors (everything except the optional on-device AI model). */
export function detectPatterns(text: string, opts: DetectOptions = {}): Span[] {
  const presets = opts.presets ?? []
  const enabled = { ...DEFAULT_ENABLED, ...opts.enabled, ...presetEnabled(presets) }
  const runs: ReadonlyArray<[Category, () => Span[]]> = [
    ['secret', () => detectSecrets(text)],
    ['email', () => detectEmails(text)],
    ['url', () => detectUrls(text)],
    ['iban', () => detectIbans(text)],
    ['card', () => detectCards(text)],
    ['phone', () => detectPhones(text, opts.defaultCountry)],
    ['ip', () => detectIps(text)],
    ['id', () => detectIds(text)],
    ['person', () => detectPeople(text)],
    ['address', () => detectAddresses(text)],
    ['custom', () => detectCustom(text, opts.customTerms ?? [])],
  ]
  const allowlist = opts.allowlist ?? []
  return runs
    .filter(([category]) => enabled[category])
    .flatMap(([, run]) => run())
    .concat(detectPreset(text, presets))
    .filter((s) => !isAllowed(s.text, allowlist))
}
