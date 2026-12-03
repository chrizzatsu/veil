import type { Category, Span } from './types'
import { isKvnrValid, isRvnrValid, isSteuerIdValid } from './detectors/checksums'
import { regexSpans } from './detectors/util'

export const PRESET_IDS = ['medical', 'legal', 'hr', 'developer'] as const
export type PresetId = (typeof PRESET_IDS)[number]

export const isPresetId = (v: unknown): v is PresetId => PRESET_IDS.includes(v as PresetId)

interface Preset {
  /** Detectors this preset switches on, whatever the user chose. */
  readonly enable: readonly Category[]
  readonly detect: (text: string) => Span[]
}

const DATE_PART = String.raw`(?:\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{1,2}[-./]\d{1,2}[-./]\d{2,4})`

const medical = (text: string): Span[] => [
  ...regexSpans(
    text,
    new RegExp(String.raw`(?:(?:geboren|geburtsdatum|geburtstag|date of birth|dob|born|nacido|né le|née le|nato il)\b|geb\.|d\.o\.b\.)[^\n\d]{0,20}(${DATE_PART})`, 'gi'),
    'id',
    { group: 1 },
  ),
  ...regexSpans(text, /(?<![A-Za-z0-9])[A-Z]\d{9}(?![A-Za-z0-9])/g, 'id', { validate: isKvnrValid }),
  // "Patient Anna Schmidt", "Patientin Maria von Weber": first and last name after the word.
  ...regexSpans(
    text,
    /\b[Pp]at(?:ient(?:in|en)?|\.)\s+(\p{Lu}[\p{Ll}'-]+(?:\s+(?:von|van|de|der|zu))?(?:\s+\p{Lu}[\p{Ll}'-]+){1,2})/gu,
    'person',
    { group: 1 },
  ),
  ...regexSpans(
    text,
    /(?:patient(?:en)?|fall|case|aufnahme|befund|mrn|medical record|akten)[\s-]*(?:id|nr\.?|no\.?|number|nummer|#)[\s.:#-]*([A-Z0-9][A-Z0-9/-]{2,})/gi,
    'id',
    { group: 1, validate: (v) => /\d/.test(v) },
  ),
]

const hr = (text: string): Span[] => {
  const amount = String.raw`(?:[€$£]\s?)?\d{1,3}(?:[.,' ]\d{3})*(?:[.,]\d{1,2})?(?:\s?(?:€|EUR|USD|GBP|CHF|[$£]|k\b))?`
  const words = String.raw`(?:jahres|monats|brutto|netto)?(?:gehalt|lohn|salary|wage|wages|vergütung|verdienst|compensation|salaire|salario|stipendio)`
  const after = new RegExp(String.raw`\b${words}\b[^\n\d€$£]{0,25}(${amount})`, 'gi')
  const before = new RegExp(String.raw`(${amount})\s+(?:brutto|netto|gross|net|per (?:year|month)|pro (?:jahr|monat)|p\.a\.|${words})`, 'gi')
  const money = (v: string) => /[€$£]|EUR|USD|GBP|CHF|k$/i.test(v) || /\d{4,}/.test(v.replace(/[.,' ]/g, ''))
  return [
    ...regexSpans(text, /(?<!\d)\d{3}[ .-]?\d{3}[ .-]?\d{3}[ .-]?\d{2}(?!\d)/g, 'id', { validate: isSteuerIdValid }),
    ...regexSpans(text, /(?<![A-Za-z0-9])\d{2} ?\d{6} ?[A-Z] ?\d{3}(?![A-Za-z0-9])/g, 'id', { validate: isRvnrValid }),
    ...regexSpans(text, after, 'custom', { group: 1, validate: money }),
    ...regexSpans(text, before, 'custom', { group: 1, validate: money }),
  ]
}

const REGISTERS =
  'Ca|Cs|Ds|Js|Gs|Ls|Ns|Ss|Ga|Sa|Ta|Ar|Ws|Wf|Qs|Kls|Ks|Rs|Ro|Re|VR|HRB|HRA|BvR|BvF|BvL|StR|Kap|Cg|Ob|AZR|Ujs|O|C|K|S|F|T|U|W|L|M|N|R|H|B|A'
const legal = (text: string): Span[] =>
  regexSpans(text, new RegExp(String.raw`(?<![\dA-Za-z/])\d{1,3} (?:${REGISTERS}) \d{1,5}/\d{2}(?![\d/])`, 'g'), 'id')

const DEV_KEY = String.raw`[A-Z][A-Z0-9_]*(?:KEY|SECRET|TOKEN|PASSWORD|PASSWD|PWD|CREDENTIALS?|DSN|AUTH|SALT)[A-Z0-9_]*`
const PRIVATE_IP =
  /(?<![\d.])(?:10(?:\.\d{1,3}){3}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}|192\.168(?:\.\d{1,3}){2})(?![\d.]*\d)(?!\.\d)/g
const octetsOk = (v: string): boolean => v.split('.').every((o) => Number(o) <= 255)

const developer = (text: string): Span[] => [
  ...regexSpans(text, new RegExp(String.raw`^[ \t]*(?:export[ \t]+)?${DEV_KEY}[ \t]*=[ \t]*["']?([^\s"']{3,})`, 'gm'), 'secret', {
    group: 1,
    validate: (v) => !/^(?:null|true|false|undefined|none|\*+|x+|<.*>|\$\{.*\}|\$[A-Z_]+)$/i.test(v),
  }),
  ...regexSpans(
    text,
    /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?|mssql|sqlserver|jdbc:[a-z]+):\/\/[^\s'"`<>]+/gi,
    'secret',
  ),
  ...regexSpans(text, /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, 'secret'),
  ...regexSpans(text, PRIVATE_IP, 'ip', { validate: octetsOk }),
  ...regexSpans(text, /(?<![\w.@-])[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9-]+)*\.(?:internal|local|lan|corp|intranet|home|private)(?![\w-])/gi, 'url'),
]

export const PRESETS: Record<PresetId, Preset> = {
  medical: { enable: ['person', 'id', 'phone', 'address', 'email', 'location'], detect: medical },
  legal: { enable: ['person', 'org', 'address', 'id', 'iban', 'email', 'phone'], detect: legal },
  hr: { enable: ['person', 'id', 'iban', 'address', 'email', 'phone', 'card'], detect: hr },
  developer: { enable: ['secret', 'ip', 'email', 'id'], detect: developer },
}

export function presetEnabled(presets: readonly PresetId[]): Partial<Record<Category, boolean>> {
  return Object.fromEntries(presets.flatMap((p) => PRESETS[p].enable.map((c) => [c, true] as const)))
}

export function detectPreset(text: string, presets: readonly PresetId[]): Span[] {
  return presets.flatMap((p) => PRESETS[p].detect(text))
}
