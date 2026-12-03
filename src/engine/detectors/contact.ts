import { findNumbers, type CountryCode } from 'libphonenumber-js/max'
import type { Span } from '../types'
import { regexSpans, span } from './util'

const EMAIL_RE = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu
const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"'`)\]]+/gi
const IPV4_RE = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g
const IPV6_RE = /\b(?:[A-Fa-f0-9]{1,4}:){7}[A-Fa-f0-9]{1,4}\b|\b(?:[A-Fa-f0-9]{1,4}:){1,6}:(?:[A-Fa-f0-9]{1,4}:?){1,6}\b/g

export function detectEmails(text: string): Span[] {
  return regexSpans(text, EMAIL_RE, 'email')
}

export function detectUrls(text: string): Span[] {
  return regexSpans(text, URL_RE, 'url')
}

export function detectIps(text: string): Span[] {
  const v4 = regexSpans(text, IPV4_RE, 'ip').filter((s) => {
    const before = text[s.start - 1]
    const after = text[s.end]
    return before !== '.' && after !== '.' && !/\d/.test(after ?? '')
  })
  return [...v4, ...regexSpans(text, IPV6_RE, 'ip')]
}

const DATE_RE = /^(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})$/
const looksLikeDate = (value: string): boolean => DATE_RE.test(value.trim()) || value.replace(/\D/g, '').length < 7

export function detectPhones(text: string, defaultCountry?: CountryCode): Span[] {
  try {
    return findNumbers(text, { defaultCountry, v2: true })
      .filter((m) => m.number.isValid() && !looksLikeDate(text.slice(m.startsAt, m.endsAt)))
      .map((m) => span(m.startsAt, text.slice(m.startsAt, m.endsAt), 'phone'))
  } catch {
    return []
  }
}
