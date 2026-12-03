import { useEffect, useRef, type ReactNode } from 'react'
import { useT } from '../hooks/useI18n'
import { Icon } from './Icon'

interface DialogProps {
  readonly open: boolean
  readonly title: string
  readonly onClose: () => void
  readonly children: ReactNode
  readonly variant?: 'center' | 'side'
}

/** Native <dialog> for focus trapping and Esc handling. */
export function Dialog({ open, title, onClose, children, variant = 'center' }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const { t } = useT()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={`dialog dialog--${variant}`}
      onClose={onClose}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose()
      }}
      aria-label={title}
    >
      <div className="dialog__inner">
        <header className="dialog__head">
          <h2>{title}</h2>
          <button type="button" className="iconbtn" onClick={onClose} aria-label={t('settings.close')}>
            <Icon name="x" />
          </button>
        </header>
        <div className="dialog__body">{children}</div>
      </div>
    </dialog>
  )
}
