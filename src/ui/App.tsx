import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { anonymize } from '../engine/anonymize'
import { EMPTY_MAPPING } from '../engine/types'
import { restore } from '../engine/restore'
import { detectRegion, LANGUAGES } from '../i18n'
import { Icon, Logo } from './components/Icon'
import { KeyDialog } from './components/KeyDialog'
import { PrivacyDialog } from './components/PrivacyDialog'
import { SettingsDialog } from './components/SettingsDialog'
import { useDetection } from './hooks/useDetection'
import { I18nContext, useI18nState } from './hooks/useI18n'
import { removeCachedModel, useModel } from './hooks/useModel'
import { useSession } from './hooks/useSession'
import { useSettings } from './hooks/useSettings'
import { LINKS } from './links'
import { HideView } from './views/HideView'
import { RestoreView } from './views/RestoreView'
import { Faq, Footer, HowItWorks, Proof } from './views/Sections'

type Tab = 'hide' | 'restore'

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    return false
  }
}

function useFlag(ms = 1800): [boolean, () => void] {
  const [on, setOn] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const flash = useCallback(() => {
    setOn(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOn(false), ms)
  }, [ms])
  return [on, flash]
}

export default function App() {
  const i18n = useI18nState()
  const { t, lang, setLang } = i18n
  const settings = useSettings(detectRegion(lang, navigator.languages ?? []))
  const session = useSession(settings.remember)
  const model = useModel(settings.modelWanted)

  const [tab, setTab] = useState<Tab>('hide')
  const [text, setText] = useState('')
  const [reply, setReply] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [keyOpen, setKeyOpen] = useState(false)
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [copiedSafe, flashSafe] = useFlag()
  const [copiedRestored, flashRestored] = useFlag()

  const { spans, scanning } = useDetection({
    text,
    settings,
    manualTerms: session.manualTerms,
    ignored: session.ignored,
    ner: model.ner,
    modelReady: model.status.state === 'ready',
    lang,
  })

  const isFinal = settings.mode === 'final'

  const result = useMemo(
    () => anonymize(text, spans, isFinal ? EMPTY_MAPPING : session.mapping, { style: settings.style }),
    [text, spans, session.mapping, isFinal, settings.style],
  )
  // In final mode nothing is kept: no session, no key, no way back.
  const keptMapping = isFinal ? EMPTY_MAPPING : result.mapping
  const restored = useMemo(() => restore(reply, keptMapping), [reply, keptMapping])
  const note = settings.addNote && result.replacements.length > 0 ? t(settings.style === 'realistic' ? 'output.aiNoteRealistic' : 'output.aiNote') : null

  const notify = useCallback((message: string) => {
    setToast(message)
    window.setTimeout(() => setToast((cur) => (cur === message ? null : cur)), 2600)
  }, [])

  // Theme
  useEffect(() => {
    const root = document.documentElement
    if (settings.theme === 'system') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', settings.theme)
  }, [settings.theme])

  const copySafe = useCallback(async () => {
    if (!text.trim()) return
    if (!isFinal) session.commit(result.mapping)
    const value = note ? `${note}\n\n${result.output}` : result.output
    if (await copyText(value)) flashSafe()
    else notify(t('toast.copyFailed'))
  }, [text, session, result, note, flashSafe, notify, t, isFinal])

  const copyRestored = useCallback(async () => {
    if (!reply.trim()) return
    if (await copyText(restored.output)) flashRestored()
    else notify(t('toast.copyFailed'))
  }, [reply, restored, flashRestored, notify, t])

  const switchTab = (next: Tab) => {
    if (next === 'restore' && !isFinal) session.commit(result.mapping)
    setTab(next)
  }

  // ⌘/Ctrl + Enter copies the current result.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault()
        void (tab === 'hide' ? copySafe() : copyRestored())
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tab, copySafe, copyRestored])

  const newSession = () => {
    if (keptMapping.entries.length > 0 && !window.confirm(t('session.newConfirm'))) return
    session.reset()
    setText('')
    setReply('')
    setTab('hide')
  }

  const enableModel = () => {
    settings.setModelWanted(true)
    model.load()
  }

  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  return (
    <I18nContext.Provider value={i18n}>
      <div className="app">
        <header className="topbar">
          <a className="brand" href="#top" aria-label="Veil">
            <Logo />
            <span>Veil</span>
          </a>
          <nav className="topbar__nav">
            <a href="#how" className="navlink">{t('nav.how')}</a>
            <label className="select" title={t('nav.language')}>
              <Icon name="globe" size={15} />
              <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label={t('nav.language')} data-testid="language">
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.name}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="iconbtn"
              aria-label={t('nav.theme')}
              title={t('nav.theme')}
              onClick={() => settings.setTheme(isDark ? 'light' : 'dark')}
            >
              <Icon name={isDark ? 'sun' : 'moon'} />
            </button>
            <a className="iconbtn" href={LINKS.repo} target="_blank" rel="noreferrer" aria-label={t('nav.github')} title={t('nav.github')}>
              <Icon name="github" />
            </a>
          </nav>
        </header>

        <main id="top">
          <section className="hero">
            <span className="badge"><span className="dot" />{t('hero.badge')}</span>
            <h1>{t('hero.title')}</h1>
            <p className="hero__sub">{t('hero.subtitle')}</p>
          </section>

          <section className="workspace" aria-label="Veil">
            <div className="workspace__bar">
              <div className="tabs" role="tablist">
                {(['hide', 'restore'] as const).map((id, i) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    className="tab"
                    onClick={() => switchTab(id)}
                    data-testid={`tab-${id}`}
                  >
                    <span className="tab__num">{i + 1}</span>
                    <span className="tab__text">
                      <span className="tab__label">{t(`tabs.${id}`)}</span>
                      <span className="tab__hint">{t(id === 'hide' ? 'tabs.hideHint' : 'tabs.restoreHint')}</span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="workspace__tools">
                <span className="session" data-testid="session-count">
                  {isFinal ? t('modi.mode.final') : t('session.items', { count: keptMapping.entries.length })}
                </span>
                {!isFinal && (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setKeyOpen(true)}>
                    <Icon name="key" size={14} /> {t('session.key')}
                  </button>
                )}
                <button type="button" className="btn btn--ghost btn--sm" onClick={newSession}>
                  <Icon name="refresh" size={14} /> {t('session.new')}
                </button>
                <button type="button" className="iconbtn" aria-label={t('nav.settings')} title={t('nav.settings')} onClick={() => setSettingsOpen(true)}>
                  <Icon name="settings" />
                </button>
              </div>
            </div>

            {tab === 'hide' ? (
              <HideView
                text={text}
                setText={setText}
                spans={spans}
                scanning={scanning}
                result={result}
                note={note}
                addNote={settings.addNote}
                setAddNote={settings.setAddNote}
                ignored={session.ignored}
                onIgnore={session.ignore}
                onUnignore={session.unignore}
                onHideTerm={session.hideTerm}
                modelStatus={model.status}
                onEnableModel={enableModel}
                onCopy={copySafe}
                copied={copiedSafe}
                notify={notify}
                onNext={isFinal ? undefined : () => switchTab('restore')}
                preset={settings.preset}
                onPreset={settings.setPreset}
              />
            ) : (
              <RestoreView
                reply={reply}
                setReply={setReply}
                result={restored}
                sessionSize={keptMapping.entries.length}
                final={isFinal}
                onCopy={copyRestored}
                copied={copiedRestored}
              />
            )}
          </section>

          <HowItWorks />
          <Proof />
          <Faq />
        </main>
        <Footer onPrivacy={() => setPrivacyOpen(true)} />

        <SettingsDialog
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={settings}
          modelStatus={model.status}
          onEnableModel={enableModel}
          onRemoveModel={async () => {
            settings.setModelWanted(false)
            await removeCachedModel()
            window.location.reload()
          }}
        />
        <PrivacyDialog open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
        <KeyDialog
          open={keyOpen}
          onClose={() => setKeyOpen(false)}
          mapping={keptMapping}
          onImport={session.replace}
          notify={notify}
        />
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </I18nContext.Provider>
  )
}
