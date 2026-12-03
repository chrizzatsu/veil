import { PRESET_IDS } from '../../engine/presets'
import { useT } from '../hooks/useI18n'
import type { PresetChoice } from '../hooks/useSettings'

interface PresetSelectProps {
  readonly value: PresetChoice
  readonly onChange: (value: PresetChoice) => void
  readonly id?: string
}

export function PresetSelect({ value, onChange, id }: PresetSelectProps) {
  const { t } = useT()
  return (
    <select
      id={id}
      className="input input--sm"
      value={value}
      aria-label={t('modi.preset.label')}
      title={t('modi.preset.hint')}
      data-testid="preset"
      onChange={(e) => onChange(e.target.value as PresetChoice)}
    >
      <option value="none">{t('modi.preset.none')}</option>
      {PRESET_IDS.map((p) => (
        <option key={p} value={p}>{t(`modi.preset.${p}`)}</option>
      ))}
    </select>
  )
}
