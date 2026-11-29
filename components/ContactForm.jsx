'use client'

import { useMemo, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import { CONTACT_SCRIPTS, renderScript, scriptBlanks } from '../lib/contactScripts'
import { openMail } from '../lib/openMail'

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ContactForm() {
  const [scriptId, setScriptId] = useState(CONTACT_SCRIPTS[0].id)
  const [values, setValues] = useState({})
  const [missing, setMissing] = useState([])
  const [problem, setProblem] = useState(null)
  const [sent, setSent] = useState(false)
  const fields = useRef({})

  const active = useMemo(
    () => CONTACT_SCRIPTS.find((entry) => entry.id === scriptId) ?? CONTACT_SCRIPTS[0],
    [scriptId],
  )

  function setValue(key, value) {
    setValues((previous) => ({ ...previous, [key]: value }))
    setMissing((previous) => previous.filter((item) => item !== key))
    setProblem(null)
    setSent(false)
  }

  function chooseScript(id) {
    setScriptId(id)
    setMissing([])
    setProblem(null)
    setSent(false)
  }

  function handleSubmit(event) {
    event.preventDefault()
    const blanks = scriptBlanks(active.script)
    const empty = []
    const malformed = []

    blanks.forEach((blank) => {
      const value = (values[blank.key] || '').trim()
      if (blank.required && !value) empty.push(blank.key)
      else if (blank.type === 'email' && value && !EMAIL_SHAPE.test(value)) malformed.push(blank.key)
    })

    const gaps = [...empty, ...malformed]
    if (gaps.length) {
      setMissing(gaps)
      setProblem(empty.length ? 'empty' : 'email')
      fields.current[gaps[0]]?.focus()
      return
    }

    const body = renderScript(active.script, values)
    openMail({ subject: active.subject(values), body })
    setSent(true)
  }

  return (
    <form className="madlib" onSubmit={handleSubmit} noValidate>
      <div className="madlib-roles" role="group" aria-labelledby="madlib-roles-label">
        <span className="visually-hidden" id="madlib-roles-label">I’m…</span>
        {CONTACT_SCRIPTS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className="madlib-role"
            aria-pressed={entry.id === active.id}
            title={entry.hint}
            onClick={() => chooseScript(entry.id)}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <p className="madlib-sentence">
        <Sentence
          script={active.script}
          values={values}
          missing={missing}
          onChange={setValue}
          register={(key, node) => { fields.current[key] = node }}
        />
      </p>

      <div className="madlib-actions">
        <button type="submit" className="madlib-send">
          <Send size={16} aria-hidden="true" />
          Send it
        </button>
        <p className="madlib-status" role="status">
          {problem === 'empty'
            ? 'A couple of blanks still need filling.'
            : problem === 'email'
              ? 'That email address doesn’t look quite right.'
              : sent
                ? 'Opening your mail app with this message ready to go.'
                : 'Fill the blanks — it opens in your mail app, already written.'}
        </p>
      </div>
    </form>
  )
}

function Sentence({ script, values, missing, onChange, register }) {
  // Work on a copy: punctuation that follows a blank is pulled out of its own
  // text run and tied to that blank, so a full stop can never be orphaned at
  // the start of the next line.
  const parts = [...script]
  const nodes = []

  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i]

    if (typeof part === 'string') {
      if (part) nodes.push(<span key={`t${i}`}>{part}</span>)
      continue
    }

    if (part.opt) {
      nodes.push(
        <Sentence
          key={`g${i}`}
          script={part.opt}
          values={values}
          missing={missing}
          onChange={onChange}
          register={register}
        />,
      )
      continue
    }

    let tail = ''
    const next = parts[i + 1]
    if (typeof next === 'string') {
      const match = next.match(/^[.,;:!?]+/)
      if (match) {
        tail = match[0]
        parts[i + 1] = next.slice(tail.length)
      }
    }

    nodes.push(
      <span className="madlib-tie" key={part.key}>
        <Blank
          blank={part}
          value={values[part.key] || ''}
          flagged={missing.includes(part.key)}
          onChange={onChange}
          register={register}
        />
        {tail}
      </span>,
    )
  }

  return nodes
}

function Blank({ blank, value, flagged, onChange, register }) {
  // The hidden twin carries the same text in the same font, so the blank is
  // measured rather than guessed — `ch` units lie badly in a proportional face.
  return (
    <span
      className="madlib-blank"
      data-flagged={flagged || undefined}
      style={{ minWidth: `${blank.width}ch` }}
    >
      <span className="madlib-blank-sizer" aria-hidden="true">{value || blank.placeholder}</span>
      <input
        ref={(node) => register(blank.key, node)}
        className="madlib-blank-input"
        type={blank.type || 'text'}
        inputMode={blank.type === 'email' ? 'email' : undefined}
        autoComplete={blank.key === 'name' ? 'name' : blank.type === 'email' ? 'email' : 'off'}
        value={value}
        placeholder={blank.placeholder}
        aria-label={blank.placeholder}
        aria-invalid={flagged || undefined}
        onChange={(event) => onChange(blank.key, event.target.value)}
      />
    </span>
  )
}
