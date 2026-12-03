import { getCountries } from 'libphonenumber-js'
import { CATEGORIES } from '../../engine/types'
import type { ModelStatus } from '../../engine/nerClient'
import { NER_DOWNLOAD_MB } from '../../workers/protocol'
import { useT } from '../hooks/useI18n'
import type { SettingsApi } from '../hooks/useSettings'
import { Dialog } from './Dialog'

interface SettingsDialogProps {
  readonly open: boolean
  readonly onClose: () => void
  readonly settings: SettingsApi
  readonly modelStatus: ModelStatus
  readonly onEnableModel: () => void
  readonly onRemoveModel: () => void
}

const splitLines = (v: string): string[] => v.split('\n').map((s) => s.trim()).filter(Boolean)

const COUNTRIES = getCountries()

export function SettingsDialog({ open, onClose, settings, modelStatus, onEnableModel, onRemoveModel }: SettingsDialogProps) {
  const { t, lang } = useT()
  const regionName = (code: string) => {
    try {
      return new Intl.DisplayNames([lang], { type: 'region' }).of(code) ?? code
    } catch {
      return code
    }
  }

  return (
    <Dialog open={open} title={t('settings.title')} onClose={onClose} variant="side">
      <section className="field">
        <h3 className="field__label">{t('settings.detect')}</h3>
        <div className="checks">
          {CATEGORIES.map((c) => (
            <label key={c} className="check">
              <input type="checkbox" checked={settings.enabled[c]} onChange={(e) => settings.setEnabled(c, e.target.checked)} />
              <span>{t(`cat.${c}`)}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="field">
        <label className="field__label" htmlFor="custom-terms">{t('settings.custom')}</label>
        <p className="field__hint">{t('settings.customHint')}</p>
        <textarea
          id="custom-terms"
          className="input"
          rows={4}
          defaultValue={settings.customTerms.join('\n')}
          onBlur={(e) => settings.setCustomTerms(splitLines(e.target.value))}
        />
      </section>

      <section className="field">
        <label className="field__label" htmlFor="allow-terms">{t('settings.allow')}</label>
        <p className="field__hint">{t('settings.allowHint')}</p>
        <textarea
          id="allow-terms"
          className="input"
          rows={3}
          defaultValue={settings.allowlist.join('\n')}
          onBlur={(e) => settings.setAllowlist(splitLines(e.target.value))}
        />
      </section>

      <section className="field">
        <label className="field__label" htmlFor="country">{t('settings.country')}</label>
        <select id="country" className="input" value={settings.country} onChange={(e) => settings.setCountry(e.target.value)}>
          {COUNTRIES.map((c) => (
            <option key={c} value={c}>{regionName(c)}</option>
          ))}
        </select>
      </section>

      <section className="field">
        <h3 className="field__label">{t('settings.model')}</h3>
        <p className="field__hint">{t('model.off', { size: NER_DOWNLOAD_MB })}</p>
        {modelStatus.state === 'ready' ? (
          <div className="row">
            <span className="modelchip modelchip--ready"><span className="dot" /> {t('model.ready')}</span>
            <button type="button" className="btn btn--ghost btn--sm" onClick={onRemoveModel}>{t('settings.modelRemove')}</button>
          </div>
        ) : (
          <button type="button" className="btn btn--secondary" onClick={onEnableModel} disabled={modelStatus.state === 'loading'}>
            {modelStatus.state === 'loading'
              ? t('model.loading', { percent: Math.round(modelStatus.progress * 100) })
              : t('model.enable')}
          </button>
        )}
      </section>

      <section className="field">
        <label className="check check--block">
          <input type="checkbox" checked={settings.remember} onChange={(e) => settings.setRemember(e.target.checked)} />
          <span>
            <strong>{t('settings.remember')}</strong>
            <span className="field__hint">{t('settings.rememberHint')}</span>
          </span>
        </label>
      </section>
    </Dialog>
  )
}
