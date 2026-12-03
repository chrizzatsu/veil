import { describe, expect, it } from 'vitest'
import { chunkText, tokensToSpans, type NerToken } from './ner'

const t = (word: string, entity = 'O', score = 0.99): NerToken => ({ word, entity, score })

describe('tokensToSpans', () => {
  it('groups B-/I- tokens and subwords into one span with offsets', () => {
    const text = 'Call Johanna Schmidt at Siemens in Berlin.'
    const tokens = [
      t('Call'), t('Jo', 'B-PER'), t('##hanna', 'I-PER'), t('Schmidt', 'I-PER'), t('at'),
      t('Siemens', 'B-ORG'), t('in'), t('Berlin', 'B-LOC'), t('.'),
    ]
    const spans = tokensToSpans(text, tokens, 100)
    expect(spans.map((s) => [s.category, s.text, s.start])).toEqual([
      ['person', 'Johanna Schmidt', 105],
      ['org', 'Siemens', 124],
      ['location', 'Berlin', 135],
    ])
  })

  it('drops low-confidence entities', () => {
    expect(tokensToSpans('Hello Paris', [t('Hello'), t('Paris', 'B-LOC', 0.3)])).toEqual([])
  })

  it('splits two adjacent people', () => {
    const spans = tokensToSpans('Anna, Ben', [t('Anna', 'B-PER'), t(','), t('Ben', 'B-PER')])
    expect(spans.map((s) => s.text)).toEqual(['Anna', 'Ben'])
  })
})

describe('chunkText', () => {
  it('covers the whole text without gaps', () => {
    const text = 'word '.repeat(500)
    const chunks = chunkText(text, 200)
    expect(chunks.map((c) => c.text).join('')).toBe(text)
    expect(chunks.every((c) => c.text.length <= 200)).toBe(true)
  })
})
