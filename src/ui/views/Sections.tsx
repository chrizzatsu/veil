import { useT } from '../hooks/useI18n'
import { Icon, Logo, type IconName } from '../components/Icon'
import { LINKS } from '../links'

export function HowItWorks() {
  const { t } = useT()
  const steps = [1, 2, 3] as const
  return (
    <section className="section" id="how">
      <h2 className="section__title">{t('how.title')}</h2>
      <ol className="steps">
        {steps.map((n) => (
          <li key={n} className="step">
            <span className="step__num">{n}</span>
            <h3>{t(`how.step${n}.title`)}</h3>
            <p>{t(`how.step${n}.body`)}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function Proof() {
  const { t } = useT()
  const points: ReadonlyArray<[IconName, 'proof.point1' | 'proof.point2' | 'proof.point3' | 'proof.point4']> = [
    ['lock', 'proof.point1'],
    ['wifiOff', 'proof.point2'],
    ['github', 'proof.point3'],
    ['shield', 'proof.point4'],
  ]
  return (
    <section className="section proof">
      <div>
        <h2 className="section__title">{t('proof.title')}</h2>
        <p className="proof__body">{t('proof.body')}</p>
      </div>
      <ul className="proof__list">
        {points.map(([icon, key]) => (
          <li key={key}>
            <Icon name={icon} size={18} />
            {t(key)}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Faq() {
  const { t } = useT()
  const items = [1, 2, 3, 4] as const
  return (
    <section className="section">
      <h2 className="section__title">{t('faq.title')}</h2>
      <div className="faq">
        {items.map((n) => (
          <details key={n} className="faq__item">
            <summary>
              {t(`faq.q${n}`)}
              <Icon name="chevron" size={16} />
            </summary>
            <p>{t(`faq.a${n}`)}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export function Footer({ onPrivacy }: { readonly onPrivacy: () => void }) {
  const { t } = useT()
  return (
    <footer className="footer">
      <div className="footer__brand">
        <Logo size={20} />
        <span>Veil</span>
        <span className="muted">· {t('footer.license')}</span>
      </div>
      <div className="footer__links">
        <a href={LINKS.author} target="_blank" rel="noreferrer">
          {t('footer.madeBy', { name: LINKS.authorHandle })}
        </a>
        <a className="btn btn--secondary btn--sm" href={LINKS.author} target="_blank" rel="noreferrer">
          <Icon name="xLogo" size={13} /> {t('footer.follow')}
        </a>
        <a href={LINKS.impressum} target="_blank" rel="noreferrer">
          {t('footer.impressum')}
        </a>
        <button type="button" className="link" onClick={onPrivacy} data-testid="privacy-link">
          {t('footer.privacy')}
        </button>
        <a href={LINKS.repo} target="_blank" rel="noreferrer" aria-label="GitHub">
          <Icon name="github" size={18} />
        </a>
      </div>
    </footer>
  )
}
