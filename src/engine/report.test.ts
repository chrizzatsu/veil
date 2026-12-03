import { describe, expect, it } from 'vitest'
import { anonymize } from './anonymize'
import { EMPTY_MAPPING, type Span } from './types'
import { countByCategory, drawReport, REPORT_SIZE, type ReportLabels } from './report'

const text = 'Anna Berg and Tom Lee wrote to anna@x.com, sk-SECRET-KEY-1234, Anna Berg again'
const spans: Span[] = [
  { start: 0, end: 8, text: 'Anna Berg', category: 'person', source: 'pattern' },
  { start: 13, end: 20, text: 'Tom Lee', category: 'person', source: 'pattern' },
  { start: 30, end: 40, text: 'anna@x.com', category: 'email', source: 'pattern' },
  { start: 42, end: 60, text: 'sk-SECRET-KEY-1234', category: 'secret', source: 'pattern' },
  { start: 62, end: 71, text: 'Anna Berg', category: 'person', source: 'pattern' },
]

describe('countByCategory', () => {
  it('counts distinct values per category, not repeats', () => {
    const r = anonymize(text, spans, EMPTY_MAPPING)
    const counts = countByCategory(r.replacements)
    expect(counts).toEqual([
      { category: 'person', count: 2 },
      { category: 'email', count: 1 },
      { category: 'secret', count: 1 },
    ])
  })
  it('is empty when nothing was found', () => {
    expect(countByCategory([])).toEqual([])
  })
})

describe('drawReport', () => {
  const labels: ReportLabels = {
    headline: 'You would have exposed:',
    empty: 'Nothing found',
    footer: 'veil by @chrizzatsu',
    url: 'veil.chrizzatsu.com',
    categoryName: (c) => `cat-${c}`,
  }
  function mockCtx() {
    const texts: string[] = []
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (target, prop: string) => {
        if (prop === 'fillText') return (s: string) => texts.push(s)
        if (prop === 'measureText') return (s: string) => ({ width: s.length * 10 })
        if (prop === 'createLinearGradient') return () => ({ addColorStop() {} })
        return target[prop] ?? (() => {})
      },
      set: (target, prop: string, v) => {
        target[prop] = v
        return true
      },
    })
    return { ctx: ctx as unknown as CanvasRenderingContext2D, texts }
  }

  it('draws only counts, category names, brand and url - never original values', () => {
    const r = anonymize(text, spans, EMPTY_MAPPING)
    const { ctx, texts } = mockCtx()
    drawReport(ctx, countByCategory(r.replacements), labels)
    const all = texts.join('|')
    expect(all).toContain('2')
    expect(all).toContain('cat-person')
    expect(all).toContain('veil by @chrizzatsu')
    expect(all).toContain('veil.chrizzatsu.com')
    for (const secret of ['Anna', 'Berg', 'Tom Lee', 'anna@x.com', 'sk-SECRET']) expect(all).not.toContain(secret)
    expect(REPORT_SIZE.width).toBeGreaterThan(0)
  })
  it('draws the empty message when nothing was found', () => {
    const { ctx, texts } = mockCtx()
    drawReport(ctx, [], labels)
    expect(texts.join('|')).toContain('Nothing found')
  })
})

describe('countByCategory with generalized values', () => {
  it('does not count generalized ages and dates as exposed data', () => {
    const t = 'Anna Berg, 52 Jahre'
    const r = anonymize(
      t,
      [
        { start: 0, end: 9, text: 'Anna Berg', category: 'person', source: 'pattern' },
        { start: 11, end: 13, text: '52', category: 'custom', source: 'pattern', replacement: '50–59' },
      ],
      EMPTY_MAPPING,
    )
    expect(countByCategory(r.replacements)).toEqual([{ category: 'person', count: 1 }])
  })
})
