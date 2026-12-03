import { describe, expect, it } from 'vitest'
import { detectPatterns } from './detectors'
import { isKvnrValid, isRvnrValid, isSteuerIdValid } from './detectors/checksums'
import type { PresetId } from './presets'
import { PRESET_IDS, PRESETS } from './presets'

const found = (text: string, preset: PresetId) =>
  detectPatterns(text, { presets: [preset] }).map((s) => `${s.category}:${s.text}`)

describe('checksums', () => {
  it('validates German health insurance numbers', () => {
    expect(isKvnrValid('A123456780')).toBe(true)
    expect(isKvnrValid('A123456781')).toBe(false)
    expect(isKvnrValid('1234567890')).toBe(false)
  })
  it('validates Steuer-ID', () => {
    expect(isSteuerIdValid('65929970489')).toBe(true)
    expect(isSteuerIdValid('86095742719')).toBe(true)
    expect(isSteuerIdValid('65929970480')).toBe(false)
    expect(isSteuerIdValid('01234567890')).toBe(false)
    expect(isSteuerIdValid('11111111111')).toBe(false)
  })
  it('validates Rentenversicherungsnummer', () => {
    expect(isRvnrValid('15070649C103')).toBe(true)
    expect(isRvnrValid('15070649C104')).toBe(false)
  })
})

describe('presets', () => {
  it('exposes four presets', () => {
    expect([...PRESET_IDS]).toEqual(['medical', 'legal', 'hr', 'developer'])
  })

  it('developer: env secrets, db urls, private ips, internal hosts, jwt', () => {
    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
    const text = [
      'DATABASE_PASSWORD=abc',
      'STRIPE_SECRET_KEY="whsec_xyz"',
      'NODE_ENV=production',
      'PORT=3000',
      'DB=postgresql://user:pw@db.example.com:5432/app',
      'REDIS=redis://cache:6379',
      'host 10.2.3.4 and 172.20.1.1 and 192.168.0.9 but not 8.8.8.8',
      'curl http://api.corp.internal/health and build-01.example.local',
      `Authorization: Bearer ${jwt}`,
    ].join('\n')
    const f = found(text, 'developer')
    expect(f).toContain('secret:abc')
    expect(f).toContain('secret:whsec_xyz')
    expect(f.some((x) => x.includes('production'))).toBe(false)
    expect(f.some((x) => x.includes('3000'))).toBe(false)
    expect(f).toContain('secret:postgresql://user:pw@db.example.com:5432/app')
    expect(f).toContain('secret:redis://cache:6379')
    expect(f).toContain('ip:10.2.3.4')
    expect(f).toContain('ip:172.20.1.1')
    expect(f).toContain('ip:192.168.0.9')
    expect(f).toContain('url:api.corp.internal')
    expect(f).toContain('url:build-01.example.local')
    expect(f).toContain(`secret:${jwt}`)
  })

  it('medical: date of birth, KVNR, patient ids', () => {
    const f = found('geb. am 14.03.1975, Versichertennummer A123456780, Patienten-Nr. P-48213, Termin 12.12.2026', 'medical')
    expect(f).toContain('id:14.03.1975')
    expect(f).toContain('id:A123456780')
    expect(f).toContain('id:P-48213')
    expect(f.some((x) => x.includes('12.12.2026'))).toBe(false)
    expect(found('DOB: 1975-03-14 born 03/14/1975 Geburtsdatum 3.4.75', 'medical')).toEqual(
      expect.arrayContaining(['id:1975-03-14', 'id:03/14/1975']),
    )
    expect(found('Code A123456781', 'medical').some((x) => x.includes('A123456781'))).toBe(false)
  })

  it('hr: Steuer-ID, Rentenversicherungsnummer, salary', () => {
    const f = found(
      'Steuer-ID 65929970489, SV 15070649C103, falsch 65929970480. Gehalt: 62.500 € brutto, salary of $85,000 per year, 4.200 EUR Gehalt',
      'hr',
    )
    expect(f).toContain('id:65929970489')
    expect(f).toContain('id:15070649C103')
    expect(PRESETS.hr.detect('Nr 65929970480').map((x) => x.text)).toEqual([])
    expect(f).toContain('custom:62.500 €')
    expect(f).toContain('custom:$85,000')
    expect(f).toContain('custom:4.200 EUR')
    expect(found('Er zahlte 62.500 € für das Auto', 'hr').some((x) => x.startsWith('custom'))).toBe(false)
  })

  it('hr: spaced Steuer-ID', () => {
    expect(found('Steuer-ID 65 929 970 489', 'hr')).toContain('id:65 929 970 489')
  })

  it('legal: German case numbers', () => {
    const f = found('Az. 3 O 123/24, LG Köln; 12 K 345/23; 1 BvR 1234/20; 5 Euro 1/20', 'legal')
    expect(f).toContain('id:3 O 123/24')
    expect(f).toContain('id:12 K 345/23')
    expect(f).toContain('id:1 BvR 1234/20')
    expect(f.some((x) => x.includes('Euro'))).toBe(false)
  })

  it('patterns of a preset are not active without it', () => {
    expect(detectPatterns('Aktenzeichen 3 O 123/24').some((s) => s.text === '3 O 123/24')).toBe(false)
  })

  it('preset turns the fitting detectors on even if the user disabled them', () => {
    const spans = detectPatterns('IP 10.1.1.1', { presets: ['developer'], enabled: { ip: false } })
    expect(spans.map((s) => s.text)).toContain('10.1.1.1')
  })
})

describe('medical: names after patient words', () => {
  it('finds the name after Patient / Patientin / patient', () => {
    expect(found('Patient Anna Schmidt, 52 Jahre alt', 'medical')).toContain('person:Anna Schmidt')
    expect(found('Patientin Maria von Weber kam heute', 'medical')).toContain('person:Maria von Weber')
    expect(found('The patient John Miller reported pain', 'medical')).toContain('person:John Miller')
  })
  it('does not take ordinary words after patient', () => {
    expect(found('Der Patient Ist stabil', 'medical').filter((s) => s.startsWith('person:'))).toEqual([])
    expect(found('patient record', 'medical').filter((s) => s.startsWith('person:'))).toEqual([])
  })
})
