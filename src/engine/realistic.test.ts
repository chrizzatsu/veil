import { describe, expect, it } from 'vitest'
import { anonymize } from './anonymize'
import { detectPatterns } from './detectors'
import { isLuhnValid, isValidIban } from './detectors/finance'
import { mergeSpans } from './merge'
import { restore } from './restore'
import { decryptMapping, encryptMapping } from './vault'
import { EMPTY_MAPPING, type Span } from './types'

const sp = (text: string, needle: string, category: Span['category']): Span => {
  const start = text.indexOf(needle)
  return { start, end: start + needle.length, text: needle, category, source: 'pattern' }
}

const SAMPLE =
  'Hi Anna Schmidt, bitte an anna.schmidt@brandt-logistik.de oder +49 171 2345678. ' +
  'IBAN DE89 3704 0044 0532 0130 00, Karte 4111 1111 1111 1111, Brandt Logistik GmbH. Anna Schmidt ist da.'

function spansFor(text: string): Span[] {
  return mergeSpans(
    [
      sp(text, 'Anna Schmidt', 'person'),
      sp(text, 'anna.schmidt@brandt-logistik.de', 'email'),
      sp(text, '+49 171 2345678', 'phone'),
      sp(text, 'DE89 3704 0044 0532 0130 00', 'iban'),
      sp(text, '4111 1111 1111 1111', 'card'),
      sp(text, 'Brandt Logistik GmbH', 'org'),
      { ...sp(text, 'Anna Schmidt', 'person'), start: text.lastIndexOf('Anna Schmidt'), end: text.lastIndexOf('Anna Schmidt') + 12 },
    ],
    text,
  )
}

describe('realistic replacement style', () => {
  const result = anonymize(SAMPLE, spansFor(SAMPLE), EMPTY_MAPPING, { style: 'realistic' })
  const byCat = (c: string) => result.mapping.entries.find((e) => e.category === c)!

  it('uses no [PLACEHOLDER] tokens for supported categories', () => {
    expect(result.output).not.toMatch(/\[[A-Z]+_\d+\]/)
    expect(result.output).not.toContain('Anna Schmidt')
    expect(result.output).not.toContain('4111')
  })

  it('gives the same original the same fake', () => {
    const person = byCat('person').placeholder
    expect(result.output.split(person).length - 1).toBe(2)
    expect(result.mapping.entries.filter((e) => e.category === 'person')).toHaveLength(1)
  })

  it('creates a believable fake of each kind', () => {
    expect(byCat('person').placeholder).toMatch(/^\p{Lu}\p{L}+ \p{Lu}\p{L}+$/u)
    expect(byCat('email').placeholder).toMatch(/^[\w.]+@[\w.-]+\.\w+$/)
    expect(byCat('org').placeholder).toMatch(/GmbH$/)
    const phone = byCat('phone').placeholder
    expect(phone).toMatch(/^\+49 \d{3} \d{7}$/)
    expect(phone).not.toBe('+49 171 2345678')
  })

  it('creates a valid IBAN of the same country and format', () => {
    const iban = byCat('iban').placeholder
    expect(iban.startsWith('DE')).toBe(true)
    expect(iban).toMatch(/^DE\d\d( \d{4}){4} \d\d$/)
    expect(isValidIban(iban)).toBe(true)
    expect(iban).not.toBe('DE89 3704 0044 0532 0130 00')
  })

  it('creates a Luhn-valid card number in the same format', () => {
    const card = byCat('card').placeholder
    expect(card).toMatch(/^\d{4} \d{4} \d{4} \d{4}$/)
    expect(isLuhnValid(card)).toBe(true)
    expect(card).not.toBe('4111 1111 1111 1111')
  })

  it('never reuses an original, or text that is elsewhere in the input', () => {
    const text = 'Lena Hoffmann und Anna Schmidt. Mail a@x.com und b@x.com.'
    for (let i = 0; i < 20; i++) {
      const r = anonymize(
        text + ' '.repeat(i),
        [sp(text, 'Anna Schmidt', 'person'), sp(text, 'a@x.com', 'email'), sp(text, 'b@x.com', 'email')],
        EMPTY_MAPPING,
        { style: 'realistic' },
      )
      const fakes = r.mapping.entries.map((e) => e.placeholder)
      expect(new Set(fakes).size).toBe(fakes.length)
      for (const f of fakes) {
        expect(text.toLowerCase()).not.toContain(f.toLowerCase())
      }
    }
  })

  it('falls back to placeholders for secrets and custom words', () => {
    const t = 'key sk-abcdefghijklmnopqrstuv and Zebra'
    const r = anonymize(t, [sp(t, 'sk-abcdefghijklmnopqrstuv', 'secret'), sp(t, 'Zebra', 'custom')], EMPTY_MAPPING, {
      style: 'realistic',
    })
    expect(r.output).toBe('key [SECRET_1] and [PRIVATE_1]')
  })

  it('makes shape-preserving fakes for ids, ips and locations', () => {
    const t = 'Kunde AB-12345 auf 192.168.1.20 in Hamburg'
    const r = anonymize(
      t,
      [sp(t, 'AB-12345', 'id'), sp(t, '192.168.1.20', 'ip'), sp(t, 'Hamburg', 'location')],
      EMPTY_MAPPING,
      { style: 'realistic' },
    )
    const [id, ip, loc] = r.mapping.entries.map((e) => e.placeholder)
    expect(id).toMatch(/^[A-Z]{2}-\d{5}$/)
    expect(id).not.toBe('AB-12345')
    expect(ip).toMatch(/^\d+\.\d+\.\d+\.\d+$/)
    expect(ip).not.toBe('192.168.1.20')
    expect(loc).not.toBe('Hamburg')
  })

  it('restores fakes back to the originals (round trip)', () => {
    const back = restore(result.output, result.mapping)
    expect(back.output).toBe(SAMPLE)
    expect(back.count).toBeGreaterThanOrEqual(7)
    expect(back.ranges.length).toBe(back.count)
  })

  it('restores fakes inside an AI answer with other text, ignoring case', () => {
    const fake = byCat('person').placeholder
    const answer = `Dear ${fake.toUpperCase()}, thanks! Reach ${byCat('email').placeholder}.`
    const back = restore(answer, result.mapping)
    expect(back.output).toContain('Anna Schmidt')
    expect(back.output).toContain('anna.schmidt@brandt-logistik.de')
  })

  it('restores a first or last name used on its own', () => {
    const fake = byCat('person').placeholder
    const [first, last] = fake.split(' ')
    expect(restore(`Hello ${first}, ok`, result.mapping).output).toBe('Hello Anna, ok')
    expect(restore(`Mr ${last}`, result.mapping).output).toBe('Mr Schmidt')
  })

  it('still restores classic placeholders in the same mapping', () => {
    const t = 'Key sk-abcdefghijklmnopqrstuv'
    const r = anonymize(t, [sp(t, 'sk-abcdefghijklmnopqrstuv', 'secret')], result.mapping, { style: 'realistic' })
    expect(restore(r.output, r.mapping).output).toContain('sk-abcdefghijklmnopqrstuv')
  })

  it('does not restore partial words', () => {
    const fake = byCat('person').placeholder.split(' ')[0]
    expect(restore(`${fake}x ${fake}y`, result.mapping).count).toBe(0)
  })

  it('keeps the vault round trip working with fakes', async () => {
    const file = await encryptMapping(result.mapping, 'pw')
    expect(await decryptMapping(file, 'pw')).toEqual(result.mapping)
  })

  it('reuses fakes across messages via the mapping', () => {
    const t = 'Anna Schmidt again'
    const again = anonymize(t, [sp(t, 'Anna Schmidt', 'person')], result.mapping, { style: 'realistic' })
    expect(again.output.startsWith(byCat('person').placeholder)).toBe(true)
  })

  it('default style is unchanged (placeholders)', () => {
    const r = anonymize(SAMPLE, spansFor(SAMPLE), EMPTY_MAPPING)
    expect(r.output).toContain('[PERSON_1]')
    expect(detectPatterns(r.output).length).toBeGreaterThanOrEqual(0)
  })
})
