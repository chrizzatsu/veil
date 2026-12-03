import { DEFAULT_ENABLED } from '../../engine/detectors'
import type { ReplacementStyle } from '../../engine/anonymize'
import { isPresetId, type PresetId } from '../../engine/presets'
import { CATEGORIES, type Category } from '../../engine/types'
import { isBoolean, isString, isStringArray, useStored } from './useStored'

export type Theme = 'light' | 'dark' | 'system'

const isEnabledMap = (v: unknown): v is Record<Category, boolean> =>
  typeof v === 'object' && v !== null && CATEGORIES.every((c) => typeof (v as Record<string, unknown>)[c] === 'boolean')
export type Mode = 'reversible' | 'final'
export type PresetChoice = PresetId | 'none'

const isStyle = (v: unknown): v is ReplacementStyle => v === 'placeholder' || v === 'realistic'
const isMode = (v: unknown): v is Mode => v === 'reversible' || v === 'final'
const isPresetChoice = (v: unknown): v is PresetChoice => v === 'none' || isPresetId(v)
const isTheme = (v: unknown): v is Theme => v === 'light' || v === 'dark' || v === 'system'

export interface Settings {
  readonly enabled: Record<Category, boolean>
  readonly customTerms: readonly string[]
  readonly allowlist: readonly string[]
  readonly country: string
  readonly remember: boolean
  readonly addNote: boolean
  readonly modelWanted: boolean
  readonly theme: Theme
  readonly style: ReplacementStyle
  readonly mode: Mode
  readonly generalize: boolean
  readonly preset: PresetChoice
}

export interface SettingsApi extends Settings {
  setEnabled: (category: Category, on: boolean) => void
  setCustomTerms: (terms: string[]) => void
  setAllowlist: (terms: string[]) => void
  setCountry: (c: string) => void
  setRemember: (on: boolean) => void
  setAddNote: (on: boolean) => void
  setModelWanted: (on: boolean) => void
  setTheme: (t: Theme) => void
  setStyle: (s: ReplacementStyle) => void
  setMode: (m: Mode) => void
  setGeneralize: (on: boolean) => void
  setPreset: (p: PresetChoice) => void
}

export function useSettings(defaultCountry: string): SettingsApi {
  const [enabled, setEnabledMap] = useStored('veil.enabled', DEFAULT_ENABLED, isEnabledMap)
  const [remember, setRemember] = useStored('veil.remember', false, isBoolean)
  // Word lists can contain private names: stored only when "remember" is on.
  const [customTerms, setCustomTerms] = useStored<string[]>('veil.custom', [], isStringArray, remember)
  const [allowlist, setAllowlist] = useStored<string[]>('veil.allow', [], isStringArray, remember)
  const [country, setCountry] = useStored('veil.country', '', isString)
  const [addNote, setAddNote] = useStored('veil.note', true, isBoolean)
  const [modelWanted, setModelWanted] = useStored('veil.model', false, isBoolean)
  const [theme, setTheme] = useStored<Theme>('veil.theme', 'system', isTheme)
  const [style, setStyle] = useStored<ReplacementStyle>('veil.style', 'placeholder', isStyle)
  const [mode, setMode] = useStored<Mode>('veil.mode', 'reversible', isMode)
  const [generalize, setGeneralize] = useStored('veil.generalize', false, isBoolean)
  const [preset, setPreset] = useStored<PresetChoice>('veil.preset', 'none', isPresetChoice)

  return {
    enabled,
    customTerms,
    allowlist,
    country: country || defaultCountry,
    remember,
    addNote,
    modelWanted,
    theme,
    style,
    mode,
    generalize,
    preset,
    setEnabled: (category, on) => setEnabledMap((prev) => ({ ...prev, [category]: on })),
    setCustomTerms,
    setAllowlist,
    setCountry,
    setRemember,
    setAddNote,
    setModelWanted,
    setTheme,
    setStyle,
    setMode,
    setGeneralize,
    setPreset,
  }
}
