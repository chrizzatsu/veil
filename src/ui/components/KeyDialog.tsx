import { useRef, useState } from 'react'
import { decryptMapping, encryptMapping } from '../../engine/vault'
import type { Mapping } from '../../engine/types'
import { useT } from '../hooks/useI18n'
import { Dialog } from './Dialog'
import { Icon } from './Icon'

interface KeyDialogProps {
  readonly open: boolean
  readonly onClose: () => void
  readonly mapping: Mapping
  readonly onImport: (mapping: Mapping) => void
  readonly notify: (message: string) => void
}

function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function KeyDialog({ open, onClose, mapping, onImport, notify }: KeyDialogProps) {
  const { t } = useT()
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const valid = pass.length >= 8

  const save = async () => {
    setBusy(true)
    try {
      const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
      download(`veil-key-${stamp}.json`, await encryptMapping(mapping, pass))
    } catch {
      notify(t('toast.copyFailed'))
    } finally {
      setBusy(false)
    }
  }

  const load = async (file: File) => {
    setBusy(true)
    setError('')
    try {
      const imported = await decryptMapping(await file.text(), pass)
      onImport(imported)
      notify(t('key.imported', { count: imported.entries.length }))
      onClose()
    } catch {
      setError(t('key.importError'))
    } finally {
      setBusy(false)
    }
  }

  const copyTable = async () => {
    const lines = mapping.entries.map((e) => `${e.placeholder}\t${e.original}`).join('\n')
    try {
      await navigator.clipboard.writeText(lines)
      notify(t('toast.copied'))
    } catch {
      notify(t('toast.copyFailed'))
    }
  }

  return (
    <Dialog
      open={open}
      title={t('key.title')}
      onClose={() => {
        setPass('')
        setError('')
        onClose()
      }}
    >
      <p className="muted">{t('key.intro')}</p>
      <label className="field__label" htmlFor="passphrase">{t('key.passphrase')}</label>
      <input
        id="passphrase"
        className="input"
        type="password"
        autoComplete="new-password"
        value={pass}
        onChange={(e) => setPass(e.target.value)}
      />
      <p className="field__hint">{t('key.passphraseHint')}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row row--wrap">
        <button type="button" className="btn btn--primary" disabled={!valid || busy || mapping.entries.length === 0} onClick={save}>
          <Icon name="download" /> {t('key.export')}
        </button>
        <button type="button" className="btn btn--secondary" disabled={!valid || busy} onClick={() => fileInput.current?.click()}>
          <Icon name="upload" /> {t('key.import')}
        </button>
        <button type="button" className="btn btn--ghost" disabled={mapping.entries.length === 0} onClick={copyTable}>
          <Icon name="copy" /> {t('key.copyTable')}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void load(f)
            e.target.value = ''
          }}
        />
      </div>
    </Dialog>
  )
}
