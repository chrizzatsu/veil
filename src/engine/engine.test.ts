import { describe, expect, it } from 'vitest'
import { detectPatterns } from './detectors'
import { mergeSpans } from './merge'
import { anonymize } from './anonymize'
import { restore } from './restore'
import { EMPTY_MAPPING, type Span } from './types'

const cats = (spans: readonly Span[]) => spans.map((s) => `${s.category}:${s.text}`)

describe('pattern detectors', () => {
  it('finds emails', () => {
    expect(cats(detectPatterns('Write to anna.k@acme-corp.io today.'))).toContain('email:anna.k@acme-corp.io')
  })

  it('finds international and local phone numbers', () => {
    const found = cats(detectPatterns('Call +49 171 2345678 or (415) 555-2671.', { defaultCountry: 'US' }))
    expect(found).toContain('phone:+49 171 2345678')
    expect(found).toContain('phone:(415) 555-2671')
  })

  it('accepts valid IBANs and rejects bad checksums', () => {
    expect(cats(detectPatterns('IBAN: DE89 3704 0044 0532 0130 00'))).toContain('iban:DE89 3704 0044 0532 0130 00')
    expect(cats(detectPatterns('IBAN: DE00 3704 0044 0532 0130 00')).some((c) => c.startsWith('iban'))).toBe(false)
  })

  it('accepts Luhn-valid cards only', () => {
    expect(cats(detectPatterns('Card 4111 1111 1111 1111 exp'))).toContain('card:4111 1111 1111 1111')
    expect(cats(detectPatterns('Order 4111 1111 1111 1112')).some((c) => c.startsWith('card'))).toBe(false)
  })

  it('finds API keys, tokens and private keys', () => {
    const text = [
      'OPENAI_API_KEY=sk-proj-abcDEF1234567890abcdef1234567890',
      'aws AKIAIOSFODNN7EXAMPLE',
      'token ghp_1234567890abcdefghijABCDEFGHIJ123456',
      'db postgres://admin:hunter2@db.internal:5432/app',
      'password: "Sup3rS3cret!"',
    ].join('\n')
    const found = cats(detectPatterns(text))
    expect(found).toContain('secret:sk-proj-abcDEF1234567890abcdef1234567890')
    expect(found).toContain('secret:AKIAIOSFODNN7EXAMPLE')
    expect(found).toContain('secret:ghp_1234567890abcdefghijABCDEFGHIJ123456')
    expect(found.some((c) => c.startsWith('secret:postgres://admin:hunter2@'))).toBe(true)
    expect(found).toContain('secret:Sup3rS3cret!')
  })

  it('finds IPv4 addresses but not version numbers', () => {
    expect(cats(detectPatterns('server 192.168.10.24 is down'))).toContain('ip:192.168.10.24')
    expect(cats(detectPatterns('version 1.2.3 released')).some((c) => c.startsWith('ip'))).toBe(false)
  })

  it('finds names after salutations and greetings in several languages', () => {
    const found = cats(detectPatterns('Dear Mr. John Carter,\nHallo Frau Weber,\nHola Sra. García López'))
    expect(found).toContain('person:John Carter')
    expect(found).toContain('person:Weber')
    expect(found).toContain('person:García López')
  })

  it('skips chained titles and finds the real name', () => {
    expect(cats(detectPatterns('Sehr geehrter Herr Dr. Klaus Becker,'))).toContain('person:Klaus Becker')
  })

  it('finds names in sign-offs', () => {
    expect(cats(detectPatterns('Thanks again.\n\nBest regards,\nJulia Hartmann\nSales'))).toContain('person:Julia Hartmann')
    expect(cats(detectPatterns('Mit freundlichen Grüßen\nKlaus'))).toContain('person:Klaus')
  })

  it('does not treat dates or plain numbers as phone numbers or ids', () => {
    const found = cats(detectPatterns('Due 2026-12-03 and 14.12.2026. Invoice #20231 for $4,500.', { defaultCountry: 'DE' }))
    expect(found.some((c) => c.startsWith('phone'))).toBe(false)
    expect(found.some((c) => c.includes(' for'))).toBe(false)
  })

  it('finds labeled ids but not prose after a label word', () => {
    const found = cats(detectPatterns('Please send the invoice to 221 Baker Street, London. Customer ID: 88-1234'))
    expect(found).toContain('address:221 Baker Street')
    expect(found).toContain('id:88-1234')
    expect(found.some((c) => c.includes('to 221'))).toBe(false)
  })

  it('finds street addresses', () => {
    expect(cats(detectPatterns('Ship to Hauptstraße 12a, 10115 Berlin.'))).toContain('address:Hauptstraße 12a, 10115 Berlin')
    expect(cats(detectPatterns('Office: 221 Baker Street, London'))).toContain('address:221 Baker Street')
  })

  it('finds custom terms case-insensitively as whole words', () => {
    const found = detectPatterns('Project Bluebird and BLUEBIRD again, not bluebirds', { customTerms: ['Bluebird'] })
    expect(found.filter((s) => s.category === 'custom')).toHaveLength(2)
  })

  it('skips allowlisted terms', () => {
    const found = detectPatterns('Mail support@openai.com', { allowlist: ['support@openai.com'] })
    expect(found).toHaveLength(0)
  })

  it('respects disabled categories', () => {
    const found = detectPatterns('Mail a@b.co', { enabled: { email: false } })
    expect(found).toHaveLength(0)
  })
})

describe('review findings', () => {
  it('hides emails with non-ASCII characters completely', () => {
    const found = cats(detectPatterns('Mail müller@firma.de or info@bücher.de'))
    expect(found).toContain('email:müller@firma.de')
    expect(found).toContain('email:info@bücher.de')
  })

  it('finds IBANs and cards followed by more text', () => {
    const found = cats(detectPatterns('IBAN: DE89 3704 0044 0532 0130 00 BIC: COBADEFF. Card 4111 1111 1111 1111 12/25. lower de89370400440532013000'))
    expect(found).toContain('iban:DE89 3704 0044 0532 0130 00')
    expect(found).toContain('card:4111 1111 1111 1111')
    expect(found).toContain('iban:de89370400440532013000')
  })

  it('finds the value even when it equals the key name', () => {
    expect(cats(detectPatterns('api_key=api_key_live_9x8y7z'))).toContain('secret:api_key_live_9x8y7z')
  })
})

describe('mergeSpans', () => {
  it('a stronger span inside a weaker one widens to cover both', () => {
    const merged = mergeSpans([
      { start: 0, end: 19, text: 'john.smith@acme.com', category: 'email', source: 'pattern' },
      { start: 11, end: 15, text: 'acme', category: 'custom', source: 'custom' },
    ])
    expect(merged).toHaveLength(1)
    expect([merged[0].start, merged[0].end]).toEqual([0, 19])
  })

  it('keeps the higher priority span on overlap and sorts by position', () => {
    const spans: Span[] = [
      { start: 10, end: 20, text: 'x'.repeat(10), category: 'person', source: 'model' },
      { start: 0, end: 5, text: 'aaaaa', category: 'email', source: 'pattern' },
      { start: 12, end: 18, text: 'y'.repeat(6), category: 'phone', source: 'pattern' },
    ]
    const merged = mergeSpans(spans)
    expect(merged.map((s) => s.category)).toEqual(['email', 'phone'])
  })

  it('manual spans always win', () => {
    const merged = mergeSpans([
      { start: 0, end: 10, text: 'a'.repeat(10), category: 'secret', source: 'pattern' },
      { start: 2, end: 4, text: 'aa', category: 'custom', source: 'manual' },
    ])
    expect(merged).toHaveLength(1)
    expect(merged[0].source).toBe('manual')
  })
})

describe('anonymize + restore', () => {
  const text = 'Hi Anna Schmidt, please email anna@x.io. Anna Schmidt will call +49 171 2345678.'
  const spans = mergeSpans([
    ...detectPatterns(text),
    { start: 3, end: 15, text: 'Anna Schmidt', category: 'person', source: 'model' },
    { start: 41, end: 53, text: 'Anna Schmidt', category: 'person', source: 'model' },
  ])

  it('replaces repeated values with the same placeholder', () => {
    const { output, mapping } = anonymize(text, spans, EMPTY_MAPPING)
    expect(output).toBe('Hi [PERSON_1], please email [EMAIL_1]. [PERSON_1] will call [PHONE_1].')
    expect(mapping.entries).toHaveLength(3)
  })

  it('does not mutate the input mapping and continues numbering', () => {
    const first = anonymize(text, spans, EMPTY_MAPPING)
    const second = anonymize('Ask Bob Lee', [{ start: 4, end: 11, text: 'Bob Lee', category: 'person', source: 'model' }], first.mapping)
    expect(second.output).toBe('Ask [PERSON_2]')
    expect(first.mapping.entries).toHaveLength(3)
    expect(EMPTY_MAPPING.entries).toHaveLength(0)
  })

  it('restores placeholders, including ones the AI reformatted', () => {
    const { mapping } = anonymize(text, spans, EMPTY_MAPPING)
    const reply = 'Sure! I wrote to [EMAIL_1] and told PERSON_1 to expect a call. \\[PHONE\\_1\\] ok. [Person 1] agreed.'
    const res = restore(reply, mapping)
    expect(res.output).toBe('Sure! I wrote to anna@x.io and told Anna Schmidt to expect a call. +49 171 2345678 ok. Anna Schmidt agreed.')
    expect(res.count).toBe(4)
  })

  it('links a lone first or last name to the full name already seen', () => {
    const txt = 'Daniel Brooks signed. Ask Daniel, not Brooks.'
    const sp: Span[] = [
      { start: 0, end: 13, text: 'Daniel Brooks', category: 'person', source: 'model' },
      { start: 26, end: 32, text: 'Daniel', category: 'person', source: 'model' },
      { start: 38, end: 44, text: 'Brooks', category: 'person', source: 'model' },
    ]
    const { output, mapping } = anonymize(txt, sp, EMPTY_MAPPING)
    expect(output).toBe('[PERSON_1] signed. Ask [PERSON_1], not [PERSON_1].')
    expect(mapping.entries).toHaveLength(1)
  })

  it('keeps secrets that differ only in case apart', () => {
    const txt = 'AbC123xyz and abc123XYZ'
    const { output } = anonymize(txt, [
      { start: 0, end: 9, text: 'AbC123xyz', category: 'secret', source: 'pattern' },
      { start: 14, end: 23, text: 'abc123XYZ', category: 'secret', source: 'pattern' },
    ], EMPTY_MAPPING)
    expect(output).toBe('[SECRET_1] and [SECRET_2]')
  })

  it('does not treat prose like "step ID 1" as a placeholder', () => {
    const { mapping } = anonymize('id 12345', [{ start: 3, end: 8, text: '12345', category: 'id', source: 'pattern' }], EMPTY_MAPPING)
    expect(restore('See step ID 1 and [ID_1].', mapping).output).toBe('See step ID 1 and 12345.')
  })

  it('leaves unknown placeholders untouched and reports them', () => {
    const res = restore('Hello [PERSON_9]', EMPTY_MAPPING)
    expect(res.output).toBe('Hello [PERSON_9]')
    expect(res.unknown).toEqual(['[PERSON_9]'])
  })
})
