import type { Span } from '../types'
import { regexSpans } from './util'

const ID_PATTERNS: readonly RegExp[] = [
  /\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g, // US SSN
  /\b[A-CEGHJ-PR-TW-Z]{2} ?\d{2} ?\d{2} ?\d{2} ?[A-D]\b/g, // UK National Insurance
  /\b\d{3} ?\d{3} ?\d{3}\b(?=.{0,3}(?:SIN|NAS))/g, // Canada SIN with label
  /\b\d{4} ?\d{4} ?\d{4}\b(?=.{0,3}(?:Aadhaar))/gi,
  /\b[A-Z]{5}\d{4}[A-Z]\b/g, // India PAN
  /\b\d{8}[A-HJ-NP-TV-Z]\b/g, // Spain DNI
  /\b[XYZ]\d{7}[A-HJ-NP-TV-Z]\b/g, // Spain NIE
  /\b[A-Z]{6}\d{2}[A-EHLMPRST]\d{2}[A-Z]\d{3}[A-Z]\b/g, // Italy codice fiscale
  /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b(?=\D|$)/g, // Brazil CPF
]

/** Labeled numbers: "Customer ID: 88123", "Steuer-ID 12 345 678 901", "Passport No. X1234567" */
const LABELED_RE =
  /(?:customer|client|account|member|employee|patient|policy|invoice|order|passport|license|licence|ssn|tax|vat|kunden|konto|mitglied|personal|steuer|versicherten|ausweis|pass|cliente|numéro|número|codice)[\s._-]*(?:(?:id|no\.?|nr\.?|number|nummer|número|numéro|#)[\s.:#-]*|:\s*)([A-Z0-9-]*\d[A-Z0-9-]*(?: \d[A-Z0-9-]*)*)(?![A-Za-z0-9])/gi

export function detectIds(text: string): Span[] {
  const labeled = regexSpans(text, LABELED_RE, 'id', { group: 1, validate: (v) => /\d{3,}/.test(v) })
  return [...ID_PATTERNS.flatMap((re) => regexSpans(text, re, 'id')), ...labeled]
}
