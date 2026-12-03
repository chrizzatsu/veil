import { useMemo } from 'react'
import type { AnonymizeResult } from '../../engine/anonymize'
import { countByCategory, drawReport, REPORT_SIZE } from '../../engine/report'
import { useT } from '../hooks/useI18n'
import { LINKS, SITE_DISPLAY } from '../links'
import { Icon } from './Icon'

interface ReportCardProps {
  readonly result: AnonymizeResult
}

/** "You would have exposed: 3 names, 1 IBAN ..." plus a PNG for sharing. Counts only, never values. */
export function ReportCard({ result }: ReportCardProps) {
  const { t } = useT()
  const counts = useMemo(() => countByCategory(result.replacements), [result])
  if (counts.length === 0) return null

  const download = () => {
    const canvas = document.createElement('canvas')
    canvas.width = REPORT_SIZE.width
    canvas.height = REPORT_SIZE.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawReport(ctx, counts, {
      headline: t('report.headline'),
      empty: t('report.empty'),
      footer: t('report.brand', { name: LINKS.authorHandle }),
      url: SITE_DISPLAY,
      categoryName: (c) => t(`cat.${c}`),
    })
    canvas.toBlob((blob) => {
      if (!blob) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'veil-report.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    }, 'image/png')
  }

  return (
    <section className="report" aria-label={t('report.title')} data-testid="report">
      <div className="report__text">
        <strong>{t('report.headline')}</strong>{' '}
        <span data-testid="report-summary">{counts.map((c) => `${c.count} × ${t(`cat.${c.category}`)}`).join(', ')}</span>
      </div>
      <button type="button" className="btn btn--ghost btn--sm" onClick={download} data-testid="report-download">
        <Icon name="download" size={14} /> {t('report.download')}
      </button>
    </section>
  )
}
