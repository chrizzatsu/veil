import { useT } from '../hooks/useI18n'
import { LINKS } from '../links'
import { privacyFor } from '../privacyContent'
import { Dialog } from './Dialog'

interface PrivacyDialogProps {
  readonly open: boolean
  readonly onClose: () => void
}

export function PrivacyDialog({ open, onClose }: PrivacyDialogProps) {
  const { t, lang } = useT()
  const text = privacyFor(lang)
  return (
    <Dialog open={open} title={text.title} onClose={onClose}>
      <div className="prose" data-testid="privacy-text">
        {text.sections.map((s) => (
          <section key={s.heading}>
            <h3>{s.heading}</h3>
            {s.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </section>
        ))}
        <p>
          <a href={LINKS.impressum} target="_blank" rel="noreferrer">
            {t('footer.impressum')}
          </a>
        </p>
      </div>
    </Dialog>
  )
}
