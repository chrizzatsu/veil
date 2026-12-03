import { describe, expect, it } from 'vitest'
import { LINKS, SITE_DISPLAY } from './links'
import { PRIVACY, privacyFor } from './privacyContent'

const all = (lang: 'en' | 'de') => PRIVACY[lang].sections.flatMap((s) => [s.heading, ...s.body]).join('\n')

describe('privacy text', () => {
  it.each(['en', 'de'] as const)('%s names every external host and storage', (lang) => {
    const text = all(lang)
    for (const needle of ['Vercel', 'Hugging Face', 'jsDelivr', 'IP']) expect(text).toContain(needle)
  })
  it('states storage precisely and promises no cookies', () => {
    expect(all('en')).toMatch(/no cookies/i)
    expect(all('de')).toMatch(/keine Cookies/)
    expect(all('de')).toContain('localStorage')
  })
  it('contains no postal address, phone number or email (public repo)', () => {
    for (const lang of ['en', 'de'] as const) {
      expect(all(lang)).not.toMatch(/\+\d{2}|\b\d{5}\b|@|\bstra(ß|ss)e\b|\bstreet\b/i)
    }
  })
  it('falls back to English for other languages', () => {
    expect(privacyFor('fr')).toBe(PRIVACY.en)
    expect(privacyFor('de')).toBe(PRIVACY.de)
  })
})

describe('links', () => {
  it('points the legal notice at the operator and keeps the site in one constant', () => {
    expect(LINKS.impressum).toBe('https://intellagens.de/impressum')
    expect(SITE_DISPLAY).toBe('veiltool.vercel.app')
  })
})
