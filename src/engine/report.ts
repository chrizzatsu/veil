import type { Category } from './types'

export interface CategoryCount {
  readonly category: Category
  readonly count: number
}

/** Distinct hidden values per category (a name used five times counts once). */
export function countByCategory(
  replacements: ReadonlyArray<{
    readonly span: { readonly category: Category; readonly replacement?: string }
    readonly placeholder: string
  }>,
): CategoryCount[] {
  const seen = new Map<Category, Set<string>>()
  for (const { span, placeholder } of replacements) {
    // Generalized ages and dates are coarsened, not hidden: not "exposed data".
    if (span.replacement !== undefined) continue
    seen.set(span.category, (seen.get(span.category) ?? new Set()).add(placeholder))
  }
  return [...seen.entries()]
    .map(([category, set]) => ({ category, count: set.size }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category))
}

export interface ReportLabels {
  readonly headline: string
  readonly empty: string
  readonly footer: string
  readonly url: string
  readonly categoryName: (category: Category) => string
}

export const REPORT_SIZE = { width: 1200, height: 675 } as const

/**
 * Paints the shareable card. Input is counts and labels only, so original
 * values cannot end up in the image by construction.
 */
export function drawReport(ctx: CanvasRenderingContext2D, counts: readonly CategoryCount[], labels: ReportLabels): void {
  const { width, height } = REPORT_SIZE
  ctx.fillStyle = '#0b0b0c'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#1c1c20'
  ctx.fillRect(0, 0, width, 8)

  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#a1a1aa'
  ctx.font = '600 34px system-ui, sans-serif'
  ctx.fillText(labels.headline, 72, 120)

  const rows = counts.slice(0, 6)
  if (rows.length === 0) {
    ctx.fillStyle = '#fafaf9'
    ctx.font = '700 56px system-ui, sans-serif'
    ctx.fillText(labels.empty, 72, 300)
  }
  rows.forEach((row, i) => {
    const y = 230 + i * 68
    ctx.fillStyle = '#fafaf9'
    ctx.font = '700 56px system-ui, sans-serif'
    const num = String(row.count)
    ctx.fillText(num, 72, y)
    const w = ctx.measureText(num).width
    ctx.fillStyle = '#d4d4d8'
    ctx.font = '500 40px system-ui, sans-serif'
    ctx.fillText(labels.categoryName(row.category), 72 + w + 24, y)
  })

  ctx.fillStyle = '#fafaf9'
  ctx.font = '700 36px system-ui, sans-serif'
  ctx.fillText(labels.footer, 72, height - 76)
  ctx.fillStyle = '#a1a1aa'
  ctx.font = '500 28px system-ui, sans-serif'
  ctx.fillText(labels.url, 72, height - 34)
}
