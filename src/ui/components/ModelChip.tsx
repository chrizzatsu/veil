import type { ModelStatus } from '../../engine/nerClient'
import { NER_DOWNLOAD_MB } from '../../workers/protocol'
import { useT } from '../hooks/useI18n'
import { Icon } from './Icon'

interface ModelChipProps {
  readonly status: ModelStatus
  readonly scanning: boolean
  readonly onEnable: () => void
}

/** Small status line under the editor that offers the smart name model. */
export function ModelChip({ status, scanning, onEnable }: ModelChipProps) {
  const { t } = useT()

  if (status.state === 'ready') {
    return (
      <span className={`modelchip modelchip--ready${scanning ? ' is-scanning' : ''}`}>
        <span className="dot" /> {t('model.shortReady')}
      </span>
    )
  }
  if (status.state === 'loading') {
    const percent = Math.round(status.progress * 100)
    return (
      <span className="modelchip" role="status">
        <span className="progress" style={{ ['--p' as string]: `${percent}%` }} />
        {t('model.loading', { percent })}
      </span>
    )
  }
  if (status.state === 'error') {
    return (
      <span className="modelchip modelchip--error" role="alert">
        {t('model.error', { message: status.message.slice(0, 80) })}
        <button type="button" className="link" onClick={onEnable}>
          {t('model.retry')}
        </button>
      </span>
    )
  }
  return (
    <span className="modelchip">
      <span className="dot dot--off" /> {t('model.short')}
      <button
        type="button"
        className="link"
        title={t('model.off', { size: NER_DOWNLOAD_MB })}
        onClick={onEnable}
        data-testid="enable-model"
      >
        <Icon name="sparkles" size={13} /> {t('model.title')}
      </button>
    </span>
  )
}
