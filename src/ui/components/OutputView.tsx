import { useEffect, useState, type ReactNode } from 'react'
import type { AnonymizeResult } from '../../engine/anonymize'
import type { RestoreResult } from '../../engine/restore'
import { useT } from '../hooks/useI18n'
import { Icon } from './Icon'

interface SafeOutputProps {
  readonly source: string
  readonly result: AnonymizeResult
  readonly note: string | null
  readonly onIgnore: (value: string) => void
}

/** The anonymized text, with every placeholder as a clickable pill. */
export function SafeOutput({ source, result, note, onIgnore }: SafeOutputProps) {
  const { t } = useT()
  const [open, setOpen] = useState<number | null>(null)

  useEffect(() => {
    if (open === null) return
    const close = (e: KeyboardEvent | MouseEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target as Element).closest('.pill-wrap')) setOpen(null)
    }
    document.addEventListener('keydown', close)
    document.addEventListener('mousedown', close)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('mousedown', close)
    }
  }, [open])

  const parts: ReactNode[] = []
  let cursor = 0
  result.replacements.forEach(({ span, placeholder }, i) => {
    parts.push(source.slice(cursor, span.start))
    parts.push(
      <span className="pill-wrap" key={i}>
        <button
          type="button"
          className={`pill pill--${span.category}`}
          aria-expanded={open === i}
          title={`${t(`cat.${span.category}`)}: ${span.text}`}
          onClick={() => setOpen(open === i ? null : i)}
        >
          {placeholder}
        </button>
        {open === i && (
          <span className="popover" role="dialog">
            <span className="popover__label">{t(`cat.${span.category}`)}</span>
            <span className="popover__value">{span.text}</span>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setOpen(null)
                onIgnore(span.text)
              }}
            >
              <Icon name="eye" size={14} /> {t('items.unhide')}
            </button>
          </span>
        )}
      </span>,
    )
    cursor = span.end
  })
  parts.push(source.slice(cursor))

  return (
    <div className="readview" data-testid="safe-output">
      {note && <p className="readview__note">{note}</p>}
      {parts}
    </div>
  )
}

interface RestoredOutputProps {
  readonly result: RestoreResult
}

export function RestoredOutput({ result }: RestoredOutputProps) {
  const parts: ReactNode[] = []
  let cursor = 0
  result.ranges.forEach((r, i) => {
    parts.push(result.output.slice(cursor, r.start))
    parts.push(
      <mark key={i} className="restored" title={r.entry.placeholder}>
        {result.output.slice(r.start, r.end)}
      </mark>,
    )
    cursor = r.end
  })
  parts.push(result.output.slice(cursor))
  return (
    <div className="readview" data-testid="restored-output">
      {parts}
    </div>
  )
}
