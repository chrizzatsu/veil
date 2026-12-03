import { forwardRef, useCallback, useRef, type ReactNode } from 'react'
import type { Span } from '../../engine/types'

interface EditorProps {
  readonly value: string
  readonly onChange: (value: string) => void
  readonly spans?: readonly Span[]
  readonly placeholder: string
  readonly onSelectionChange?: (selected: string) => void
  readonly label: string
  readonly testId?: string
}

/** Renders the text with <mark> elements behind a transparent textarea. */
function renderMarks(text: string, spans: readonly Span[]): ReactNode[] {
  const out: ReactNode[] = []
  let cursor = 0
  spans.forEach((s, i) => {
    if (s.start < cursor) return
    out.push(text.slice(cursor, s.start))
    out.push(
      <mark key={i} className={`mark mark--${s.source}`} data-cat={s.category}>
        {text.slice(s.start, s.end)}
      </mark>,
    )
    cursor = s.end
  })
  out.push(text.slice(cursor))
  // A trailing newline needs a character after it to keep heights in sync.
  out.push('​')
  return out
}

/** Textarea with live highlights of detected private details. */
export const Editor = forwardRef<HTMLTextAreaElement, EditorProps>(function Editor(
  { value, onChange, spans = [], placeholder, onSelectionChange, label, testId },
  ref,
) {
  const mirror = useRef<HTMLDivElement>(null)

  const syncScroll = useCallback((e: React.UIEvent<HTMLTextAreaElement>) => {
    if (mirror.current) {
      mirror.current.scrollTop = e.currentTarget.scrollTop
      mirror.current.scrollLeft = e.currentTarget.scrollLeft
    }
  }, [])

  const reportSelection = useCallback(
    (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
      const el = e.currentTarget
      onSelectionChange?.(el.value.slice(el.selectionStart, el.selectionEnd))
    },
    [onSelectionChange],
  )

  return (
    <div className="editor">
      <div className="editor__mirror" ref={mirror} aria-hidden="true">
        {renderMarks(value, spans)}
      </div>
      <textarea
        ref={ref}
        className="editor__input"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        data-testid={testId}
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        onScroll={syncScroll}
        onSelect={reportSelection}
        onKeyUp={reportSelection}
        onMouseUp={reportSelection}
      />
    </div>
  )
})
