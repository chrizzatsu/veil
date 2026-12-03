export const CATEGORIES = [
  'person',
  'org',
  'location',
  'address',
  'email',
  'phone',
  'iban',
  'card',
  'id',
  'ip',
  'url',
  'secret',
  'custom',
] as const

export type Category = (typeof CATEGORIES)[number]

export type SpanSource = 'pattern' | 'model' | 'custom' | 'manual'

export interface Span {
  readonly start: number
  readonly end: number
  readonly text: string
  readonly category: Category
  readonly source: SpanSource
  readonly score?: number
  /** Fixed replacement text (generalization). Not stored in the mapping. */
  readonly replacement?: string
}

export interface MappingEntry {
  readonly placeholder: string
  readonly original: string
  readonly category: Category
  readonly key: string
}

export interface Mapping {
  readonly entries: readonly MappingEntry[]
}

export const EMPTY_MAPPING: Mapping = { entries: [] }

/** Placeholder label per category, e.g. [PERSON_1]. */
export const LABELS: Record<Category, string> = {
  person: 'PERSON',
  org: 'ORG',
  location: 'LOCATION',
  address: 'ADDRESS',
  email: 'EMAIL',
  phone: 'PHONE',
  iban: 'IBAN',
  card: 'CARD',
  id: 'ID',
  ip: 'IP',
  url: 'URL',
  secret: 'SECRET',
  custom: 'PRIVATE',
}

/** Higher wins when two spans overlap. */
export const PRIORITY: Record<SpanSource, number> = {
  manual: 400,
  custom: 300,
  pattern: 200,
  model: 100,
}

export const CATEGORY_PRIORITY: Record<Category, number> = {
  secret: 13,
  card: 12,
  iban: 11,
  email: 10,
  url: 9,
  id: 8,
  phone: 7,
  ip: 6,
  address: 5,
  custom: 4,
  person: 3,
  org: 2,
  location: 1,
}
