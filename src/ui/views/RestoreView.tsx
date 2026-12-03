import type { RestoreResult } from '../../engine/restore'
import { Editor } from '../components/Editor'
import { Icon } from '../components/Icon'
import { RestoredOutput } from '../components/OutputView'
import { useT } from '../hooks/useI18n'

interface RestoreViewProps {
  readonly reply: string
  readonly setReply: (v: string) => void
  readonly result: RestoreResult
  readonly sessionSize: number
  readonly onCopy: () => void
  readonly copied: boolean
  readonly final?: boolean
}

export function RestoreView({ reply, setReply, result, sessionSize, onCopy, copied, final }: RestoreViewProps) {
  const { t } = useT()
  if (final) {
    return (
      <div className="final-note" role="status" data-testid="final-note">
        <Icon name="eyeOff" size={20} />
        <h2>{t('modi.final.restoreTitle')}</h2>
        <p>{t('modi.final.restoreBody')}</p>
      </div>
    )
  }
  return (
    <div className="panes">
      <section className="pane">
        <header className="pane__head">
          <h2>{t('restore.inputTitle')}</h2>
          {reply && (
            <div className="pane__actions">
              <button type="button" className="iconbtn" aria-label={t('input.clear')} onClick={() => setReply('')}>
                <Icon name="x" size={15} />
              </button>
            </div>
          )}
        </header>
        <div className="pane__body">
          <Editor value={reply} onChange={setReply} placeholder={t('restore.placeholder')} label={t('restore.inputTitle')} testId="reply" />
        </div>
        <footer className="pane__foot">
          {sessionSize === 0 ? (
            <span className="hint">{t('restore.noSession')}</span>
          ) : (
            <span className="found">
              <span className="found__num">{result.count}</span> {t('restore.count', { count: result.count }).replace(/^\d+\s*/, '')}
            </span>
          )}
        </footer>
      </section>

      <section className="pane pane--output">
        <header className="pane__head">
          <h2>{t('restore.outputTitle')}</h2>
          <div className="pane__actions">
            <button
              type="button"
              className={`btn btn--primary btn--sm${copied ? ' is-done' : ''}`}
              disabled={!reply.trim()}
              onClick={onCopy}
              data-testid="copy-restored"
            >
              <Icon name={copied ? 'check' : 'copy'} size={14} />
              {copied ? t('output.copied') : t('restore.copy')}
              <kbd>⌘↵</kbd>
            </button>
          </div>
        </header>
        <div className="pane__body pane__body--scroll">
          {reply.trim() ? <RestoredOutput result={result} /> : <p className="placeholder-text">{t('restore.empty')}</p>}
          {result.unknown.length > 0 && (
            <p className="warning" role="alert">{t('restore.unknown', { list: result.unknown.join(', ') })}</p>
          )}
        </div>
      </section>
    </div>
  )
}
