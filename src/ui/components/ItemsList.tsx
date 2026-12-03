import type { Category } from '../../engine/types'
import { useT } from '../hooks/useI18n'
import { Icon } from './Icon'

export interface ItemRow {
  readonly placeholder: string
  readonly original: string
  readonly category: Category
  readonly count: number
}

interface ItemsListProps {
  readonly rows: readonly ItemRow[]
  readonly ignored: readonly string[]
  readonly onIgnore: (value: string) => void
  readonly onUnignore: (value: string) => void
}

export function ItemsList({ rows, ignored, onIgnore, onUnignore }: ItemsListProps) {
  const { t } = useT()
  if (rows.length === 0 && ignored.length === 0) return null

  return (
    <section className="items" aria-label={t('items.title')}>
      <header className="items__head">
        <h3>{t('items.title')}</h3>
        <span className="count">{rows.length}</span>
      </header>
      <div className="items__grid" role="table">
        {rows.map((r) => (
          <div className="items__row" role="row" key={r.placeholder}>
            <span role="cell">
              <code className={`pill pill--static pill--${r.category}`}>{r.placeholder}</code>
            </span>
            <span role="cell" className="items__original" title={r.original}>
              {r.original}
              {r.count > 1 && <span className="items__times">×{r.count}</span>}
            </span>
            <span role="cell" className="items__type">
              {t(`cat.${r.category}`)}
            </span>
            <span role="cell" className="items__action">
              <button type="button" className="btn btn--ghost btn--sm" title={t('items.unhideHint')} onClick={() => onIgnore(r.original)}>
                <Icon name="eye" size={14} /> {t('items.unhide')}
              </button>
            </span>
          </div>
        ))}
        {ignored.map((value) => (
          <div className="items__row items__row--ignored" role="row" key={`ignored-${value}`}>
            <span role="cell" className="items__type">{t('items.ignored')}</span>
            <span role="cell" className="items__original">{value}</span>
            <span role="cell" />
            <span role="cell" className="items__action">
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => onUnignore(value)}>
                <Icon name="eyeOff" size={14} /> {t('items.rehide')}
              </button>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
