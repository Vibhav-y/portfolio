// An aside set into the text. Usage:  <Callout type="tip" title="…">…</Callout>
// The type only names what kind of aside it is, in the label; the look stays
// the same, so the text never turns into a row of coloured boxes.
const LABELS = {
  info: 'Aside',
  tip: 'Worth knowing',
  warn: 'Careful',
  note: 'Note',
}

export default function Callout({ type = 'info', title, children }) {
  const kind = LABELS[type] ? type : 'info'
  return (
    <aside className="v5b-note" data-type={kind}>
      <p className="v5b-note__label">{LABELS[kind]}</p>
      {title ? <p className="v5b-note__title">{title}</p> : null}
      <div className="v5b-note__body">{children}</div>
    </aside>
  )
}
