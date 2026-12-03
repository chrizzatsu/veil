import { describe, expect, it } from 'vitest'
import { anonymize } from './anonymize'
import { detectGeneralizable } from './generalize'
import { EMPTY_MAPPING } from './types'

const run = (text: string, lang = 'en') => anonymize(text, detectGeneralizable(text, lang), EMPTY_MAPPING).output

describe('generalize', () => {
  it('turns ages into decade ranges', () => {
    expect(run('He is 52 Jahre alt.', 'de')).toBe('He is 50–59 Jahre alt.')
    expect(run('A 52-year-old man')).toBe('A 50–59-year-old man')
    expect(run('Patient, age 52, smokes')).toBe('Patient, age 50–59, smokes')
    expect(run('aged 7')).toBe('aged 0–9')
    expect(run('Alter: 41')).toBe('Alter: 40–49')
    expect(run('Sie ist 38 Jahre.', 'de')).toBe('Sie ist 30–39 Jahre.')
  })

  it('leaves numbers that are not ages', () => {
    expect(run('5 Jahre Erfahrung', 'de')).toBe('5 Jahre Erfahrung')
    expect(run('Invoice 52 for 2026')).toBe('Invoice 52 for 2026')
    expect(run('age 250')).toBe('age 250')
  })

  it('reduces full dates to month and year in the UI language', () => {
    expect(run('Am 14.03.2026 war es', 'de')).toBe('Am März 2026 war es')
    expect(run('on 14.03.2026 we', 'en')).toBe('on March 2026 we')
    expect(run('on 2026-03-14 we', 'en')).toBe('on March 2026 we')
    expect(run('on 03/14/2026 we', 'en')).toBe('on March 2026 we')
    expect(run('le 14/03/2026', 'fr')).toBe('le mars 2026')
  })

  it('ignores impossible dates and versions', () => {
    expect(run('31.02.2026')).toBe('31.02.2026')
    expect(run('v 1.2.3')).toBe('v 1.2.3')
  })

  it('does not touch cities', () => {
    expect(run('in Hamburg')).toBe('in Hamburg')
  })
})
