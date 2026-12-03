import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { AnonymizeResult } from '../../engine/anonymize'
import type { ModelStatus } from '../../engine/nerClient'
import type { Span } from '../../engine/types'
import { extractFile, FileTooLargeError, UnsupportedFileError, type Extracted } from '../../extract'
import { Editor } from '../components/Editor'
import { Icon } from '../components/Icon'
import { ReportCard } from '../components/ReportCard'
import { ItemsList, type ItemRow } from '../components/ItemsList'
import { ModelChip } from '../components/ModelChip'
import { SafeOutput } from '../components/OutputView'
import { PresetSelect } from '../components/PresetSelect'
import type { PresetChoice } from '../hooks/useSettings'
import { useT } from '../hooks/useI18n'

interface HideViewProps {
  readonly text: string
  readonly setText: (value: string) => void
  readonly spans: readonly Span[]
  readonly scanning: boolean
  readonly result: AnonymizeResult
  readonly note: string | null
  readonly addNote: boolean
  readonly setAddNote: (on: boolean) => void
  readonly ignored: readonly string[]
  readonly onIgnore: (value: string) => void
  readonly onUnignore: (value: string) => void
  readonly onHideTerm: (term: string) => void
  readonly modelStatus: ModelStatus
  readonly onEnableModel: () => void
  readonly onCopy: () => void
  readonly copied: boolean
  readonly notify: (message: string) => void
  readonly onNext?: () => void
  readonly preset: PresetChoice
  readonly onPreset: (p: PresetChoice) => void
}

type FileState = { readonly state: 'idle' } | { readonly state: 'reading'; readonly name: string; readonly progress: number }

export function HideView(props: HideViewProps) {
  const { text, setText, spans, result, notify } = props
  const { t, lang } = useT()
  const [selection, setSelection] = useState('')
  const [dragging, setDragging] = useState(false)
  const [file, setFile] = useState<FileState>({ state: 'idle' })
  const [image, setImage] = useState<Extracted['image'] | null>(null)
  const [pdf, setPdf] = useState<Extracted['pdf'] | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const editorRef = useRef<HTMLTextAreaElement>(null)

  const readFile = useCallback(
    async (f: File) => {
      setFile({ state: 'reading', name: f.name, progress: 0 })
      try {
        const extracted = await extractFile(f, lang, (p) => setFile({ state: 'reading', name: f.name, progress: p }))
        setText(extracted.text)
        setImage(extracted.image ?? null)
        setPdf(extracted.pdf ?? null)
      } catch (error: unknown) {
        if (error instanceof UnsupportedFileError) notify(t('input.fileUnsupported'))
        else if (error instanceof FileTooLargeError) notify(t('input.fileTooLarge'))
        else notify(t('input.fileError'))
      } finally {
        setFile({ state: 'idle' })
      }
    },
    [lang, notify, setText, t],
  )

  // Paste an image or file straight from the clipboard.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = e.clipboardData?.files?.[0]
      if (f && !e.clipboardData?.getData('text/plain')) {
        e.preventDefault()
        void readFile(f)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [readFile])

  const rows: ItemRow[] = useMemo(() => {
    const byPlaceholder = new Map<string, ItemRow>()
    for (const { span, placeholder } of result.replacements) {
      const prev = byPlaceholder.get(placeholder)
      byPlaceholder.set(placeholder, {
        placeholder,
        original: prev?.original ?? span.text,
        category: span.category,
        count: (prev?.count ?? 0) + 1,
      })
    }
    return [...byPlaceholder.values()]
  }, [result])

  useEffect(() => {
    const url = image?.url
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [image?.url])

  const canHideSelection = selection.trim().length >= 2 && !selection.includes('\n\n')

  const downloadImage = async () => {
    if (!image) return
    const { redactImage } = await import('../../extract/redactImage')
    const blob = await redactImage(image.url, image.words, spans)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'veil-redacted.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const downloadPdf = async () => {
    if (!pdf) return
    try {
      const { redactPdf, domCanvas } = await import('../../extract/pdfRedact')
      const bytes = await redactPdf(pdf.data, pdf.items, spans, { createCanvas: domCanvas })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }))
      a.download = 'veil-redacted.pdf'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    } catch {
      notify(t('output.pdfFailed'))
    }
  }

  return (
    <div className="hide">
      <div className="panes">
        <section
          className={`pane${dragging ? ' is-dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            const f = e.dataTransfer.files[0]
            if (f) void readFile(f)
          }}
        >
          <header className="pane__head">
            <h2>{t('input.title')}</h2>
            <div className="pane__actions">
              <PresetSelect value={props.preset} onChange={props.onPreset} />
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={!canHideSelection}
                title={t('input.hideSelectionHint')}
                data-testid="hide-selection"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  props.onHideTerm(selection)
                  setSelection('')
                }}
              >
                <Icon name="eyeOff" size={14} /> {t('input.hideSelection')}
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => fileInput.current?.click()}>
                <Icon name="file" size={14} /> {t('input.openFile')}
              </button>
              {text && (
                <button
                  type="button"
                  className="iconbtn"
                  aria-label={t('input.clear')}
                  title={t('input.clear')}
                  onClick={() => {
                    setText('')
                    setImage(null)
                    setPdf(null)
                    editorRef.current?.focus()
                  }}
                >
                  <Icon name="x" size={15} />
                </button>
              )}
              <input
                ref={fileInput}
                type="file"
                hidden
                accept=".pdf,.docx,.txt,.md,.csv,.json,.html,.eml,.log,image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void readFile(f)
                  e.target.value = ''
                }}
              />
            </div>
          </header>

          <div className="pane__body">
            <Editor
              ref={editorRef}
              value={text}
              onChange={(v) => {
                setText(v)
                // OCR word positions only match the original text.
                if (image) setImage(null)
                if (pdf) setPdf(null)
              }}
              spans={spans}
              placeholder={t('input.placeholder')}
              label={t('input.title')}
              onSelectionChange={setSelection}
              testId="input"
            />
            {!text && file.state === 'idle' && (
              <div className="empty-actions">
                <button type="button" className="btn btn--secondary" onClick={() => setText(t('example.text'))} data-testid="example">
                  <Icon name="sparkles" size={15} /> {t('input.example')}
                </button>
              </div>
            )}
            {dragging && (
              <div className="dropzone">
                <Icon name="upload" size={22} />
                <span>{t('input.drop')}</span>
              </div>
            )}
            {file.state === 'reading' && (
              <div className="dropzone dropzone--busy" role="status">
                <span className="spinner" />
                <span>
                  {/\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name)
                    ? t('input.ocr', { percent: Math.round(file.progress * 100) })
                    : t('input.reading', { name: file.name })}
                </span>
              </div>
            )}
          </div>

          <footer className="pane__foot">
            <span className="found" data-testid="found-count">
              <span className="found__num">{result.replacements.length}</span>
              {t('items.title')}
            </span>
            <ModelChip status={props.modelStatus} scanning={props.scanning} onEnable={props.onEnableModel} />
          </footer>
        </section>

        <section className="pane pane--output">
          <header className="pane__head">
            <h2>{t('output.title')}</h2>
            <div className="pane__actions">
              {image && result.replacements.length > 0 && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={downloadImage}>
                  <Icon name="download" size={14} /> {t('output.downloadImage')}
                </button>
              )}
              {pdf && result.replacements.length > 0 && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={downloadPdf} data-testid="download-pdf">
                  <Icon name="download" size={14} /> {t('output.downloadPdf')}
                </button>
              )}
              <button
                type="button"
                className={`btn btn--primary btn--sm${props.copied ? ' is-done' : ''}`}
                disabled={!text.trim()}
                onClick={props.onCopy}
                data-testid="copy-safe"
              >
                <Icon name={props.copied ? 'check' : 'copy'} size={14} />
                {props.copied ? t('output.copied') : t('output.copy')}
                <kbd>⌘↵</kbd>
              </button>
            </div>
          </header>
          <div className="pane__body pane__body--scroll">
            {text.trim() ? (
              <SafeOutput source={text} result={result} note={props.note} onIgnore={props.onIgnore} />
            ) : (
              <p className="placeholder-text">{t('output.empty')}</p>
            )}
            {text.trim() && result.replacements.length === 0 && <p className="hint">{t('output.nothingFound')}</p>}
          </div>
          <footer className="pane__foot">
            <label className="switch">
              <input type="checkbox" checked={props.addNote} onChange={(e) => props.setAddNote(e.target.checked)} />
              <span className="switch__track" />
              <span>{t('output.addNote')}</span>
            </label>
            {props.copied && props.onNext && (
              <button type="button" className="link" onClick={props.onNext}>
                {t('output.next')} <Icon name="arrowRight" size={13} />
              </button>
            )}
          </footer>
        </section>
      </div>

      <ReportCard result={result} />

      <ItemsList rows={rows} ignored={props.ignored} onIgnore={props.onIgnore} onUnignore={props.onUnignore} />
    </div>
  )
}
