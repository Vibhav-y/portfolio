'use client'

// Wraps the <pre> emitted by rehype-pretty-code: names the language in the
// corner and adds a copy button. Copy reads the rendered text so we don't
// have to walk the highlighted spans.
import { useRef, useState } from 'react'

export default function Pre(props) {
  const ref = useRef(null)
  const [copied, setCopied] = useState(false)
  const language = props['data-language']

  const copy = async () => {
    const code = ref.current?.innerText ?? ''
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard blocked — nothing to do */
    }
  }

  return (
    <div className="v5b-code">
      <div className="v5b-code__tools">
        {language && language !== 'plaintext' ? (
          <span className="v5b-code__lang">{language}</span>
        ) : null}
        <button type="button" className="v5b-code__copy" onClick={copy}>
          <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre ref={ref} {...props} />
    </div>
  )
}
